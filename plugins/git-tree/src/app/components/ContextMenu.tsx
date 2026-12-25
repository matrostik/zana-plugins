import React from 'react';
import type { GitCommitNode, GitRefBadge } from '../../server/types.js';
import { UNCOMMITTED_COMMIT_HASH } from '../../server/types.js';
import type { GitAction } from '../../shared/git-action.js';
import type { ActiveGitDialog } from './dialogs/dialog-types.js';

export type ContextMenuTarget =
  | { kind: 'commit'; commit: GitCommitNode; x: number; y: number }
  | { kind: 'branch'; commit: GitCommitNode; ref: GitRefBadge; x: number; y: number }
  | { kind: 'remote-branch'; commit: GitCommitNode; ref: GitRefBadge; x: number; y: number }
  | { kind: 'tag'; commit: GitCommitNode; ref: GitRefBadge; x: number; y: number }
  | { kind: 'stash'; commit: GitCommitNode; selector: string; x: number; y: number }
  | { kind: 'uncommitted'; commit: GitCommitNode; x: number; y: number };

type TargetOf<K extends ContextMenuTarget['kind']> = Extract<ContextMenuTarget, { kind: K }>;

export interface ContextMenuOverlayProps {
  target: ContextMenuTarget | null;
  currentBranch: string | null;
  hasCommits?: boolean;
  onClose: () => void;
  onRunAction: (action: GitAction) => void;
  onOpenDialog: (dialog: ActiveGitDialog) => void;
  onOpenPullRequest: (branchName: string) => void;
  onViewTagDetails: (tagName: string) => void;
  onCopyText: (text: string, label: string) => void;
  onAskAgent?: (commitHash: string, filePath?: string) => void;
}

interface MenuItem {
  label: string;
  onSelect: () => void;
  danger?: boolean;
  /** Set to disable the item and explain why in its tooltip. */
  disabledReason?: string;
}

type MenuEntry = MenuItem | 'separator' | false;

interface Menu {
  header: string;
  entries: MenuEntry[];
}

type MenuContext = Omit<ContextMenuOverlayProps, 'target' | 'onClose'>;

function branchMenu({ ref }: TargetOf<'branch'>, ctx: MenuContext): Menu {
  const branchName = ref.name;
  const isOtherBranch = branchName !== ctx.currentBranch;
  return {
    header: `Branch: ${branchName}`,
    entries: [
      isOtherBranch && {
        label: 'Checkout Branch',
        onSelect: () => ctx.onRunAction({ kind: 'checkout-branch', branchName })
      },
      {
        label: 'Rename Branch…',
        onSelect: () => ctx.onOpenDialog({ kind: 'rename-branch', branchName })
      },
      isOtherBranch && {
        label: 'Merge into Current Branch…',
        onSelect: () => ctx.onOpenDialog({ kind: 'merge-branch', branchName })
      },
      isOtherBranch && {
        label: `Rebase Current Branch onto ${branchName}…`,
        onSelect: () => ctx.onOpenDialog({ kind: 'rebase-branch', ontoBranch: branchName })
      },
      {
        label: 'Push Branch…',
        onSelect: () => ctx.onOpenDialog({ kind: 'push-branch', branchName })
      },
      {
        label: 'Pull into Branch…',
        onSelect: () => ctx.onOpenDialog({ kind: 'pull-branch', branchName })
      },
      { label: 'Create Pull Request…', onSelect: () => ctx.onOpenPullRequest(branchName) },
      'separator',
      { label: 'Copy Branch Name', onSelect: () => ctx.onCopyText(branchName, 'Branch name') },
      isOtherBranch && {
        label: 'Delete Branch…',
        danger: true,
        onSelect: () => ctx.onOpenDialog({ kind: 'delete-branch', branchName })
      }
    ]
  };
}

function remoteBranchMenu({ ref }: TargetOf<'remote-branch'>, ctx: MenuContext): Menu {
  const remote = ref.remote || 'origin';
  const branchName = ref.name;
  const fullName = `${ref.remote}/${branchName}`;
  return {
    header: `Remote Branch: ${fullName}`,
    entries: [
      {
        label: `Checkout Branch (Track ${fullName})`,
        onSelect: () =>
          ctx.onRunAction({ kind: 'checkout-branch', branchName, createAndTrackFrom: fullName })
      },
      {
        label: `Fetch into Local Branch (${branchName})`,
        onSelect: () =>
          ctx.onRunAction({
            kind: 'fetch-into-local-branch',
            remote,
            remoteBranch: branchName,
            localBranch: branchName,
            force: false
          })
      },
      {
        label: 'Merge into Current Branch…',
        onSelect: () => ctx.onOpenDialog({ kind: 'merge-branch', branchName: fullName })
      },
      'separator',
      {
        label: 'Copy Remote Branch Name',
        onSelect: () => ctx.onCopyText(fullName, 'Remote branch name')
      },
      {
        label: 'Delete Remote Branch…',
        danger: true,
        onSelect: () =>
          ctx.onOpenDialog({
            kind: 'confirm-action',
            title: `Delete Remote Branch ${remote}/${branchName}?`,
            message: `This deletes the branch on ${remote} for everyone who uses that remote.`,
            confirmLabel: 'Delete Remote Branch',
            action: { kind: 'delete-remote-branch', remote, branchName }
          })
      }
    ]
  };
}

function tagMenu({ ref }: TargetOf<'tag'>, ctx: MenuContext): Menu {
  const tagName = ref.name;
  return {
    header: `Tag: ${tagName}`,
    entries: [
      { label: 'View Tag Details', onSelect: () => ctx.onViewTagDetails(tagName) },
      {
        label: 'Push Tag to origin',
        onSelect: () => ctx.onRunAction({ kind: 'push-tag', tagName, remote: 'origin' })
      },
      { label: 'Copy Tag Name', onSelect: () => ctx.onCopyText(tagName, 'Tag name') },
      'separator',
      {
        label: 'Delete Tag…',
        danger: true,
        onSelect: () =>
          ctx.onOpenDialog({
            kind: 'confirm-action',
            title: `Delete Tag ${tagName}?`,
            message: 'This deletes the local tag. Copies on remotes are kept.',
            confirmLabel: 'Delete Tag',
            action: { kind: 'delete-tag', tagName, deleteFromRemote: null }
          })
      }
    ]
  };
}

function stashMenu({ selector, commit }: TargetOf<'stash'>, ctx: MenuContext): Menu {
  return {
    header: `Stash: ${selector}`,
    entries: [
      {
        label: 'Apply Stash',
        onSelect: () => ctx.onRunAction({ kind: 'stash-apply', selector, reinstateIndex: false })
      },
      {
        label: 'Pop Stash',
        onSelect: () => ctx.onRunAction({ kind: 'stash-pop', selector, reinstateIndex: false })
      },
      {
        label: 'Create Branch from Stash…',
        onSelect: () => ctx.onOpenDialog({ kind: 'stash-branch', selector })
      },
      'separator',
      {
        label: 'Drop Stash…',
        danger: true,
        onSelect: () =>
          ctx.onOpenDialog({
            kind: 'confirm-action',
            title: `Drop ${selector}?`,
            message: `This permanently deletes the stashed changes: ${commit.subject}`,
            confirmLabel: 'Drop Stash',
            action: { kind: 'stash-drop', selector }
          })
      }
    ]
  };
}

function uncommittedMenu(ctx: MenuContext): Menu {
  return {
    header: 'Uncommitted Changes',
    entries: [
      { label: 'Commit All…', onSelect: () => ctx.onOpenDialog({ kind: 'commit-uncommitted' }) },
      {
        label: 'Stash Uncommitted Changes…',
        disabledReason:
          ctx.hasCommits === false
            ? 'Cannot stash: Git requires an initial commit before stashing'
            : undefined,
        onSelect: () => ctx.onOpenDialog({ kind: 'stash-push' })
      },
      {
        label: 'Discard All Changes…',
        danger: true,
        onSelect: () => ctx.onOpenDialog({ kind: 'discard-all' })
      },
      {
        label: '✨ Ask Agent to Review Working Tree…',
        onSelect: () => ctx.onAskAgent?.(UNCOMMITTED_COMMIT_HASH)
      },
      'separator',
      {
        label: 'Reset Working Tree (Hard)…',
        danger: true,
        onSelect: () =>
          ctx.onOpenDialog({
            kind: 'confirm-action',
            title: 'Reset Working Tree?',
            message:
              'This discards every staged and unstaged change to tracked files. Untracked files are kept. This cannot be undone.',
            confirmLabel: 'Reset (Hard)',
            action: { kind: 'reset-uncommitted', mode: 'hard' }
          })
      },
      {
        label: 'Clean Untracked Files…',
        danger: true,
        onSelect: () => ctx.onOpenDialog({ kind: 'clean-untracked' })
      }
    ]
  };
}

function commitMenu({ commit }: TargetOf<'commit'>, ctx: MenuContext): Menu {
  return {
    header: `Commit: ${commit.abbreviatedHash}`,
    entries: [
      {
        label: 'Create Branch…',
        onSelect: () => ctx.onOpenDialog({ kind: 'create-branch', commit })
      },
      { label: 'Add Tag…', onSelect: () => ctx.onOpenDialog({ kind: 'add-tag', commit }) },
      {
        label: 'Checkout Commit (Detached HEAD)',
        onSelect: () => ctx.onRunAction({ kind: 'checkout-commit', commitHash: commit.hash })
      },
      'separator',
      {
        label: 'Cherry-Pick Commit…',
        onSelect: () => ctx.onOpenDialog({ kind: 'cherry-pick', commit })
      },
      {
        label: 'Revert Commit…',
        onSelect: () => ctx.onOpenDialog({ kind: 'revert-commit', commit })
      },
      {
        label: 'Reset Current Branch to Here…',
        onSelect: () => ctx.onOpenDialog({ kind: 'reset-commit', commit, defaultMode: 'mixed' })
      },
      {
        label: 'Drop Commit…',
        danger: true,
        disabledReason:
          commit.parents.length === 0 ? 'Cannot drop the initial (root) commit' : undefined,
        onSelect: () => ctx.onOpenDialog({ kind: 'drop-commit', commit })
      },
      'separator',
      {
        label: '✨ Ask Agent about Commit…',
        onSelect: () => ctx.onAskAgent?.(commit.hash)
      },
      { label: 'Copy Commit Hash', onSelect: () => ctx.onCopyText(commit.hash, 'Commit hash') },
      {
        label: 'Copy Commit Subject',
        onSelect: () => ctx.onCopyText(commit.subject, 'Commit subject')
      }
    ]
  };
}

function buildMenu(target: ContextMenuTarget, ctx: MenuContext): Menu {
  switch (target.kind) {
    case 'branch':
      return branchMenu(target, ctx);
    case 'remote-branch':
      return remoteBranchMenu(target, ctx);
    case 'tag':
      return tagMenu(target, ctx);
    case 'stash':
      return stashMenu(target, ctx);
    case 'uncommitted':
      return uncommittedMenu(ctx);
    case 'commit':
      return commitMenu(target, ctx);
  }
}

/** The right-click menu for a commit, ref badge, stash, or the uncommitted changes row. */
export function ContextMenuOverlay({ target, onClose, ...ctx }: ContextMenuOverlayProps) {
  if (!target) return null;

  const { header, entries } = buildMenu(target, ctx);
  const style: React.CSSProperties = {
    left: `${Math.min(target.x, window.innerWidth - 220)}px`,
    top: `${Math.min(target.y, window.innerHeight - 320)}px`
  };

  return (
    <div
      className="gg-context-overlay-fixed"
      onClick={onClose}
      onContextMenu={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <div
        className="gg-context-menu"
        style={style}
        onClick={(e) => e.stopPropagation()}
        data-testid="gg-context-menu"
      >
        <div className="gg-context-menu-header">{header}</div>
        {entries.map((entry, index) => {
          if (!entry) return null;
          if (entry === 'separator') return <div key={index} className="gg-context-menu-sep" />;
          return (
            <button
              key={entry.label}
              type="button"
              className={`gg-context-menu-item${entry.danger ? ' danger' : ''}`}
              disabled={Boolean(entry.disabledReason)}
              title={entry.disabledReason}
              onClick={() => {
                onClose();
                entry.onSelect();
              }}
            >
              {entry.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
