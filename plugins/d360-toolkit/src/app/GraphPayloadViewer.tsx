import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { DiffKind } from '../shared/d360-utils.ts';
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
  diff?: DiffKind;
}

/**
 * Precompute every ancestor path prefix (split on `.` and `[`) from a diff map
 * so Diff Only filtering checks descendant changes in O(1) per visited node.
 */
function buildDiffAncestorPaths(diffs: ReadonlyMap<string, DiffKind>): Set<string> {
  const ancestors = new Set<string>();
  for (const key of diffs.keys()) {
    for (let i = 1; i < key.length; i += 1) {
      const ch = key[i];
      if (ch === '.' || ch === '[') {
        ancestors.add(key.slice(0, i));
      }
    }
  }
  return ancestors;
}

function flattenPayloadForView(
  payload: unknown,
  diffs: Map<string, DiffKind>,
  diffAncestors: ReadonlySet<string>,
  diffOnly: boolean,
  search: string
): FlatJsonLine[] {
  const lines: FlatJsonLine[] = [];
  const q = search.trim().toLowerCase();

  function walk(node: unknown, path: string, depth: number): void {
    if (Array.isArray(node)) {
      node.forEach((item, idx) => {
        const p = `${path}[${idx}]`;
        const diff = diffs.get(p);
        const isBranch = item !== null && typeof item === 'object';
        if (!diffOnly || diff || diffAncestors.has(p)) {
          if (!q || p.toLowerCase().includes(q) || (!isBranch && String(item).toLowerCase().includes(q)) || isBranch) {
            lines.push({ depth, key: `[${idx}]`, path: p, value: isBranch ? '{…}' : item, isBranch, diff });
          }
        }
        if (isBranch) walk(item, p, depth + 1);
      });
      return;
    }
    if (node && typeof node === 'object') {
      for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
        const p = path ? `${path}.${k}` : k;
        const diff = diffs.get(p);
        const isBranch = v !== null && typeof v === 'object';
        if (diffOnly && !diff && !diffAncestors.has(p)) continue;
        if (q && !isBranch && !p.toLowerCase().includes(q) && !String(v).toLowerCase().includes(q)) continue;
        lines.push({
          depth,
          key: k,
          path: p,
          value: isBranch ? (Array.isArray(v) ? `[${v.length} items]` : '{…}') : v,
          isBranch,
          diff
        });
        if (isBranch) walk(v, p, depth + 1);
      }
    }
  }

  walk(payload, '', 0);
  return lines;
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
  diffMap: Map<string, DiffKind>;
  watching: boolean;
  watchRemainingSec: number;
  statusNotice: string | null;
}

export function GraphPayloadViewer({
  result,
  diffMap,
  watching,
  watchRemainingSec,
  statusNotice
}: GraphPayloadViewerProps) {
  const [payloadView, setPayloadView] = useState<'tree' | 'diff' | 'raw'>('tree');
  const [jsonSearch, setJsonSearch] = useState('');
  const [decodeEnabled, setDecodeEnabled] = useState(false);
  const [jsonFormat, setJsonFormat] = useState<'raw' | 'beautify' | 'compact'>('raw');
  const [indentSize, setIndentSize] = useState<2 | 4>(2);
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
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

  const diffAncestors = useMemo(() => buildDiffAncestorPaths(diffMap), [diffMap]);

  const flatLines = useMemo(
    () =>
      displayPayload !== null
        ? flattenPayloadForView(displayPayload, diffMap, diffAncestors, payloadView === 'diff', jsonSearch)
        : [],
    [displayPayload, diffMap, diffAncestors, payloadView, jsonSearch]
  );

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
          {watching && (
            <span className="d360-badge d360-badge-rt">
              WATCHING · auto-pause {Math.floor(watchRemainingSec / 60)}:
              {String(watchRemainingSec % 60).padStart(2, '0')}
            </span>
          )}
          {diffMap.size > 0 && (
            <span className="d360-badge d360-badge-prod">{diffMap.size} live changes</span>
          )}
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
            {(['tree', 'diff', 'raw'] as const).map((v) => (
              <button
                key={v}
                type="button"
                className={`d360-pill ${payloadView === v ? 'active' : ''}`}
                onClick={() => {
                  setPayloadView(v);
                  if (v === 'raw') setJsonFormat('raw');
                }}
              >
                {v === 'tree' ? 'JSON Tree' : v === 'diff' ? 'Diff Only' : 'Raw JSON'}
              </button>
            ))}
          </div>

          <span className="d360-toolbar-divider" aria-hidden="true" />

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
            Enter a lookup key or Primary Key ID and click <strong>Fetch Graph</strong> (or{' '}
            <strong>Live Watch</strong> for Real-Time streaming inspection).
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
          <div className="d360-empty">
            {payloadView === 'diff'
              ? 'No changes detected yet between polls.'
              : 'No payload fields matched your filter.'}
          </div>
        ) : (
          flatLines.map((line) => (
            <div
              key={line.path}
              className={`d360-json-line ${line.diff ?? ''}`}
              style={{ paddingLeft: line.depth * 16 + 6 }}
            >
              <span style={{ color: 'var(--d360-accent)' }}>{line.key}</span>
              <span style={{ opacity: 0.6 }}>:</span>
              <span>{line.isBranch ? String(line.value) : JSON.stringify(line.value)}</span>
              {line.diff && (
                <span className={`d360-badge ${line.diff === 'added' ? 'd360-badge-rt' : 'd360-badge-prod'}`}>
                  {line.diff}
                </span>
              )}
            </div>
          ))
        )}
      </div>
    </>
  );
}
