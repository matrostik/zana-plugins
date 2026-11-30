import { useEffect, useRef, useState } from 'react';
import { DEFAULT_DATASPACE, type DataGraphHistoryRecord } from '../shared/types.ts';
import { copyTextToClipboard } from './ui-utils.ts';

export interface GraphHistoryDrawerProps {
  width: number;
  activeDataspace: string;
  showAllSpaces: boolean;
  onToggleAllSpaces: (next: boolean) => void;
  history: DataGraphHistoryRecord[];
  totalHistoryCount: number;
  onClose: () => void;
  onLoadHistory: (entry: DataGraphHistoryRecord) => Promise<void>;
}

type CopyState = { id: string; status: 'copied' | 'failed' } | null;

const COPY_FEEDBACK_MS = 1500;

function summarizeHistoryQuery(entry: DataGraphHistoryRecord): string {
  if (entry.mode === 'id') {
    return entry.recordId ? `ID: ${entry.recordId}` : entry.requestPath;
  }
  const filled = entry.lookupKeys
    .filter((k) => k.fieldPath.trim() || k.value.trim())
    .map((k) => `${k.fieldPath.trim()}=${k.value.trim() || '<REDACTED>'}`);
  return filled.length > 0 ? filled.join(' & ') : entry.requestPath;
}

function GraphHistoryEntry({
  entry,
  activeDataspace,
  copyStatus,
  onLoadHistory,
  onCopyPath
}: {
  entry: DataGraphHistoryRecord;
  activeDataspace: string;
  copyStatus: 'copied' | 'failed' | null;
  onLoadHistory: (entry: DataGraphHistoryRecord) => Promise<void>;
  onCopyPath: (id: string, path: string) => Promise<void>;
}) {
  const hSpace = entry.dataspace || DEFAULT_DATASPACE;
  const isOtherSpace = hSpace !== activeDataspace;
  const summary = summarizeHistoryQuery(entry);
  const sizeKb = entry.byteLength > 0 ? ` · ${(entry.byteLength / 1024).toFixed(1)} KB` : '';
  const loadLabel = isOtherSpace
    ? `Switch to "${hSpace}" and load ${entry.graphEntityName}`
    : `Load ${entry.graphEntityName}`;
  const copyLabel = copyStatus === 'copied' ? 'Copied' : copyStatus === 'failed' ? 'Copy failed' : 'Copy Path';

  return (
    <div className="d360-dg-card" style={{ cursor: 'default' }}>
      <div className="d360-row-between">
        <div style={{ display: 'inline-flex', gap: 4, alignItems: 'center' }}>
          <span className={`d360-badge ${entry.status === 'FINISHED' ? 'd360-badge-rt' : 'd360-badge-danger'}`}>
            {entry.status}
          </span>
          <span className={`d360-badge ${isOtherSpace ? 'd360-badge-prod' : 'd360-badge-ds'}`}>
            {hSpace}
          </span>
        </div>
        <button
          type="button"
          className="d360-btn d360-btn-sm"
          title="Copy request path without switching Data Space"
          onClick={() => void onCopyPath(entry.id, entry.requestPath)}
        >
          {copyLabel}
        </button>
      </div>
      <button
        type="button"
        title={loadLabel}
        aria-label={loadLabel}
        onClick={() => void onLoadHistory(entry)}
        style={{
          display: 'block',
          width: '100%',
          marginTop: 5,
          padding: 0,
          border: 'none',
          background: 'transparent',
          color: 'inherit',
          textAlign: 'left',
          cursor: 'pointer'
        }}
      >
        <div
          style={{
            fontSize: 11.5,
            fontWeight: 600,
            fontFamily: 'var(--d360-mono)',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap'
          }}
        >
          {entry.graphEntityName}
        </div>
        <div style={{ fontSize: 11, opacity: 0.7, marginTop: 3 }}>
          {entry.recordCount} {entry.recordCount === 1 ? 'record' : 'records'} · {entry.latencyMs} ms{sizeKb}
        </div>
        <div
          style={{
            fontSize: 11,
            fontFamily: 'var(--d360-mono)',
            marginTop: 4,
            opacity: entry.error ? 0.9 : 0.8,
            color: entry.error ? 'var(--d360-danger)' : undefined,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap'
          }}
        >
          {entry.error ? entry.error : summary}
        </div>
      </button>
    </div>
  );
}

/**
 * Right-hand resizable History drawer for Data Graphs, mirroring Query Studio's History panel.
 */
export function GraphHistoryDrawer({
  width,
  activeDataspace,
  showAllSpaces,
  onToggleAllSpaces,
  history,
  totalHistoryCount,
  onClose,
  onLoadHistory
}: GraphHistoryDrawerProps) {
  const [copyState, setCopyState] = useState<CopyState>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleCopyPath = async (id: string, path: string) => {
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    const ok = await copyTextToClipboard(path);
    setCopyState({ id, status: ok ? 'copied' : 'failed' });
    copyTimerRef.current = setTimeout(() => {
      copyTimerRef.current = null;
      setCopyState((prev) => (prev?.id === id ? null : prev));
    }, COPY_FEEDBACK_MS);
  };

  return (
    <aside
      className="d360-drawer"
      data-testid="d360-graph-history-drawer"
      style={{ width: `${width}px`, flex: `0 0 ${width}px` }}
    >
      <div className="d360-sidebar-head">
        <div className="d360-row-between">
          <span className="d360-section-label">Graph History</span>
          <button type="button" className="d360-btn d360-btn-sm" onClick={onClose}>
            Close
          </button>
        </div>
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11.5, cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={showAllSpaces}
            onChange={(e) => onToggleAllSpaces(e.target.checked)}
          />
          <span>All spaces ({totalHistoryCount})</span>
        </label>
      </div>
      <div className="d360-scroll">
        {history.length === 0 ? (
          <div className="d360-empty">
            {showAllSpaces
              ? 'No graph fetches recorded yet.'
              : `No graph fetches recorded in Data Space "${activeDataspace}".`}
          </div>
        ) : (
          history.map((entry) => (
            <GraphHistoryEntry
              key={entry.id}
              entry={entry}
              activeDataspace={activeDataspace}
              copyStatus={copyState?.id === entry.id ? copyState.status : null}
              onLoadHistory={onLoadHistory}
              onCopyPath={handleCopyPath}
            />
          ))
        )}
      </div>
    </aside>
  );
}
