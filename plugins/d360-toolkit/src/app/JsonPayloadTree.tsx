import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactNode
} from 'react';
import {
  compileSearchMatcher,
  createMatchCounter,
  hasCaseInsensitiveMatch,
  MAX_SEARCH_HIGHLIGHTS,
  renderTextWithSearchMarks,
  type SearchMatcher,
  type SearchMatchSummary
} from './payload-search.tsx';
import { isContextMenuKey } from './ContextMenu.tsx';

const SIMPLE_IDENTIFIER_RE = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

export interface FlatJsonLine {
  id: string;
  depth: number;
  key: string;
  path: string;
  copyPath: string;
  value: unknown;
  /** Display/search text for `value`, computed once per flatten (JSON for leaves, summary for branches). */
  valueText: string;
  rawValue: unknown;
  isBranch: boolean;
  ancestorIds: readonly string[];
}

export interface HighlightedTreeRow {
  line: FlatJsonLine;
  keyContent: ReactNode;
  valueContent: ReactNode;
}

export interface JsonTreeCommand {
  action: 'expand' | 'collapse';
  seq: number;
}

export interface JsonPayloadTreeProps {
  payload: unknown;
  search: string;
  command: JsonTreeCommand | null;
  onMatchSummaryChange?: (summary: SearchMatchSummary) => void;
  onRowContextMenu?: (coords: { x: number; y: number }, line: FlatJsonLine) => void;
}

function appendObjectSegment(parentId: string, key: string): string {
  const segment = `k:${encodeURIComponent(key)}`;
  return parentId ? `${parentId}/${segment}` : segment;
}

function appendArraySegment(parentId: string, index: number): string {
  const segment = `i:${index}`;
  return parentId ? `${parentId}/${segment}` : segment;
}

function toValueText(value: unknown, isBranch: boolean): string {
  return isBranch ? String(value) : (JSON.stringify(value) ?? String(value));
}

function appendCanonicalObjectPath(parentPath: string, key: string): string {
  if (SIMPLE_IDENTIFIER_RE.test(key)) {
    return parentPath ? `${parentPath}.${key}` : key;
  }
  return `${parentPath}[${JSON.stringify(key)}]`;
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

export function flattenPayloadForView(payload: unknown): FlatJsonLine[] {
  const lines: FlatJsonLine[] = [];

  function walk(
    node: unknown,
    id: string,
    path: string,
    copyPath: string,
    depth: number,
    ancestors: readonly string[]
  ): void {
    if (Array.isArray(node)) {
      node.forEach((item, idx) => {
        const nextId = appendArraySegment(id, idx);
        const nextPath = `${path}[${idx}]`;
        const nextCopyPath = `${copyPath}[${idx}]`;
        const isBranch = item !== null && typeof item === 'object';
        const value = isBranch ? '{…}' : item;
        lines.push({
          id: nextId,
          depth,
          key: `[${idx}]`,
          path: nextPath,
          copyPath: nextCopyPath,
          value,
          valueText: toValueText(value, isBranch),
          rawValue: item,
          isBranch,
          ancestorIds: ancestors
        });
        if (isBranch) walk(item, nextId, nextPath, nextCopyPath, depth + 1, [...ancestors, nextId]);
      });
      return;
    }
    if (node && typeof node === 'object') {
      for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
        const nextId = appendObjectSegment(id, k);
        const nextPath = path ? `${path}.${k}` : k;
        const nextCopyPath = appendCanonicalObjectPath(copyPath, k);
        const isBranch = v !== null && typeof v === 'object';
        const value = isBranch ? (Array.isArray(v) ? `[${v.length} items]` : '{…}') : v;
        lines.push({
          id: nextId,
          depth,
          key: k,
          path: nextPath,
          copyPath: nextCopyPath,
          value,
          valueText: toValueText(value, isBranch),
          rawValue: v,
          isBranch,
          ancestorIds: ancestors
        });
        if (isBranch) walk(v, nextId, nextPath, nextCopyPath, depth + 1, [...ancestors, nextId]);
      }
    }
  }

  walk(payload, '', '', '', 0, []);
  return lines;
}

function lineMatchesMatcher(line: FlatJsonLine, matcher: SearchMatcher): boolean {
  if (hasCaseInsensitiveMatch(line.key, matcher)) return true;
  if (!line.isBranch && hasCaseInsensitiveMatch(line.valueText, matcher)) return true;
  return hasCaseInsensitiveMatch(line.path, matcher) || hasCaseInsensitiveMatch(line.copyPath, matcher);
}

function collectForcedExpandedBranches(
  lines: readonly FlatJsonLine[],
  matcher: SearchMatcher | null
): ReadonlySet<string> {
  if (!matcher) return new Set();
  const expanded = new Set<string>();
  for (const line of lines) {
    if (!lineMatchesMatcher(line, matcher)) continue;
    for (const ancestorId of line.ancestorIds) {
      expanded.add(ancestorId);
    }
  }
  return expanded;
}

export function buildHighlightedTreeRows(
  visibleLines: readonly FlatJsonLine[],
  queryOrMatcher: string | SearchMatcher | null
): { rows: HighlightedTreeRow[]; summary: SearchMatchSummary } {
  const matcher = typeof queryOrMatcher === 'string' ? compileSearchMatcher(queryOrMatcher) : queryOrMatcher;
  const counter = createMatchCounter();
  const rows = visibleLines.map((line) => {
    const countBefore = counter.count;
    let keyContent: ReactNode = renderTextWithSearchMarks(line.key, matcher, counter, `${line.id}-k`);
    const valueContent: ReactNode = line.isBranch
      ? line.valueText
      : renderTextWithSearchMarks(line.valueText, matcher, counter, `${line.id}-v`);

    if (
      matcher &&
      counter.count === countBefore &&
      !counter.truncated &&
      (hasCaseInsensitiveMatch(line.path, matcher) || hasCaseInsensitiveMatch(line.copyPath, matcher))
    ) {
      if (counter.count >= MAX_SEARCH_HIGHLIGHTS) {
        counter.truncated = true;
      } else {
        const matchIndex = counter.count;
        counter.count += 1;
        keyContent = (
          <mark
            key={`${line.id}-path-m-${matchIndex}`}
            className="d360-search-mark"
            data-search-match-index={matchIndex}
          >
            {line.key}
          </mark>
        );
      }
    }

    return { line, keyContent, valueContent };
  });

  return {
    rows,
    summary: { totalMatches: counter.count, truncated: counter.truncated }
  };
}

/**
 * Drop every line nested under a collapsed branch. Lines are in depth-first order,
 * so a collapsed branch hides all following lines deeper than itself.
 */
function applyCollapsedBranches(
  lines: readonly FlatJsonLine[],
  collapsedIds: ReadonlySet<string>,
  forcedExpandedIds: ReadonlySet<string>
): FlatJsonLine[] {
  if (collapsedIds.size === 0) return [...lines];
  const visible: FlatJsonLine[] = [];
  let hiddenBelowDepth: number | null = null;
  for (const line of lines) {
    if (hiddenBelowDepth !== null && line.depth > hiddenBelowDepth) continue;
    hiddenBelowDepth = null;
    visible.push(line);
    if (line.isBranch && collapsedIds.has(line.id) && !forcedExpandedIds.has(line.id)) {
      hiddenBelowDepth = line.depth;
    }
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

const ROW_NAVIGATION_KEYS = new Set(['ArrowDown', 'ArrowUp', 'Home', 'End']);

function JsonTreeRow({
  line,
  keyContent,
  valueContent,
  collapsed,
  forcedExpanded,
  isTabStop,
  rowRef,
  onFocusRow,
  onNavigate,
  onToggle,
  onContextMenu
}: {
  line: FlatJsonLine;
  keyContent: ReactNode;
  valueContent: ReactNode;
  collapsed: boolean;
  forcedExpanded: boolean;
  isTabStop: boolean;
  rowRef: (el: HTMLDivElement | null) => void;
  onFocusRow: (id: string) => void;
  onNavigate: (fromId: string, key: string) => void;
  onToggle: (id: string) => void;
  onContextMenu?: (coords: { x: number; y: number }, line: FlatJsonLine) => void;
}) {
  const valueClass = getJsonValueClassName(line.value, line.isBranch);

  const handleContextMenu = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (!onContextMenu) return;
    e.preventDefault();
    e.stopPropagation();
    onContextMenu({ x: e.clientX, y: e.clientY }, line);
  };

  const handleKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (onContextMenu && isContextMenuKey(e)) {
      e.preventDefault();
      e.stopPropagation();
      const rect = e.currentTarget.getBoundingClientRect();
      onContextMenu({ x: Math.round(rect.left + 24), y: Math.round(rect.bottom) }, line);
      return;
    }
    // Ignore keys from the caret button so its native Enter/Space click does not toggle twice.
    if (e.target !== e.currentTarget) return;
    if (ROW_NAVIGATION_KEYS.has(e.key)) {
      e.preventDefault();
      onNavigate(line.id, e.key);
    } else if ((e.key === 'Enter' || e.key === ' ') && line.isBranch && !forcedExpanded) {
      e.preventDefault();
      onToggle(line.id);
    }
  };

  return (
    <div
      ref={rowRef}
      className="d360-json-line"
      tabIndex={isTabStop ? 0 : -1}
      data-json-path={line.path}
      data-json-copy-path={line.copyPath}
      style={{ paddingLeft: line.depth * 16 + 6 }}
      onContextMenu={handleContextMenu}
      onFocus={() => onFocusRow(line.id)}
      onKeyDown={handleKeyDown}
    >
      {line.isBranch ? (
        <button
          type="button"
          tabIndex={-1}
          className="d360-json-caret"
          aria-expanded={!collapsed}
          aria-label={`${collapsed ? 'Expand' : 'Collapse'} ${line.path}`}
          disabled={forcedExpanded}
          onClick={() => onToggle(line.id)}
        >
          {collapsed ? '▸' : '▾'}
        </button>
      ) : (
        <span className="d360-json-caret" aria-hidden="true" />
      )}
      <span className="d360-json-key">{keyContent}</span>
      <span className="d360-json-colon">:</span>
      <span className={valueClass}>{valueContent}</span>
    </div>
  );
}

/**
 * Roving tabindex over visible tree rows: the tree is a single Tab stop (the last focused row, or the
 * first row), and ArrowUp/ArrowDown/Home/End move focus between rows.
 */
function useRovingRowFocus(rows: readonly HighlightedTreeRow[]) {
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const rowElsRef = useRef(new Map<string, HTMLDivElement>());

  const tabStopId =
    focusedId !== null && rows.some((r) => r.line.id === focusedId) ? focusedId : (rows[0]?.line.id ?? null);

  const registerRow = useCallback((id: string, el: HTMLDivElement | null) => {
    if (el) rowElsRef.current.set(id, el);
    else rowElsRef.current.delete(id);
  }, []);

  const navigate = (fromId: string, key: string) => {
    const currentIdx = rows.findIndex((r) => r.line.id === fromId);
    if (currentIdx < 0) return;
    const lastIdx = rows.length - 1;
    const nextIdx =
      key === 'Home'
        ? 0
        : key === 'End'
          ? lastIdx
          : Math.min(lastIdx, Math.max(0, currentIdx + (key === 'ArrowDown' ? 1 : -1)));
    const nextId = rows[nextIdx].line.id;
    setFocusedId(nextId);
    rowElsRef.current.get(nextId)?.focus();
  };

  return { tabStopId, registerRow, focusRow: setFocusedId, navigate };
}

export function JsonPayloadTree({
  payload,
  search,
  command,
  onMatchSummaryChange,
  onRowContextMenu
}: JsonPayloadTreeProps) {
  const [collapsedIds, setCollapsedIds] = useState<ReadonlySet<string>>(() => new Set());
  const lastCommandSeqRef = useRef<number>(command?.seq ?? 0);

  const flatLines = useMemo(() => flattenPayloadForView(payload), [payload]);
  const matcher = useMemo(() => compileSearchMatcher(search), [search]);
  const forcedExpandedIds = useMemo(() => collectForcedExpandedBranches(flatLines, matcher), [flatLines, matcher]);
  const visibleLines = useMemo(
    () => applyCollapsedBranches(flatLines, collapsedIds, forcedExpandedIds),
    [flatLines, collapsedIds, forcedExpandedIds]
  );

  const { rows, summary } = useMemo(() => buildHighlightedTreeRows(visibleLines, matcher), [visibleLines, matcher]);

  useEffect(() => {
    onMatchSummaryChange?.(summary);
  }, [summary, onMatchSummaryChange]);

  useEffect(() => {
    if (!command || command.seq === lastCommandSeqRef.current) return;
    lastCommandSeqRef.current = command.seq;
    setCollapsedIds(
      command.action === 'expand'
        ? new Set()
        : new Set(flatLines.filter((l) => l.isBranch).map((l) => l.id))
    );
  }, [command, flatLines]);

  const { tabStopId, registerRow, focusRow, navigate } = useRovingRowFocus(rows);

  const toggleBranch = (id: string) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  };

  if (flatLines.length === 0) {
    return <div className="d360-empty">No payload fields to display.</div>;
  }

  return (
    <>
      {rows.map(({ line, keyContent, valueContent }) => {
        const forcedExpanded = line.isBranch && forcedExpandedIds.has(line.id);
        const collapsed = line.isBranch && collapsedIds.has(line.id) && !forcedExpanded;
        return (
          <JsonTreeRow
            key={line.id}
            line={line}
            keyContent={keyContent}
            valueContent={valueContent}
            collapsed={collapsed}
            forcedExpanded={forcedExpanded}
            isTabStop={line.id === tabStopId}
            rowRef={(el) => registerRow(line.id, el)}
            onFocusRow={focusRow}
            onNavigate={navigate}
            onToggle={toggleBranch}
            onContextMenu={onRowContextMenu}
          />
        );
      })}
    </>
  );
}
