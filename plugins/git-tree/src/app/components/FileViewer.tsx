import React, { useEffect, useRef } from 'react';
import type { DiffViewMode, GitFileContent, GitFileDiff } from '../../server/types.js';
import { buildSplitDiffRows } from '../graph-layout.js';
import { BlameView, type BlameViewProps } from './BlameView.js';

export type FileViewMode = 'diff' | 'source' | 'blame';

/** Finding out how the open file came to be what it is. */
export interface FileHistoryHandlers {
  loadBlame: BlameViewProps['loadBlame'];
  onOpenCommit: BlameViewProps['onOpenCommit'];
  onShowHistory: (filePath: string) => void;
}

export interface FileViewerProps {
  history?: FileHistoryHandlers;
  /** Changes identity when the shown commit is loaded again. */
  version?: unknown;
  dateFormat: BlameViewProps['dateFormat'];
  viewMode: FileViewMode;
  onChangeViewMode: (mode: FileViewMode) => void;
  selectedFilePath: string | null;
  selectedFileStaged?: boolean;
  fileDiff: GitFileDiff | null;
  loadingDiff: boolean;
  fileContent?: GitFileContent | null;
  loadingContent?: boolean;
  diffViewMode: DiffViewMode;
  onLoadFileContent?: (filePath: string) => void;
  onChangeDiffViewMode: (mode: DiffViewMode) => void;
  onCopyText: (text: string, label: string) => void;
}

/** The open file, as a diff, as its full source, or with the commit that changed each line. */
export function FileViewer(props: FileViewerProps) {
  const { selectedFilePath, viewMode, history, fileContent, fileDiff } = props;
  const diffViewerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (selectedFilePath) {
      diffViewerRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
    }
  }, [selectedFilePath]);

  if (!selectedFilePath) {
    return (
      <div
        className="gg-empty"
        style={{
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px'
        }}
      >
        Select a file from the list to inspect changes.
      </div>
    );
  }
  return (
    <div className="gg-diff-viewer" data-testid="gg-diff-viewer" ref={diffViewerRef}>
      <FileViewerToolbar {...props} selectedFilePath={selectedFilePath} />
      <div className="gg-diff-content-scroll">
        {viewMode === 'blame' && history ? (
          <BlameView
            filePath={selectedFilePath}
            loadBlame={history.loadBlame}
            version={props.version}
            dateFormat={props.dateFormat}
            onOpenCommit={(hash, filePath) => {
              props.onChangeViewMode('diff');
              history.onOpenCommit(hash, filePath);
            }}
          />
        ) : viewMode === 'source' ? (
          <SourceView content={fileContent} loading={props.loadingContent} />
        ) : (
          <DiffView diff={fileDiff} loading={props.loadingDiff} mode={props.diffViewMode} />
        )}
      </div>
    </div>
  );
}

function FileViewerToolbar({
  selectedFilePath,
  selectedFileStaged,
  fileDiff,
  fileContent,
  viewMode,
  history,
  diffViewMode,
  onChangeViewMode: setViewMode,
  onLoadFileContent,
  onChangeDiffViewMode,
  onCopyText
}: FileViewerProps & {
  selectedFilePath: string;
}) {
  return (
    <div className="gg-diff-toolbar">
      <span
        style={{
          fontFamily: 'var(--font-mono, monospace)',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
          fontWeight: 600
        }}
        title={selectedFilePath}
      >
        {selectedFilePath}
      </span>
      {selectedFileStaged !== undefined && (
        <span className="gg-file-badge" data-testid="gg-diff-side">
          {selectedFileStaged ? 'staged' : 'unstaged'}
        </span>
      )}
      <div className="gg-flex-row gg-gap-4">
        <button
          type="button"
          className={`gg-btn gg-btn-pad-8 ${viewMode === 'diff' ? 'gg-btn-active' : ''}`}
          onClick={() => setViewMode('diff')}
          data-testid="gg-view-diff-btn"
          title="View diff changes"
        >
          Diff
        </button>
        <button
          type="button"
          className={`gg-btn gg-btn-pad-8 ${viewMode === 'source' ? 'gg-btn-active' : ''}`}
          onClick={() => {
            setViewMode('source');
            if (selectedFilePath && !fileContent) {
              onLoadFileContent?.(selectedFilePath);
            }
          }}
          data-testid="gg-view-source-btn"
          title="View full source code"
        >
          Source Code
        </button>
        {history && (
          <>
            <button
              type="button"
              className={`gg-btn gg-btn-pad-8 ${viewMode === 'blame' ? 'gg-btn-active' : ''}`}
              onClick={() => setViewMode('blame')}
              data-testid="gg-view-blame-btn"
              title="Show which commit last changed each line"
            >
              Blame
            </button>
            <button
              type="button"
              className="gg-btn gg-btn-pad-8"
              onClick={() => history.onShowHistory(selectedFilePath)}
              data-testid="gg-file-history-btn"
              title="List the commits that changed this file"
            >
              History
            </button>
          </>
        )}

        {viewMode === 'diff' && (
          <>
            <button
              type="button"
              className={`gg-btn gg-btn-compact-11 ${diffViewMode === 'unified' ? 'gg-btn-active' : ''}`}
              onClick={() => onChangeDiffViewMode('unified')}
              data-testid="gg-diff-unified-btn"
            >
              Unified
            </button>
            <button
              type="button"
              className={`gg-btn gg-btn-compact-11 ${diffViewMode === 'split' ? 'gg-btn-active' : ''}`}
              onClick={() => onChangeDiffViewMode('split')}
              data-testid="gg-diff-split-btn"
            >
              Split
            </button>
          </>
        )}

        {viewMode !== 'blame' && (
          <button
            type="button"
            className="gg-btn gg-btn-icon gg-btn-compact-11"
            title={viewMode === 'source' ? 'Copy file content' : 'Copy diff'}
            onClick={() =>
              onCopyText(
                viewMode === 'source'
                  ? (fileContent?.content ?? '')
                  : (fileDiff?.rawDiff ?? ''),
                viewMode === 'source' ? 'Source code' : 'Diff'
              )
            }
          >
            📋
          </button>
        )}
      </div>
    </div>

  );
}

function Message({ children }: { children: string }) {
  return <div className="gg-empty gg-pad-16">{children}</div>;
}

function SourceView({
  content: fileContent,
  loading
}: {
  content: GitFileContent | null | undefined;
  loading: boolean | undefined;
}) {
  if (loading) return <Message>Loading source code…</Message>;
  if (!fileContent) return <Message>No source code available for this file.</Message>;
  if (fileContent.isBinary) return <Message>Binary file — cannot display text content.</Message>;
  return (
    <table className="gg-source-table" data-testid="gg-source-code-table">
        <tbody>
          {fileContent.content.split(/\r?\n/).map((line, idx) => (
            <tr key={idx} className="gg-source-line">
              <td className="gg-diff-gutter">{idx + 1}</td>
              <td className="gg-diff-code">{line || ' '}</td>
            </tr>
          ))}
        </tbody>
      </table>
  );
}

function DiffView({
  diff,
  loading,
  mode
}: {
  diff: GitFileDiff | null;
  loading: boolean;
  mode: DiffViewMode;
}) {
  if (loading) return <Message>Loading diff…</Message>;
  if (!diff) return <Message>Select a file to inspect its diff.</Message>;
  if (diff.isBinary) {
    return <Message>Binary file changed — inline text diff not available.</Message>;
  }
  if (diff.hunks.length === 0) {
    return <Message>No textual diff hunks (empty file or mode-only change).</Message>;
  }
  return mode === 'unified' ? <UnifiedDiff diff={diff} /> : <SplitDiff diff={diff} />;
}

function UnifiedDiff({ diff: fileDiff }: { diff: GitFileDiff }) {
  return (
    <table className="gg-diff-table" data-testid="gg-diff-unified-table">
      <tbody>
        {fileDiff.hunks.map((hunk, hIdx) => (
          <React.Fragment key={hIdx}>
            <tr className="gg-diff-hunk-header">
              <td colSpan={3} className="gg-diff-code">
                {hunk.header}
              </td>
            </tr>
            {hunk.lines.map((line, lIdx) => (
              <tr
                key={`${hIdx}-${lIdx}`}
                className={
                  line.type === 'add'
                    ? 'gg-diff-line-add'
                    : line.type === 'del'
                      ? 'gg-diff-line-del'
                      : ''
                }
              >
                <td className="gg-diff-gutter">
                  {line.oldLineNumber ?? ''}
                </td>
                <td className="gg-diff-gutter">
                  {line.newLineNumber ?? ''}
                </td>
                <td className="gg-diff-code">
                  {line.type === 'add'
                    ? `+${line.content}`
                    : line.type === 'del'
                      ? `-${line.content}`
                      : ` ${line.content}`}
                </td>
              </tr>
            ))}
          </React.Fragment>
        ))}
      </tbody>
    </table>
  );
}

function SplitDiff({ diff: fileDiff }: { diff: GitFileDiff }) {
  return (
    <table className="gg-diff-table" data-testid="gg-diff-split-table">
      <tbody>
        {fileDiff.hunks.map((hunk, hIdx) => {
          const splitRows = buildSplitDiffRows(hunk);
          return (
            <React.Fragment key={hIdx}>
              <tr className="gg-diff-hunk-header">
                <td colSpan={4} className="gg-diff-code">
                  {hunk.header}
                </td>
              </tr>
              {splitRows.map((row, rIdx) => (
                <tr key={`${hIdx}-${rIdx}`}>
                  <td
                    className={`gg-diff-gutter ${
                      row.leftType === 'del' ? 'gg-diff-line-del' : ''
                    }`}
                  >
                    {row.leftLineNumber ?? ''}
                  </td>
                  <td
                    className={`gg-diff-code gg-diff-half-width ${
                      row.leftType === 'del' ? 'gg-diff-line-del' : ''
                    }`}
                  >
                    {row.leftContent}
                  </td>
                  <td
                    className={`gg-diff-gutter ${
                      row.rightType === 'add' ? 'gg-diff-line-add' : ''
                    }`}
                  >
                    {row.rightLineNumber ?? ''}
                  </td>
                  <td
                    className={`gg-diff-code gg-diff-half-width ${
                      row.rightType === 'add' ? 'gg-diff-line-add' : ''
                    }`}
                  >
                    {row.rightContent}
                  </td>
                </tr>
              ))}
            </React.Fragment>
          );
        })}
      </tbody>
    </table>
  );
}
