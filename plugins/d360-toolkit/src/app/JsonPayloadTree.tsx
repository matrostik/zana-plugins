import { useEffect, useMemo, useRef, useState } from 'react';

export interface FlatJsonLine {
  id: string;
  depth: number;
  key: string;
  path: string;
  value: unknown;
  isBranch: boolean;
}

export interface JsonTreeCommand {
  action: 'expand' | 'collapse';
  seq: number;
}

export interface JsonPayloadTreeProps {
  payload: unknown;
  search: string;
  command: JsonTreeCommand | null;
}

function appendObjectSegment(parentId: string, key: string): string {
  const segment = `k:${encodeURIComponent(key)}`;
  return parentId ? `${parentId}/${segment}` : segment;
}

function appendArraySegment(parentId: string, index: number): string {
  const segment = `i:${index}`;
  return parentId ? `${parentId}/${segment}` : segment;
}

export function payloadHasBranches(payload: unknown): boolean {
  if (Array.isArray(payload)) {
    return payload.some((item) => item !== null && typeof item === 'object');
  }
  if (payload && typeof payload === 'object') {
    return Object.values(payload as Record<string, unknown>).some((v) => v !== null && typeof v === 'object');
  }
  return false;
}

export function flattenPayloadForView(payload: unknown, search: string): FlatJsonLine[] {
  const lines: FlatJsonLine[] = [];
  const q = search.trim().toLowerCase();

  function walk(node: unknown, id: string, path: string, depth: number): void {
    if (Array.isArray(node)) {
      node.forEach((item, idx) => {
        const nextId = appendArraySegment(id, idx);
        const nextPath = `${path}[${idx}]`;
        const isBranch = item !== null && typeof item === 'object';
        if (!q || nextPath.toLowerCase().includes(q) || (!isBranch && String(item).toLowerCase().includes(q)) || isBranch) {
          lines.push({ id: nextId, depth, key: `[${idx}]`, path: nextPath, value: isBranch ? '{…}' : item, isBranch });
        }
        if (isBranch) walk(item, nextId, nextPath, depth + 1);
      });
      return;
    }
    if (node && typeof node === 'object') {
      for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
        const nextId = appendObjectSegment(id, k);
        const nextPath = path ? `${path}.${k}` : k;
        const isBranch = v !== null && typeof v === 'object';
        if (q && !isBranch && !nextPath.toLowerCase().includes(q) && !String(v).toLowerCase().includes(q)) continue;
        lines.push({
          id: nextId,
          depth,
          key: k,
          path: nextPath,
          value: isBranch ? (Array.isArray(v) ? `[${v.length} items]` : '{…}') : v,
          isBranch
        });
        if (isBranch) walk(v, nextId, nextPath, depth + 1);
      }
    }
  }

  walk(payload, '', '', 0);
  return lines;
}

/**
 * Drop every line nested under a collapsed branch. Lines are in depth-first order,
 * so a collapsed branch hides all following lines deeper than itself.
 */
function applyCollapsedBranches(lines: FlatJsonLine[], collapsedIds: ReadonlySet<string>): FlatJsonLine[] {
  if (collapsedIds.size === 0) return lines;
  const visible: FlatJsonLine[] = [];
  let hiddenBelowDepth: number | null = null;
  for (const line of lines) {
    if (hiddenBelowDepth !== null && line.depth > hiddenBelowDepth) continue;
    hiddenBelowDepth = null;
    visible.push(line);
    if (line.isBranch && collapsedIds.has(line.id)) hiddenBelowDepth = line.depth;
  }
  return visible;
}

function getJsonValueClassName(value: unknown, isBranch: boolean): string {
  if (isBranch) return 'd360-json-branch';
  if (value === null || value === undefined) return 'd360-json-null';
  if (typeof value === 'string') return 'd360-json-str';
  if (typeof value === 'number') return 'd360-json-num';
  if (typeof value === 'boolean') return 'd360-json-bool';
  return '';
}

function JsonTreeRow({
  line,
  collapsed,
  searching,
  onToggle
}: {
  line: FlatJsonLine;
  collapsed: boolean;
  searching: boolean;
  onToggle: (id: string) => void;
}) {
  const valueClass = getJsonValueClassName(line.value, line.isBranch);
  return (
    <div className="d360-json-line" style={{ paddingLeft: line.depth * 16 + 6 }}>
      {line.isBranch ? (
        <button
          type="button"
          className="d360-json-caret"
          aria-expanded={!collapsed}
          aria-label={`${collapsed ? 'Expand' : 'Collapse'} ${line.path}`}
          disabled={searching}
          onClick={() => onToggle(line.id)}
        >
          {collapsed ? '▸' : '▾'}
        </button>
      ) : (
        <span className="d360-json-caret" aria-hidden="true" />
      )}
      <span className="d360-json-key">{line.key}</span>
      <span className="d360-json-colon">:</span>
      <span className={valueClass}>{line.isBranch ? String(line.value) : JSON.stringify(line.value)}</span>
    </div>
  );
}

export function JsonPayloadTree({ payload, search, command }: JsonPayloadTreeProps) {
  const [collapsedIds, setCollapsedIds] = useState<ReadonlySet<string>>(() => new Set());
  const lastCommandSeqRef = useRef<number>(command?.seq ?? 0);

  const flatLines = useMemo(() => flattenPayloadForView(payload, search), [payload, search]);
  const searching = search.trim() !== '';
  const visibleLines = useMemo(
    () => (searching ? flatLines : applyCollapsedBranches(flatLines, collapsedIds)),
    [flatLines, collapsedIds, searching]
  );

  useEffect(() => {
    if (!command || command.seq === lastCommandSeqRef.current) return;
    lastCommandSeqRef.current = command.seq;
    setCollapsedIds(
      command.action === 'expand'
        ? new Set()
        : new Set(flatLines.filter((l) => l.isBranch).map((l) => l.id))
    );
  }, [command, flatLines]);

  const toggleBranch = (id: string) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  };

  if (flatLines.length === 0) {
    return <div className="d360-empty">No payload fields matched your filter.</div>;
  }

  return (
    <>
      {visibleLines.map((line) => (
        <JsonTreeRow
          key={line.id}
          line={line}
          collapsed={line.isBranch && !searching && collapsedIds.has(line.id)}
          searching={searching}
          onToggle={toggleBranch}
        />
      ))}
    </>
  );
}
