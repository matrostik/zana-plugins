import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { decodeEmbeddedJsonPayload, formatJsonPayload } from '../shared/json-payload-utils.ts';
import { RT_PAYLOAD_LIMIT_BYTES, type DataGraphQueryResult } from '../shared/types.ts';
import { SearchInput } from './SearchInput.tsx';
import { copyTextToClipboard } from './ui-utils.ts';

const JSON_HIGHLIGHT_MAX_CHARS = 150_000;
const COPY_FEEDBACK_MS = 1500;
const RT_PAYLOAD_LIMIT_KB = Math.round(RT_PAYLOAD_LIMIT_BYTES / 1024);

interface FlatJsonLine {
  depth: number;
  key: string;
  path: string;
  value: unknown;
  isBranch: boolean;
}

function flattenPayloadForView(payload: unknown, search: string): FlatJsonLine[] {
  const lines: FlatJsonLine[] = [];
  const q = search.trim().toLowerCase();

  function walk(node: unknown, path: string, depth: number): void {
    if (Array.isArray(node)) {
      node.forEach((item, idx) => {
        const p = `${path}[${idx}]`;
        const isBranch = item !== null && typeof item === 'object';
        if (!q || p.toLowerCase().includes(q) || (!isBranch && String(item).toLowerCase().includes(q)) || isBranch) {
          lines.push({ depth, key: `[${idx}]`, path: p, value: isBranch ? '{…}' : item, isBranch });
        }
        if (isBranch) walk(item, p, depth + 1);
      });
      return;
    }
    if (node && typeof node === 'object') {
      for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
        const p = path ? `${path}.${k}` : k;
        const isBranch = v !== null && typeof v === 'object';
        if (q && !isBranch && !p.toLowerCase().includes(q) && !String(v).toLowerCase().includes(q)) continue;
        lines.push({
          depth,
          key: k,
          path: p,
          value: isBranch ? (Array.isArray(v) ? `[${v.length} items]` : '{…}') : v,
          isBranch
        });
        if (isBranch) walk(v, p, depth + 1);
      }
    }
  }

  walk(payload, '', 0);
  return lines;
}

/**
 * Drop every line nested under a collapsed branch. Lines are in depth-first order,
 * so a collapsed branch hides all following lines deeper than itself.
 */
function applyCollapsedBranches(lines: FlatJsonLine[], collapsed: ReadonlySet<string>): FlatJsonLine[] {
  if (collapsed.size === 0) return lines;
  const visible: FlatJsonLine[] = [];
  let hiddenBelowDepth: number | null = null;
  for (const line of lines) {
    if (hiddenBelowDepth !== null && line.depth > hiddenBelowDepth) continue;
    hiddenBelowDepth = null;
    visible.push(line);
    if (line.isBranch && collapsed.has(line.path)) hiddenBelowDepth = line.depth;
  }
  return visible;
}

const JSON_TOKEN_RE =
  /("(?:\\u[0-9a-fA-F]{4}|\\[^u]|[^\\"])*"(?:\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?)/g;

/**
 * Lightweight syntax highlighter for beautified JSON strings (only applied for reasonable payload sizes).
 */
function renderHighlightedJson(formatted: string): ReactNode {
  if (formatted.length > JSON_HIGHLIGHT_MAX_CHARS) {
    return formatted;
  }
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;
  JSON_TOKEN_RE.lastIndex = 0;
  while ((match = JSON_TOKEN_RE.exec(formatted)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(formatted.slice(lastIndex, match.index));
    }
    const token = match[0];
    let cls = 'd360-json-num';
    if (token.startsWith('"')) {
      cls = token.endsWith(':') ? 'd360-json-key' : 'd360-json-str';
    } else if (token === 'true' || token === 'false') {
      cls = 'd360-json-bool';
    } else if (token === 'null') {
      cls = 'd360-json-null';
    }
    nodes.push(
      <span key={keyIdx++} className={cls}>
        {token}
      </span>
    );
    lastIndex = match.index + token.length;
  }
  if (lastIndex < formatted.length) {
    nodes.push(formatted.slice(lastIndex));
  }
  return nodes;
}

export interface GraphPayloadViewerProps {
  result: DataGraphQueryResult | null;
  statusNotice: string | null;
}

export function GraphPayloadViewer({
  result,
  statusNotice
}: GraphPayloadViewerProps) {
  const [payloadView, setPayloadView] = useState<'tree' | 'raw'>('tree');
  const [jsonSearch, setJsonSearch] = useState('');
  const [decodeEnabled, setDecodeEnabled] = useState(false);
  const [jsonFormat, setJsonFormat] = useState<'raw' | 'beautify' | 'compact'>('raw');
  const [indentSize, setIndentSize] = useState<2 | 4>(2);
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const [collapsedPaths, setCollapsedPaths] = useState<ReadonlySet<string>>(new Set());
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const rawActivePayload = result
    ? result.records.length === 1
      ? result.records[0]
      : result.records
    : null;

  const decodedInfo = useMemo(
    () => (rawActivePayload !== null ? decodeEmbeddedJsonPayload(rawActivePayload) : { value: null, decodedCount: 0 }),
    [rawActivePayload]
  );

  const displayPayload = decodeEnabled ? decodedInfo.value : rawActivePayload;

  const flatLines = useMemo(
    () => (displayPayload !== null ? flattenPayloadForView(displayPayload, jsonSearch) : []),
    [displayPayload, jsonSearch]
  );

  // While searching, ignore collapsing so matches nested in collapsed branches stay visible.
  const searching = jsonSearch.trim() !== '';
  const visibleLines = useMemo(
    () => (searching ? flatLines : applyCollapsedBranches(flatLines, collapsedPaths)),
    [flatLines, collapsedPaths, searching]
  );
  const hasBranches = useMemo(() => flatLines.some((l) => l.isBranch), [flatLines]);

  const toggleBranch = (path: string) => {
    setCollapsedPaths((prev) => {
      const next = new Set(prev);
      if (!next.delete(path)) next.add(path);
      return next;
    });
  };
  const expandAll = () => setCollapsedPaths(new Set());
  const collapseAll = () =>
    setCollapsedPaths(new Set(flatLines.filter((l) => l.isBranch).map((l) => l.path)));

  const formattedJson = useMemo(
    () =>
      displayPayload !== null
        ? formatJsonPayload(displayPayload, jsonFormat === 'compact' ? 'compact' : 'beautify', indentSize)
        : '',
    [displayPayload, jsonFormat, indentSize]
  );

  const renderedRawJson = useMemo(
    () =>
      payloadView === 'raw' && jsonFormat === 'beautify' && formattedJson
        ? renderHighlightedJson(formattedJson)
        : formattedJson,
    [payloadView, jsonFormat, formattedJson]
  );

  const handleCopyJson = async () => {
    if (!formattedJson) return;
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    const ok = await copyTextToClipboard(formattedJson);
    setCopyStatus(ok ? 'copied' : 'failed');
    copyTimerRef.current = setTimeout(() => {
      copyTimerRef.current = null;
      setCopyStatus('idle');
    }, COPY_FEEDBACK_MS);
  };

  const sizeKb = result ? (result.byteLength / 1024).toFixed(1) : '0.0';
  const sizePct = result ? Math.min(100, (result.byteLength / RT_PAYLOAD_LIMIT_BYTES) * 100) : 0;

  return (
    <>
      <div className="d360-telemetry">
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          {result && <span className="d360-badge d360-badge-ds">Space: {result.dataspace}</span>}
          <span>
            Latency: <strong>{result ? `${result.latencyMs} ms` : '—'}</strong>
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            Payload: <strong>{sizeKb} KB / {RT_PAYLOAD_LIMIT_KB} KB RT</strong>
            <span className="d360-meter">
              <span className="d360-meter-fill" style={{ width: `${sizePct}%` }} />
            </span>
          </span>
          {statusNotice && <span style={{ opacity: 0.85 }}>{statusNotice}</span>}
        </div>

        <div className="d360-payload-controls">
          <SearchInput
            value={jsonSearch}
            onChange={setJsonSearch}
            placeholder="Search payload..."
            ariaLabel="Search Data Graph payload"
            clearAriaLabel="Clear payload search"
            style={{ width: 170 }}
          />
          <div className="d360-pills">
            {(['tree', 'raw'] as const).map((v) => (
              <button
                key={v}
                type="button"
                className={`d360-pill ${payloadView === v ? 'active' : ''}`}
                onClick={() => {
                  setPayloadView(v);
                  if (v === 'raw') setJsonFormat('raw');
                }}
              >
                {v === 'tree' ? 'JSON Tree' : 'Raw JSON'}
              </button>
            ))}
          </div>

          <span className="d360-toolbar-divider" aria-hidden="true" />

          {payloadView !== 'raw' && (
            <>
              <button
                type="button"
                className="d360-pill"
                disabled={!result || !hasBranches}
                title="Expand all nodes in the JSON tree"
                onClick={expandAll}
              >
                Expand all
              </button>
              <button
                type="button"
                className="d360-pill"
                disabled={!result || !hasBranches}
                title="Collapse all nodes in the JSON tree"
                onClick={collapseAll}
              >
                Collapse all
              </button>
              <span className="d360-toolbar-divider" aria-hidden="true" />
            </>
          )}

          <button
            type="button"
            className={`d360-pill ${decodeEnabled ? 'active' : ''}`}
            disabled={!result}
            title="Recursively decode embedded stringified, escaped, HTML-encoded, or URL-encoded JSON fields (e.g. json_blob__c)"
            onClick={() => setDecodeEnabled((prev) => !prev)}
          >
            {decodeEnabled
              ? `Decoded${decodedInfo.decodedCount > 0 ? ` (${decodedInfo.decodedCount})` : ''}`
              : decodedInfo.decodedCount > 0
                ? `Decode (${decodedInfo.decodedCount})`
                : 'Decode'}
          </button>

          <button
            type="button"
            className={`d360-pill ${payloadView === 'raw' && jsonFormat === 'beautify' ? 'active' : ''}`}
            disabled={!result}
            title="Decode embedded JSON and format output with syntax highlighting"
            onClick={() => {
              if (!(payloadView === 'raw' && jsonFormat === 'beautify')) {
                setDecodeEnabled(true);
              }
              setJsonFormat('beautify');
              setPayloadView('raw');
            }}
          >
            Beautify
          </button>

          <button
            type="button"
            className={`d360-pill ${payloadView === 'raw' && jsonFormat === 'compact' ? 'active' : ''}`}
            disabled={!result}
            title="Format JSON output as compact single-line JSON"
            onClick={() => {
              setJsonFormat('compact');
              setPayloadView('raw');
            }}
          >
            Compact
          </button>

          {payloadView === 'raw' && jsonFormat !== 'compact' && result && (
            <button
              type="button"
              className="d360-pill"
              title="Toggle JSON indentation (2 or 4 spaces)"
              onClick={() => setIndentSize((prev) => (prev === 2 ? 4 : 2))}
            >
              {indentSize}sp
            </button>
          )}

          <button
            type="button"
            className="d360-btn d360-btn-sm"
            disabled={!result}
            aria-label="Copy JSON result"
            onClick={() => void handleCopyJson()}
          >
            {copyStatus === 'copied' ? 'Copied' : copyStatus === 'failed' ? 'Copy failed' : 'Copy JSON'}
          </button>
        </div>
      </div>

      {result && result.warnings.length > 0 && (
        <div className="d360-prod-strip">
          <span>{result.warnings.join(' · ')}</span>
        </div>
      )}

      <div className="d360-payload">
        {!result ? (
          <div className="d360-empty">
            Enter a lookup key or Primary Key ID and click <strong>Fetch Graph</strong>.
          </div>
        ) : payloadView === 'raw' ? (
          <pre
            className="d360-json-pre"
            data-testid="d360-raw-json"
            style={{ margin: 0, whiteSpace: jsonFormat === 'compact' ? 'pre-wrap' : 'pre', wordBreak: 'break-word' }}
          >
            {renderedRawJson}
          </pre>
        ) : flatLines.length === 0 ? (
          <div className="d360-empty">No payload fields matched your filter.</div>
        ) : (
          visibleLines.map((line) => {
            const collapsed = line.isBranch && !searching && collapsedPaths.has(line.path);
            return (
              <div
                key={line.path}
                className="d360-json-line"
                style={{ paddingLeft: line.depth * 16 + 6 }}
              >
                {line.isBranch ? (
                  <button
                    type="button"
                    className="d360-json-caret"
                    aria-expanded={!collapsed}
                    aria-label={`${collapsed ? 'Expand' : 'Collapse'} ${line.path}`}
                    disabled={searching}
                    onClick={() => toggleBranch(line.path)}
                  >
                    {collapsed ? '▸' : '▾'}
                  </button>
                ) : (
                  <span className="d360-json-caret" aria-hidden="true" />
                )}
                <span style={{ color: 'var(--d360-accent)' }}>{line.key}</span>
                <span style={{ opacity: 0.6 }}>:</span>
                <span>{line.isBranch ? String(line.value) : JSON.stringify(line.value)}</span>
              </div>
            );
          })
        )}
      </div>
    </>
  );
}
