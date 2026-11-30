import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { decodeEmbeddedJsonPayload, formatJsonPayload } from '../shared/json-payload-utils.ts';
import { RT_PAYLOAD_LIMIT_BYTES, type DataGraphQueryResult } from '../shared/types.ts';
import { JsonPayloadTree, payloadHasBranches, type JsonTreeCommand } from './JsonPayloadTree.tsx';
import { SearchInput } from './SearchInput.tsx';
import { copyTextToClipboard } from './ui-utils.ts';

const JSON_HIGHLIGHT_MAX_CHARS = 150_000;
const COPY_FEEDBACK_MS = 1500;
const RT_PAYLOAD_LIMIT_KB = Math.round(RT_PAYLOAD_LIMIT_BYTES / 1024);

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

function useCopyFeedback(text: string): { copyStatus: 'idle' | 'copied' | 'failed'; copy: () => Promise<void> } {
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const copy = async () => {
    if (!text) return;
    if (timerRef.current) clearTimeout(timerRef.current);
    const ok = await copyTextToClipboard(text);
    setCopyStatus(ok ? 'copied' : 'failed');
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      setCopyStatus('idle');
    }, COPY_FEEDBACK_MS);
  };

  return { copyStatus, copy };
}

function PayloadTelemetrySummary({
  result,
  statusNotice
}: {
  result: DataGraphQueryResult | null;
  statusNotice: string | null;
}) {
  const sizeKb = result ? (result.byteLength / 1024).toFixed(1) : '0.0';
  const sizePct = result ? Math.min(100, (result.byteLength / RT_PAYLOAD_LIMIT_BYTES) * 100) : 0;

  return (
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
  );
}

interface PayloadControlsProps {
  hasResult: boolean;
  hasBranches: boolean;
  decodedCount: number;
  jsonSearch: string;
  payloadView: 'tree' | 'raw';
  decodeEnabled: boolean;
  jsonFormat: 'raw' | 'beautify' | 'compact';
  indentSize: 2 | 4;
  copyStatus: 'idle' | 'copied' | 'failed';
  onSearchChange: (value: string) => void;
  onSelectView: (view: 'tree' | 'raw') => void;
  onExpandAll: () => void;
  onCollapseAll: () => void;
  onToggleDecode: () => void;
  onBeautify: () => void;
  onCompact: () => void;
  onToggleIndent: () => void;
  onCopy: () => void;
  onClear?: () => void;
}

function PayloadToolbarControls(props: PayloadControlsProps) {
  const {
    hasResult,
    hasBranches,
    decodedCount,
    jsonSearch,
    payloadView,
    decodeEnabled,
    jsonFormat,
    indentSize,
    copyStatus
  } = props;

  const decodeLabel = decodeEnabled
    ? `Decoded${decodedCount > 0 ? ` (${decodedCount})` : ''}`
    : decodedCount > 0
      ? `Decode (${decodedCount})`
      : 'Decode';

  return (
    <div className="d360-payload-controls">
      <SearchInput
        value={jsonSearch}
        onChange={props.onSearchChange}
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
            onClick={() => props.onSelectView(v)}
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
            disabled={!hasResult || !hasBranches}
            title="Expand all nodes in the JSON tree"
            onClick={props.onExpandAll}
          >
            Expand all
          </button>
          <button
            type="button"
            className="d360-pill"
            disabled={!hasResult || !hasBranches}
            title="Collapse all nodes in the JSON tree"
            onClick={props.onCollapseAll}
          >
            Collapse all
          </button>
          <span className="d360-toolbar-divider" aria-hidden="true" />
        </>
      )}

      <button
        type="button"
        className={`d360-pill ${decodeEnabled ? 'active' : ''}`}
        disabled={!hasResult}
        title="Recursively decode embedded stringified, escaped, HTML-encoded, or URL-encoded JSON fields (e.g. json_blob__c)"
        onClick={props.onToggleDecode}
      >
        {decodeLabel}
      </button>

      <button
        type="button"
        className={`d360-pill ${payloadView === 'raw' && jsonFormat === 'beautify' ? 'active' : ''}`}
        disabled={!hasResult}
        title="Decode embedded JSON and format output with syntax highlighting"
        onClick={props.onBeautify}
      >
        Beautify
      </button>

      <button
        type="button"
        className={`d360-pill ${payloadView === 'raw' && jsonFormat === 'compact' ? 'active' : ''}`}
        disabled={!hasResult}
        title="Format JSON output as compact single-line JSON"
        onClick={props.onCompact}
      >
        Compact
      </button>

      {payloadView === 'raw' && jsonFormat !== 'compact' && hasResult && (
        <button
          type="button"
          className="d360-pill"
          title="Toggle JSON indentation (2 or 4 spaces)"
          onClick={props.onToggleIndent}
        >
          {indentSize}sp
        </button>
      )}

      <button
        type="button"
        className="d360-btn d360-btn-sm"
        disabled={!hasResult}
        aria-label="Copy JSON result"
        onClick={props.onCopy}
      >
        {copyStatus === 'copied' ? 'Copied' : copyStatus === 'failed' ? 'Copy failed' : 'Copy JSON'}
      </button>

      {props.onClear && (
        <button
          type="button"
          className="d360-btn d360-btn-sm"
          disabled={!hasResult}
          aria-label="Clear JSON result"
          title="Clear JSON result"
          onClick={props.onClear}
        >
          Clear
        </button>
      )}
    </div>
  );
}

export interface GraphPayloadViewerProps {
  result: DataGraphQueryResult | null;
  statusNotice: string | null;
  onClear?: () => void;
}

export function GraphPayloadViewer({ result, statusNotice, onClear }: GraphPayloadViewerProps) {
  const [payloadView, setPayloadView] = useState<'tree' | 'raw'>('tree');
  const [jsonSearch, setJsonSearch] = useState('');
  const [decodeEnabled, setDecodeEnabled] = useState(false);
  const [jsonFormat, setJsonFormat] = useState<'raw' | 'beautify' | 'compact'>('raw');
  const [indentSize, setIndentSize] = useState<2 | 4>(2);
  const [treeCommand, setTreeCommand] = useState<JsonTreeCommand | null>(null);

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
  const hasBranches = useMemo(() => payloadHasBranches(displayPayload), [displayPayload]);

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

  const { copyStatus, copy } = useCopyFeedback(formattedJson);
  const dispatchTreeCommand = (action: 'expand' | 'collapse') =>
    setTreeCommand((prev) => ({ action, seq: (prev?.seq ?? 0) + 1 }));

  const handleClear = onClear
    ? () => {
        setJsonSearch('');
        setTreeCommand(null);
        onClear();
      }
    : undefined;

  return (
    <>
      <div className="d360-telemetry">
        <PayloadTelemetrySummary result={result} statusNotice={statusNotice} />
        <PayloadToolbarControls
          hasResult={Boolean(result)}
          hasBranches={hasBranches}
          decodedCount={decodedInfo.decodedCount}
          jsonSearch={jsonSearch}
          payloadView={payloadView}
          decodeEnabled={decodeEnabled}
          jsonFormat={jsonFormat}
          indentSize={indentSize}
          copyStatus={copyStatus}
          onSearchChange={setJsonSearch}
          onSelectView={(v) => {
            setPayloadView(v);
            if (v === 'raw') setJsonFormat('raw');
          }}
          onExpandAll={() => dispatchTreeCommand('expand')}
          onCollapseAll={() => dispatchTreeCommand('collapse')}
          onToggleDecode={() => setDecodeEnabled((prev) => !prev)}
          onBeautify={() => {
            if (!(payloadView === 'raw' && jsonFormat === 'beautify')) setDecodeEnabled(true);
            setJsonFormat('beautify');
            setPayloadView('raw');
          }}
          onCompact={() => {
            setJsonFormat('compact');
            setPayloadView('raw');
          }}
          onToggleIndent={() => setIndentSize((prev) => (prev === 2 ? 4 : 2))}
          onCopy={() => void copy()}
          onClear={handleClear}
        />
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
        ) : (
          <JsonPayloadTree payload={displayPayload} search={jsonSearch} command={treeCommand} />
        )}
      </div>
    </>
  );
}
