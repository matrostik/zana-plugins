import React, { useMemo } from 'react';
import type { HistoryEntry } from '../shared/protocol.ts';
import { wordCharSummary } from './historyFormatters.ts';
import { SelectionContextMenu, useSelectionContextMenu } from './SelectionContextMenu.tsx';
import { computeWordDiff } from './textDiff.ts';

function HistoryDetailDiffCard({
  rawText,
  outputText,
  onContextMenu
}: {
  rawText: string;
  outputText: string;
  onContextMenu: (e: React.MouseEvent<HTMLElement>) => void;
}) {
  const diffTokens = useMemo(() => computeWordDiff(rawText, outputText), [outputText, rawText]);
  return (
    <div className="ds-history-text-card">
      <div className="ds-pane-header">
        <span className="ds-pane-title">Word Diff (Raw → Refined)</span>
      </div>
      <div className="ds-history-text-body" data-testid="history-diff-view" onContextMenu={onContextMenu}>
        {diffTokens.map((token, idx) => (
          <span
            key={idx}
            className={
              token.type === 'added'
                ? 'ds-diff-added'
                : token.type === 'removed'
                  ? 'ds-diff-removed'
                  : 'ds-diff-unchanged'
            }
          >
            {token.text}
          </span>
        ))}
      </div>
    </div>
  );
}

function HistoryDetailTextCards({
  entry,
  hasDistinctOutput,
  onContextMenu
}: {
  entry: HistoryEntry;
  hasDistinctOutput: boolean;
  onContextMenu: (e: React.MouseEvent<HTMLElement>) => void;
}) {
  const rawTitle = entry.kind === 'refinement' ? 'Original Input' : hasDistinctOutput ? 'Raw Transcript' : 'Transcript';
  return (
    <>
      {hasDistinctOutput ? (
        <div className="ds-history-text-card">
          <div className="ds-pane-header">
            <span className="ds-pane-title">Refined Output</span>
            <span style={{ fontSize: 11, color: 'var(--ds-text-subtle)' }}>{wordCharSummary(entry.outputText)}</span>
          </div>
          <div className="ds-history-text-body" onContextMenu={onContextMenu}>
            {entry.outputText}
          </div>
        </div>
      ) : null}
      <div className="ds-history-text-card">
        <div className="ds-pane-header">
          <span className="ds-pane-title">{rawTitle}</span>
          <span style={{ fontSize: 11, color: 'var(--ds-text-subtle)' }}>{wordCharSummary(entry.rawText)}</span>
        </div>
        <div className="ds-history-text-body" onContextMenu={onContextMenu}>
          {entry.rawText}
        </div>
      </div>
    </>
  );
}

function CustomInstructionsCard({
  customPrompt,
  onContextMenu
}: {
  customPrompt: string;
  onContextMenu: (e: React.MouseEvent<HTMLElement>) => void;
}): React.ReactElement {
  return (
    <div className="ds-history-text-card">
      <div className="ds-pane-header">
        <span className="ds-pane-title">Custom Instructions</span>
      </div>
      <div
        className="ds-history-text-body"
        style={{ fontSize: 12, color: 'var(--ds-text-muted)' }}
        onContextMenu={onContextMenu}
      >
        {customPrompt}
      </div>
    </div>
  );
}

export function HistoryDetailContent({
  entry,
  hasDistinctOutput,
  showDiff,
  onStatusNotice
}: {
  entry: HistoryEntry;
  hasDistinctOutput: boolean;
  showDiff: boolean;
  onStatusNotice?: (message: string) => void;
}): React.ReactElement {
  const selectionMenu = useSelectionContextMenu({
    onCopied: () => onStatusNotice?.('Selected text copied to clipboard!'),
    onCopyFailed: () => onStatusNotice?.('Failed to copy to clipboard.')
  });

  return (
    <>
      {entry.customPrompt ? (
        <CustomInstructionsCard customPrompt={entry.customPrompt} onContextMenu={selectionMenu.handleContextMenu} />
      ) : null}
      {showDiff && hasDistinctOutput ? (
        <HistoryDetailDiffCard
          rawText={entry.rawText}
          outputText={entry.outputText}
          onContextMenu={selectionMenu.handleContextMenu}
        />
      ) : (
        <HistoryDetailTextCards
          entry={entry}
          hasDistinctOutput={hasDistinctOutput}
          onContextMenu={selectionMenu.handleContextMenu}
        />
      )}
      <SelectionContextMenu
        menu={selectionMenu.menu}
        menuRef={selectionMenu.menuRef}
        onCopy={() => void selectionMenu.handleCopySelection()}
      />
    </>
  );
}
