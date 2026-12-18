import React from 'react';
import type { HistoryEntry } from '../shared/protocol.ts';
import { HistoryDetailContent } from './HistoryDetailCards.tsx';
import {
  PROVIDER_LABELS,
  SOURCE_LABELS,
  formatDuration,
  formatEntryKindLabel,
  formatFullTimestamp
} from './historyFormatters.ts';

export interface HistoryDetailPaneProps {
  entry: HistoryEntry;
  projectName: string | null;
  showDiff: boolean;
  onToggleDiff: () => void;
  onCopyText: (text: string, target: 'output' | 'raw') => void;
  onLoadIntoStudio: (entry: HistoryEntry) => void;
  onInsertIntoComposer: (text: string) => void;
  onToggleStar: (entry: HistoryEntry) => void;
  onDelete: (entry: HistoryEntry) => void;
  onOpenThread?: (threadId: string) => void;
  onStatusNotice?: (message: string) => void;
  copiedTarget: 'output' | 'raw' | null;
}

function HistoryDetailHeader({
  entry,
  projectName,
  onOpenThread
}: {
  entry: HistoryEntry;
  projectName: string | null;
  onOpenThread?: (threadId: string) => void;
}) {
  const audioDur = formatDuration(entry.audioDurationMs);
  const procDur = formatDuration(entry.processingDurationMs);

  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
        <div className="ds-history-meta-row">
          <span className={`ds-kind-badge ds-kind-${entry.kind}`}>{formatEntryKindLabel(entry)}</span>
          <span className="ds-source-badge">{SOURCE_LABELS[entry.source] ?? entry.source}</span>
          {projectName ? <span className="ds-badge ds-badge-project">{projectName}</span> : null}
          <span>{formatFullTimestamp(entry.createdAt)}</span>
        </div>
        {entry.threadId && onOpenThread ? (
          <button
            type="button"
            className="ds-btn"
            style={{ padding: '4px 9px', fontSize: 11 }}
            onClick={() => onOpenThread(entry.threadId!)}
          >
            Open thread
          </button>
        ) : null}
      </div>

      <div className="ds-history-meta-row">
        {entry.sttProvider ? (
          <span className="ds-pill">
            STT: {PROVIDER_LABELS[entry.sttProvider] ?? entry.sttProvider}
            {entry.sttModel ? ` (${entry.sttModel})` : ''}
          </span>
        ) : null}
        {entry.llmProvider ? (
          <span className="ds-pill">
            LLM: {PROVIDER_LABELS[entry.llmProvider] ?? entry.llmProvider}
            {entry.llmModel ? ` (${entry.llmModel})` : ''}
          </span>
        ) : null}
        {audioDur ? <span className="ds-pill">Recorded: {audioDur}</span> : null}
        {procDur ? <span className="ds-pill">Processed: {procDur}</span> : null}
      </div>
    </>
  );
}

function HistoryDetailActions({
  entry,
  primaryText,
  hasDistinctOutput,
  showDiff,
  copiedTarget,
  onToggleDiff,
  onCopyText,
  onLoadIntoStudio,
  onInsertIntoComposer,
  onToggleStar,
  onDelete
}: {
  entry: HistoryEntry;
  primaryText: string;
  hasDistinctOutput: boolean;
  showDiff: boolean;
  copiedTarget: 'output' | 'raw' | null;
  onToggleDiff: () => void;
  onCopyText: (text: string, target: 'output' | 'raw') => void;
  onLoadIntoStudio: (entry: HistoryEntry) => void;
  onInsertIntoComposer: (text: string) => void;
  onToggleStar: (entry: HistoryEntry) => void;
  onDelete: (entry: HistoryEntry) => void;
}) {
  return (
    <div className="ds-history-actions-bar">
      <button type="button" className="ds-btn ds-btn-primary" onClick={() => onLoadIntoStudio(entry)}>
        Load into Studio
      </button>
      <button type="button" className="ds-btn" onClick={() => onInsertIntoComposer(primaryText)}>
        Insert into Composer
      </button>
      <button type="button" className="ds-btn" onClick={() => onCopyText(primaryText, 'output')}>
        {copiedTarget === 'output' ? 'Copied' : hasDistinctOutput ? 'Copy Output' : 'Copy'}
      </button>
      {hasDistinctOutput ? (
        <>
          <button type="button" className="ds-btn" onClick={() => onCopyText(entry.rawText, 'raw')}>
            {copiedTarget === 'raw' ? 'Copied Raw' : 'Copy Raw'}
          </button>
          <button type="button" className="ds-btn" aria-pressed={showDiff} onClick={onToggleDiff}>
            {showDiff ? 'View Clean' : 'View Diff'}
          </button>
        </>
      ) : null}
      <button type="button" className="ds-btn" aria-pressed={entry.starred} onClick={() => onToggleStar(entry)}>
        <span className={entry.starred ? 'ds-star-active' : undefined}>{entry.starred ? '★' : '☆'}</span>
        <span>{entry.starred ? 'Starred' : 'Star'}</span>
      </button>
      <button type="button" className="ds-btn ds-btn-danger" style={{ marginLeft: 'auto' }} onClick={() => onDelete(entry)}>
        Delete
      </button>
    </div>
  );
}

export function HistoryDetailPane({
  entry,
  projectName,
  showDiff,
  onToggleDiff,
  onCopyText,
  onLoadIntoStudio,
  onInsertIntoComposer,
  onToggleStar,
  onDelete,
  onOpenThread,
  onStatusNotice,
  copiedTarget
}: HistoryDetailPaneProps): React.ReactElement {
  const hasDistinctOutput = entry.rawText !== entry.outputText;
  const primaryText = entry.outputText || entry.rawText;

  return (
    <section className="ds-history-detail-pane" aria-label="Activity details">
      <div className="ds-history-detail-header">
        <HistoryDetailHeader entry={entry} projectName={projectName} onOpenThread={onOpenThread} />
        <HistoryDetailActions
          entry={entry}
          primaryText={primaryText}
          hasDistinctOutput={hasDistinctOutput}
          showDiff={showDiff}
          copiedTarget={copiedTarget}
          onToggleDiff={onToggleDiff}
          onCopyText={onCopyText}
          onLoadIntoStudio={onLoadIntoStudio}
          onInsertIntoComposer={onInsertIntoComposer}
          onToggleStar={onToggleStar}
          onDelete={onDelete}
        />
      </div>

      {entry.refineNotice ? (
        <div
          role="status"
          style={{
            padding: '8px 12px',
            borderRadius: 6,
            background: 'rgba(234, 179, 8, 0.1)',
            border: '1px solid rgba(234, 179, 8, 0.3)',
            color: '#fde047',
            fontSize: 12
          }}
        >
          Cleanup fallback: {entry.refineNotice.message}
        </div>
      ) : null}

      <HistoryDetailContent
        entry={entry}
        hasDistinctOutput={hasDistinctOutput}
        showDiff={showDiff}
        onStatusNotice={onStatusNotice}
      />
    </section>
  );
}
