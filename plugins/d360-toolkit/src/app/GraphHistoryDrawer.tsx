import { useState } from 'react';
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

function summarizeHistoryQuery(entry: DataGraphHistoryRecord): string {
  if (entry.mode === 'id') {
    return entry.recordId ? `ID: ${entry.recordId}` : entry.requestPath;
  }
  const filled = entry.lookupKeys
    .filter((k) => k.fieldPath.trim() || k.value.trim())
    .map((k) => `${k.fieldPath.trim()}=${k.value.trim()}`);
  return filled.length > 0 ? filled.join(' & ') : entry.requestPath;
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
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyPath = async (id: string, path: string) => {
    await copyTextToClipboard(path);
    setCopiedId(id);
    setTimeout(() => {
      setCopiedId((prev) => (prev === id ? null : prev));
    }, 1500);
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
          history.map((h) => {
            const hSpace = h.dataspace || DEFAULT_DATASPACE;
            const isOtherSpace = hSpace !== activeDataspace;
            const summary = summarizeHistoryQuery(h);
            const sizeKb = h.byteLength > 0 ? ` · ${(h.byteLength / 1024).toFixed(1)} KB` : '';
            return (
              <div
                key={h.id}
                className="d360-dg-card"
                title={
                  isOtherSpace
                    ? `Click to switch to "${hSpace}" and load ${h.graphEntityName}`
                    : `Click to load ${h.graphEntityName}`
                }
                onClick={() => void onLoadHistory(h)}
              >
                <div className="d360-row-between">
                  <div style={{ display: 'inline-flex', gap: 4, alignItems: 'center' }}>
                    <span className={`d360-badge ${h.status === 'FINISHED' ? 'd360-badge-rt' : 'd360-badge-danger'}`}>
                      {h.status}
                    </span>
                    <span className={`d360-badge ${isOtherSpace ? 'd360-badge-prod' : 'd360-badge-ds'}`}>
                      {hSpace}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="d360-btn d360-btn-sm"
                    title="Copy request path without switching Data Space"
                    onClick={(e) => {
                      e.stopPropagation();
                      void handleCopyPath(h.id, h.requestPath);
                    }}
                  >
                    {copiedId === h.id ? 'Copied' : 'Copy Path'}
                  </button>
                </div>
                <div
                  style={{
                    fontSize: 11.5,
                    fontWeight: 600,
                    fontFamily: 'var(--d360-mono)',
                    marginTop: 5,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {h.graphEntityName}
                </div>
                <div style={{ fontSize: 11, opacity: 0.7, marginTop: 3 }}>
                  {h.recordCount} {h.recordCount === 1 ? 'record' : 'records'} · {h.latencyMs} ms{sizeKb}
                </div>
                <div
                  style={{
                    fontSize: 11,
                    fontFamily: 'var(--d360-mono)',
                    marginTop: 4,
                    opacity: h.error ? 0.9 : 0.8,
                    color: h.error ? 'var(--d360-danger)' : undefined,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {h.error ? h.error : summary}
                </div>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}
