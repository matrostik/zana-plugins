import React, { useCallback, useRef, useState } from 'react';
import type { GitFileChange, GitTagDetails } from '../server/types.js';
import { UNCOMMITTED_COMMIT_HASH } from '../server/types.js';
import { remoteOfSameBranch } from './graph-layout.js';
import { copyText } from './clipboard.js';
import { CommitBox } from './components/CommitBox.js';
import { CommitDetailsPane } from './components/CommitDetailsPane.js';
import { CommitListPanel } from './components/CommitListPanel.js';
import { CommitTable } from './components/CommitTable.js';
import { ContextMenuOverlay, type ContextMenuTarget } from './components/ContextMenu.js';
import { ControlBar } from './components/ControlBar.js';
import { GitTreeDetachedPlaceholder } from './components/DetachedPlaceholder.js';
import type { ActiveGitDialog } from './components/dialogs/dialog-types.js';
import { GitActionDialogModal } from './components/dialogs/GitActionDialogModal.js';
import { FindWidget } from './components/FindWidget.js';
import { ROW_HEIGHT } from './components/GraphSvg.js';
import { OperationBanner } from './components/OperationBanner.js';
import { RepoSettingsWidget } from './components/RepoSettingsWidget.js';
import { useAskAgent } from './hooks/useAskAgent.js';
import { useAutoRefresh } from './hooks/useAutoRefresh.js';
import { useColumnWidths } from './hooks/useColumnWidths.js';
import { useCommitDraft } from './hooks/useCommitDraft.js';
import { useCommitFind } from './hooks/useCommitFind.js';
import { useCommitList } from './hooks/useCommitList.js';
import { useCommitSelection } from './hooks/useCommitSelection.js';
import { useGitActions } from './hooks/useGitActions.js';
import { useNotifier } from './hooks/useNotifier.js';
import { useProjectSelection } from './hooks/useProjectSelection.js';
import { useRepoGraph, type RepoGraph } from './hooks/useRepoGraph.js';

export interface GitTreeProjectTabProps {
  pluginId: string;
  projectId?: string;
  headerActions?: React.ReactNode;
}
export type GitGraphProjectTabProps = GitTreeProjectTabProps;

/** What to show instead of the commit rows, or null when there are commits to show. */
function graphPlaceholder(
  repoGraph: RepoGraph,
  actions: Pick<ReturnType<typeof useGitActions>, 'initializing' | 'initRepo'>
): React.ReactNode {
  if (repoGraph.loading && !repoGraph.graph) {
    return <div className="gg-empty">Loading Git Tree…</div>;
  }
  if (repoGraph.loadError) {
    return (
      <div className="gg-empty">
        <div>Failed to load Git Tree: {repoGraph.loadError}</div>
        <button
          type="button"
          className="gg-btn"
          style={{ marginTop: '8px' }}
          onClick={() => void repoGraph.reload()}
        >
          Retry
        </button>
      </div>
    );
  }
  if (repoGraph.repos.length === 0) {
    return (
      <div className="gg-empty" style={{ gap: '12px' }}>
        <div>No Git repositories found in this project.</div>
        <button
          type="button"
          className="gg-btn gg-btn-primary"
          data-testid="gg-init-repo-btn"
          disabled={actions.initializing}
          onClick={() => void actions.initRepo()}
        >
          {actions.initializing ? 'Initializing…' : 'Initialize Git Repository'}
        </button>
      </div>
    );
  }
  if (repoGraph.commits.length === 0) {
    return (
      <div className="gg-empty">
        {repoGraph.graph?.headHash
          ? 'No commits match the current branch filters.'
          : 'Repository initialized with no commits or uncommitted changes yet.'}
      </div>
    );
  }
  return null;
}

export function GitTreeProjectTab({
  projectId: propProjectId,
  headerActions
}: GitTreeProjectTabProps) {
  const { projects, projectId, selectProject } = useProjectSelection(propProjectId);
  const { banner, notifier } = useNotifier();
  const repoGraph = useRepoGraph(projectId);
  useAutoRefresh(repoGraph);
  const { graph, commits, globalSettings, repoSettings, callRepo } = repoGraph;
  const selection = useCommitSelection(callRepo, notifier, commits);
  const commitList = useCommitList(callRepo);
  const actions = useGitActions(repoGraph, notifier);
  const commitDraft = useCommitDraft(callRepo, actions.run, notifier);
  const askAgent = useAskAgent(projectId, callRepo, notifier);
  const { updateGlobalSettings } = actions;
  const columns = useColumnWidths(
    globalSettings.columnWidths,
    useCallback((columnWidths) => void updateGlobalSettings({ columnWidths }), [updateGlobalSettings])
  );

  const [contextMenu, setContextMenu] = useState<ContextMenuTarget | null>(null);
  const [dialog, setDialog] = useState<ActiveGitDialog | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const tableScrollRef = useRef<HTMLDivElement | null>(null);

  const scrollToRow = (row: number) => {
    const container = tableScrollRef.current;
    if (!container) return;
    const top = Math.max(0, row * ROW_HEIGHT - container.clientHeight / 3);
    container.scrollTo?.({ top, behavior: 'smooth' });
  };
  const find = useCommitFind(commits, (row) => {
    selection.moveTo(commits[row].hash);
    scrollToRow(row);
  });

  const headHash = graph?.headHash ?? null;
  const currentBranch = graph?.currentBranch ?? null;
  const currentUpstream = graph?.currentUpstream ?? null;
  const remotes = graph?.remotes ?? [];
  const pullRemote = remoteOfSameBranch(currentUpstream, currentBranch);

  const scrollToHead = () => {
    const row = commits.findIndex((c) => c.hash === headHash);
    if (row < 0) return;
    selection.select(headHash);
    scrollToRow(row);
  };

  /** Shows a commit, and scrolls to it if the graph has loaded it. */
  const openCommit = (hash: string, filePath?: string) => {
    if (filePath) selection.openFile(hash, filePath);
    else selection.select(hash);
    const row = commits.findIndex((c) => c.hash === hash);
    if (row >= 0) scrollToRow(row);
  };

  const showFileHistory = (filePath: string) => {
    const commitHash = selection.toHash ?? UNCOMMITTED_COMMIT_HASH;
    const files = (selection.comparison ?? selection.details)?.fileChanges ?? [];
    // A rename that is not committed yet has its history under the old name.
    const renamed =
      commitHash === UNCOMMITTED_COMMIT_HASH &&
      files.find((f) => f.newPath === filePath && f.oldPath !== filePath);
    commitList.open({
      kind: 'history',
      commitHash,
      filePath: renamed ? renamed.oldPath : filePath
    });
  };

  const copyToClipboard = async (text: string, label: string) => {
    if (!text) notifier.info(`Nothing to copy: ${label} is empty.`);
    else if (await copyText(text)) notifier.info(`${label} copied to clipboard.`);
    else notifier.error(`Could not copy ${label.toLowerCase()}.`);
  };

  const viewTagDetails = async (tagName: string) => {
    setDialog({ kind: 'tag-details', tagName, details: null });
    await notifier.attempt(async () => {
      const details = await callRepo<GitTagDetails>('getTagDetails', { tagName });
      // Do not reopen the dialog if it was closed or replaced while loading.
      setDialog((prev) =>
        prev?.kind === 'tag-details' && prev.tagName === tagName ? { ...prev, details } : prev
      );
    });
  };

  /** Escape closes the topmost thing that is open. */
  const closeTopmost = () => {
    if (contextMenu) setContextMenu(null);
    else if (dialog) setDialog(null);
    else if (find.open) find.setOpen(false);
    else if (selection.selectedHash) selection.select(null);
    else if (commitList.request) commitList.close();
  };

  const moveSelection = (offset: 1 | -1) => {
    const current = commits.findIndex((c) => c.hash === selection.selectedHash);
    const next = Math.max(0, Math.min(commits.length - 1, current + offset));
    selection.select(commits[next].hash);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    const shortcuts: Record<string, () => void> = {
      f: () => find.setOpen(true),
      h: scrollToHead,
      r: () => void repoGraph.reload()
    };
    const shortcut = e.ctrlKey || e.metaKey ? shortcuts[e.key.toLowerCase()] : undefined;
    if (shortcut) {
      e.preventDefault();
      shortcut();
    } else if (e.key === 'Escape') {
      closeTopmost();
    } else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && commits.length > 0) {
      e.preventDefault();
      moveSelection(e.key === 'ArrowDown' ? 1 : -1);
    }
  };

  const confirmDiscard = ({ newPath, untracked }: GitFileChange) =>
    setDialog({
      kind: 'confirm-action',
      title: untracked ? 'Delete Untracked File?' : 'Discard Changes?',
      message: untracked
        ? `This deletes ${newPath}. It was never committed, so this cannot be undone.`
        : `This discards the unstaged changes in ${newPath}. Staged changes are kept. This cannot be undone.`,
      confirmLabel: untracked ? 'Delete File' : 'Discard Changes',
      action: { kind: 'discard-files', filePaths: [newPath] }
    });

  // A commit the graph has not loaded has no row to show its details under.
  const isInline =
    globalSettings.commitDetailsLocation === 'inline' &&
    (commits.length === 0 || commits.some((c) => c.hash === selection.toHash));
  const detailsPane = selection.selectedHash ? (
    <CommitDetailsPane
      mode={selection.compareWithHash ? 'comparison' : 'single'}
      details={selection.details}
      comparison={selection.comparison}
      loading={selection.loadingDetails}
      inline={isInline}
      fileViewType={globalSettings.fileViewType}
      compactFolders={globalSettings.compactFolders}
      diffViewMode={globalSettings.diffViewMode}
      dateFormat={globalSettings.dateFormat}
      issueRules={repoSettings.issueLinkingRules}
      codeReview={selection.codeReview}
      selectedFilePath={selection.selectedFilePath}
      selectedFileStaged={selection.selectedFileStaged}
      fileDiff={selection.fileDiff}
      loadingDiff={selection.loadingDiff}
      fileContent={selection.fileContent}
      loadingContent={selection.loadingContent}
      onSelectFile={(file) => void selection.selectFile(file)}
      onLoadFileContent={(filePath) => void selection.loadFileContent(filePath)}
      onMarkResolved={(filePath) => void actions.run({ kind: 'mark-resolved', filePath })}
      staging={{
        onStage: (filePaths) => void actions.run({ kind: 'stage-files', filePaths }),
        onUnstage: (filePaths) => void actions.run({ kind: 'unstage-files', filePaths }),
        onDiscard: confirmDiscard
      }}
      commitBox={
        <CommitBox
          files={selection.details?.fileChanges ?? []}
          operation={graph?.operation ?? null}
          canAmend={Boolean(headHash)}
          upstream={currentUpstream}
          draft={commitDraft}
        />
      }
      onChangeFileViewType={(fileViewType) => void updateGlobalSettings({ fileViewType })}
      onToggleCompactFolders={() =>
        void updateGlobalSettings({ compactFolders: !globalSettings.compactFolders })
      }
      onChangeDiffViewMode={(diffViewMode) => void updateGlobalSettings({ diffViewMode })}
      onStartCodeReview={() => void selection.startReview()}
      onToggleReviewedFile={(filePath, reviewed) =>
        void selection.toggleReviewedFile(filePath, reviewed)
      }
      onEndCodeReview={() => void selection.endReview()}
      history={{
        loadBlame: selection.loadBlame,
        onOpenCommit: openCommit,
        onShowHistory: showFileHistory
      }}
      onSelectParentHash={(hash) => openCommit(hash)}
      onAskAgent={(filePath) =>
        void askAgent({
          commitHash: selection.toHash ?? UNCOMMITTED_COMMIT_HASH,
          fromHash: selection.fromHash ?? undefined,
          filePath
        })
      }
      onCopyText={copyToClipboard}
      onClose={() => selection.select(null)}
    />
  ) : null;

  return (
    <div className="gg-root" tabIndex={0} onKeyDown={handleKeyDown} data-testid="gg-project-tab">
      <ControlBar
        projects={projects}
        selectedProjectId={projectId}
        onSelectProject={(nextProjectId) => {
          selectProject(nextProjectId);
          selection.select(null);
          void repoGraph.loadProject(nextProjectId);
        }}
        repos={repoGraph.repos}
        selectedRepoRelPath={repoGraph.relPath}
        onSelectRepo={(relPath) => {
          selection.select(null);
          void repoGraph.selectRepo(relPath);
        }}
        branches={graph?.branches ?? []}
        remoteBranches={graph?.remoteBranches ?? []}
        repoSettings={repoSettings}
        globalSettings={globalSettings}
        loading={repoGraph.loading}
        findOpen={find.open}
        headerActions={headerActions}
        onUpdateRepoSettings={(patch) => void actions.updateRepoSettings(patch)}
        onUpdateGlobalSettings={(patch) => void updateGlobalSettings(patch)}
        onFetch={() =>
          void actions.run({
            kind: 'fetch',
            prune: globalSettings.fetchAndPrune,
            pruneTags: globalSettings.fetchAndPruneTags
          })
        }
        onPush={() => {
          if (currentBranch) setDialog({ kind: 'push-branch', branchName: currentBranch });
        }}
        onPull={
          currentBranch && pullRemote && currentUpstream?.behind
            ? () => setDialog({ kind: 'pull-branch', branchName: currentBranch, remote: pullRemote })
            : undefined
        }
        // The push dialog suggests the first remote, so the count only applies to that one.
        pushCount={pullRemote && pullRemote === remotes[0]?.name ? (currentUpstream?.ahead ?? 0) : 0}
        upstream={currentUpstream}
        canPush={Boolean(currentBranch)}
        onScrollToHead={scrollToHead}
        onToggleFind={() => find.setOpen((open) => !open)}
        onOpenRepoSettings={() => setSettingsOpen(true)}
        onRefresh={() => void repoGraph.reload()}
      />

      {banner && (
        <div
          className={`gg-banner ${banner.kind === 'error' ? 'gg-banner-error' : 'gg-banner-info'}`}
          data-testid="gg-banner"
        >
          <span>{banner.text}</span>
          <button type="button" className="gg-btn gg-btn-icon" onClick={notifier.clear}>
            ✕
          </button>
        </div>
      )}

      <OperationBanner
        state={graph?.operation ?? null}
        onRunAction={(action) => void actions.run(action)}
        onOpenDialog={setDialog}
        onShowFiles={() => selection.select(UNCOMMITTED_COMMIT_HASH)}
        onAskAgent={() =>
          void askAgent({ commitHash: UNCOMMITTED_COMMIT_HASH, topic: 'conflicts' })
        }
      />

      <div className="gg-workspace">
        {find.open && (
          <FindWidget
            query={find.query}
            matchCount={find.matchCount}
            activeMatchIndex={find.activeIndex}
            onChangeQuery={find.changeQuery}
            onNext={find.next}
            onPrev={find.previous}
            onSearchAll={(query) => {
              find.setOpen(false);
              commitList.open({ kind: 'search', query, field: 'message' });
            }}
            onClose={() => find.setOpen(false)}
          />
        )}
        <CommitListPanel
          list={commitList}
          selectedHash={selection.selectedHash}
          dateFormat={globalSettings.dateFormat}
          onOpen={(item) => openCommit(item.commit.hash, item.filePath)}
        />
        <CommitTable
          commits={commits}
          headHash={headHash}
          settings={globalSettings}
          issueRules={repoSettings.issueLinkingRules}
          columns={columns}
          selectedHash={selection.selectedHash}
          compareWithHash={selection.compareWithHash}
          matchingRows={find.matchingRows}
          inlineDetails={isInline ? detailsPane : null}
          placeholder={graphPlaceholder(repoGraph, actions)}
          loadMore={
            repoGraph.canLoadMore
              ? {
                  label: `Load ${repoGraph.pageSize} More Commits`,
                  onClick: () => void repoGraph.loadMore()
                }
              : null
          }
          scrollRef={tableScrollRef}
          onClick={selection.click}
          onOpenMenu={setContextMenu}
          onCheckoutBranch={(branchName) =>
            void actions.run({ kind: 'checkout-branch', branchName })
          }
        />
        {!isInline && detailsPane}
      </div>

      <ContextMenuOverlay
        target={contextMenu}
        currentBranch={currentBranch}
        hasCommits={commits.some((c) => !c.isUncommitted)}
        onClose={() => setContextMenu(null)}
        onRunAction={(action) => void actions.run(action)}
        onOpenDialog={setDialog}
        onOpenPullRequest={(branchName) => void actions.openPullRequest(branchName)}
        onViewTagDetails={(tagName) => void viewTagDetails(tagName)}
        onCopyText={copyToClipboard}
        onAskAgent={(commitHash, filePath) => void askAgent({ commitHash, filePath })}
      />

      <RepoSettingsWidget
        open={settingsOpen}
        remotes={remotes}
        repoSettings={repoSettings}
        globalSettings={globalSettings}
        onClose={() => setSettingsOpen(false)}
        onRunGitAction={(action) => void actions.run(action)}
        onOpenDialog={setDialog}
        onUpdateRepoSettings={(patch) => void actions.updateRepoSettings(patch)}
        onUpdateGlobalSettings={(patch) => void updateGlobalSettings(patch)}
        onExportRepoConfig={() => void actions.exportRepoConfig()}
      />

      {/* After the settings widget, so confirmations opened from it stack on top. */}
      <GitActionDialogModal
        dialog={dialog}
        remotes={remotes}
        currentBranch={currentBranch}
        onClose={() => setDialog(null)}
        onRunAction={(action) => void actions.run(action)}
      />
    </div>
  );
}

export const GitGraphProjectTab = GitTreeProjectTab;
export { GitTreeDetachedPlaceholder };
export const GitGraphDetachedPlaceholder = GitTreeDetachedPlaceholder;
