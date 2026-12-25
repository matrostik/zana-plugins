import type { GitAction, ResetMode } from '../../../shared/git-action.js';
import type { GitCommitNode, GitTagDetails } from '../../../server/types.js';

/** The dialog to show, with what it needs to know about the thing it acts on. */
export type ActiveGitDialog =
  | { kind: 'create-branch'; commit: GitCommitNode }
  | { kind: 'rename-branch'; branchName: string }
  | { kind: 'delete-branch'; branchName: string }
  | { kind: 'merge-branch'; branchName: string }
  | { kind: 'rebase-branch'; ontoBranch: string }
  | { kind: 'push-branch'; branchName: string }
  | { kind: 'pull-branch'; branchName: string; remote?: string }
  | { kind: 'cherry-pick'; commit: GitCommitNode }
  | { kind: 'revert-commit'; commit: GitCommitNode }
  | { kind: 'reset-commit'; commit: GitCommitNode; defaultMode: ResetMode }
  | { kind: 'drop-commit'; commit: GitCommitNode }
  | { kind: 'add-tag'; commit: GitCommitNode }
  | { kind: 'tag-details'; tagName: string; details: GitTagDetails | null }
  | { kind: 'stash-push' }
  | { kind: 'commit-uncommitted' }
  | { kind: 'stash-branch'; selector: string }
  | { kind: 'clean-untracked' }
  | { kind: 'discard-all' }
  | {
      /** Generic guard for destructive actions that need no other input. */
      kind: 'confirm-action';
      title: string;
      message: string;
      confirmLabel: string;
      action: GitAction;
    };

export type GitDialogKind = ActiveGitDialog['kind'];

/** What every dialog passes on to its `GitDialog` shell. */
export interface DialogHost {
  onClose: () => void;
  onRunAction: (action: GitAction) => void;
}

export interface GitDialogProps<K extends GitDialogKind> {
  dialog: Extract<ActiveGitDialog, { kind: K }>;
  host: DialogHost;
  defaultRemote: string;
  currentBranch: string | null;
}
