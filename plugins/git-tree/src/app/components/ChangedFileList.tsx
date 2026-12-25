import React, { useMemo, useState } from 'react';
import type { FileViewType, GitFileChange } from '../../server/types.js';
import { buildFileTree, type FileTreeNode } from '../graph-layout.js';

const BASE_INDENT_PX = 12;
const INDENT_PER_LEVEL_PX = 14;

const indent = (depth: number) => ({
  paddingLeft: `${BASE_INDENT_PX + depth * INDENT_PER_LEVEL_PX}px`
});

/** What can be done with uncommitted files. */
export interface StagingHandlers {
  onStage: (filePaths: string[]) => void;
  onUnstage: (filePaths: string[]) => void;
  onDiscard: (file: GitFileChange) => void;
}

export interface ChangedFileListProps {
  files: GitFileChange[];
  fileViewType: FileViewType;
  compactFolders: boolean;
  selectedFilePath: string | null;
  /** Tells the two entries of a partly staged file apart. */
  selectedFileStaged?: boolean;
  /** Null when no code review is active, which hides the checkboxes. */
  reviewedFiles: ReadonlySet<string> | null;
  /** The scrolling element, which the details pane measures to size its columns. */
  listRef: React.Ref<HTMLDivElement>;
  onSelectFile: (file: GitFileChange) => void;
  onToggleReviewedFile: (filePath: string, reviewed: boolean) => void;
  onMarkResolved?: (filePath: string) => void;
  /** Given for uncommitted changes, which are then grouped by whether they are staged. */
  staging?: StagingHandlers;
  onCopyText: (text: string, label: string) => void;
}

/** The files of a commit, a comparison, or the working tree, as a flat list or a folder tree. */
export function ChangedFileList(props: ChangedFileListProps) {
  const { files, staging } = props;
  return (
    <div ref={props.listRef} className="gg-file-list" data-testid="gg-file-list">
      {files.length === 0 ? (
        <div className="gg-empty gg-pad-12">No file changes in this commit.</div>
      ) : staging ? (
        <WorkingTreeSections {...props} staging={staging} />
      ) : (
        <FileRows {...props} />
      )}
    </div>
  );
}

function WorkingTreeSections({
  staging,
  ...props
}: ChangedFileListProps & { staging: StagingHandlers }) {
  // Memoized so that an unrelated render does not rebuild the folder trees.
  const { conflicted, staged, unstaged } = useMemo(
    () => ({
      conflicted: props.files.filter((file) => file.conflicted),
      staged: props.files.filter((file) => file.staged),
      unstaged: props.files.filter((file) => !file.staged && !file.conflicted)
    }),
    [props.files]
  );
  const pathsOf = (files: GitFileChange[]) => files.map((file) => file.newPath);
  const listProps = { ...props, staging };
  return (
    <>
      {conflicted.length > 0 && (
        <FileSection {...listProps} id="conflicts" title="Conflicts" files={conflicted} />
      )}
      <FileSection
        {...listProps}
        id="staged"
        title="Staged"
        files={staged}
        bulkAction={{ label: 'Unstage all', run: () => staging.onUnstage(pathsOf(staged)) }}
      />
      <FileSection
        {...listProps}
        id="unstaged"
        title="Changes"
        files={unstaged}
        bulkAction={{ label: 'Stage all', run: () => staging.onStage(pathsOf(unstaged)) }}
      />
    </>
  );
}

function FileSection({
  id,
  title,
  bulkAction,
  ...props
}: ChangedFileListProps & {
  id: string;
  title: string;
  bulkAction?: { label: string; run: () => void };
}) {
  const { files } = props;
  return (
    <section data-testid={`gg-files-${id}`}>
      <div className="gg-file-section-header">
        <span>
          {title} ({files.length})
        </span>
        {bulkAction && files.length > 0 && (
          <button type="button" className="gg-btn gg-btn-compact-10" onClick={bulkAction.run}>
            {bulkAction.label}
          </button>
        )}
      </div>
      <FileRows {...props} />
    </section>
  );
}

function FileRows(props: ChangedFileListProps) {
  if (props.fileViewType === 'tree') return <FileTree {...props} />;
  return (
    <>
      {props.files.map((change) => (
        <FileRow key={fileKey(change)} {...props} change={change} label={fullPath(change)} depth={0} />
      ))}
    </>
  );
}

const fileKey = (change: GitFileChange) =>
  `${change.newPath}:${change.staged ? 'staged' : 'work'}`;

const fullPath = ({ oldPath, newPath }: GitFileChange) =>
  oldPath !== newPath ? `${oldPath} → ${newPath}` : newPath;

function FileTree(props: ChangedFileListProps) {
  const { files, compactFolders } = props;
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const tree = useMemo(() => buildFileTree(files, compactFolders), [files, compactFolders]);

  const renderNodes = (nodes: FileTreeNode[], depth: number): React.ReactNode =>
    nodes.map((node) => {
      if (node.kind === 'file' && node.fileChange) {
        const change = node.fileChange;
        return (
          <FileRow key={fileKey(change)} {...props} change={change} label={node.name} depth={depth} />
        );
      }
      const isCollapsed = Boolean(collapsed[node.path]);
      return (
        <React.Fragment key={`folder:${node.path}`}>
          <div
            className="gg-folder-row"
            style={indent(depth)}
            onClick={() => setCollapsed((prev) => ({ ...prev, [node.path]: !prev[node.path] }))}
          >
            <span>{isCollapsed ? '▸' : '▾'}</span>
            <span>📁 {node.name}</span>
          </div>
          {!isCollapsed && renderNodes(node.children, depth + 1)}
        </React.Fragment>
      );
    });

  return <>{renderNodes(tree, 0)}</>;
}

interface FileRowProps extends ChangedFileListProps {
  change: GitFileChange;
  label: string;
  depth: number;
}

function FileRow({ change, label, depth, ...props }: FileRowProps) {
  const { reviewedFiles, onMarkResolved, staging } = props;
  const isSelected =
    props.selectedFilePath === change.newPath && props.selectedFileStaged === change.staged;
  const isReviewed = Boolean(reviewedFiles?.has(change.newPath));
  return (
    <div
      className={`gg-file-row ${isSelected ? 'selected' : ''}`}
      style={indent(depth)}
      onClick={() => props.onSelectFile(change)}
      data-testid={`gg-file-row-${change.newPath}`}
    >
      {reviewedFiles && (
        <input
          type="checkbox"
          checked={isReviewed}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => props.onToggleReviewedFile(change.newPath, e.target.checked)}
          title="Mark file as reviewed"
        />
      )}
      <span className={`gg-file-status gg-file-status-${change.status}`}>
        {change.conflicted ? '!' : change.status}
      </span>
      <span
        className="gg-file-path"
        style={{
          textDecoration: isReviewed ? 'line-through' : undefined,
          opacity: isReviewed ? 0.65 : 1
        }}
        title={fullPath(change)}
      >
        {label}
        {change.conflicted && <span className="gg-file-conflict">(conflict)</span>}
        {!staging && change.staged !== undefined && (
          <span className="gg-file-badge">({change.staged ? 'staged' : 'unstaged'})</span>
        )}
      </span>
      <LineCounts change={change} />
      {change.conflicted && onMarkResolved && (
        <RowButton
          title="Stage this file as resolved"
          onClick={() => onMarkResolved(change.newPath)}
        >
          Mark resolved
        </RowButton>
      )}
      {staging && !change.conflicted && <StagingButtons change={change} staging={staging} />}
      <RowButton
        className="gg-btn-icon"
        title="Copy File Path"
        onClick={() => props.onCopyText(change.newPath, 'File path')}
      >
        📋
      </RowButton>
    </div>
  );
}

function StagingButtons({
  change,
  staging
}: {
  change: GitFileChange;
  staging: StagingHandlers;
}) {
  if (change.staged) {
    return (
      <RowButton title="Leave out of the next commit" onClick={() => staging.onUnstage([change.newPath])}>
        Unstage
      </RowButton>
    );
  }
  return (
    <>
      <RowButton
        className="gg-btn-danger"
        title={change.untracked ? 'Delete this file' : 'Undo the unstaged changes'}
        onClick={() => staging.onDiscard(change)}
      >
        Discard…
      </RowButton>
      <RowButton title="Include in the next commit" onClick={() => staging.onStage([change.newPath])}>
        Stage
      </RowButton>
    </>
  );
}

function LineCounts({ change: { additions, deletions } }: { change: GitFileChange }) {
  return (
    <span className="gg-file-stat">
      {additions !== null && additions > 0 && <span className="gg-stat-add">+{additions}</span>}
      {deletions !== null && deletions > 0 && <span className="gg-stat-del">-{deletions}</span>}
    </span>
  );
}

/** A button inside a row; clicking it does not also select the file. */
function RowButton({
  className = '',
  title,
  onClick,
  children
}: {
  className?: string;
  title: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      className={`gg-btn ${className} gg-btn-compact-10`}
      title={title}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      {children}
    </button>
  );
}
