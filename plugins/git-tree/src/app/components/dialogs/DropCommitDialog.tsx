import { GitDialog } from './GitDialog.js';
import type { GitDialogProps } from './dialog-types.js';

export function DropCommitDialog({ dialog, host, currentBranch }: GitDialogProps<'drop-commit'>) {
  return (
    <GitDialog
      kind="drop-commit"
      host={host}
      title={`Drop Commit ${dialog.commit.abbreviatedHash}?`}
      submit={{
        label: 'Drop Commit',
        action: {
          kind: 'drop-commit',
          commitHash: dialog.commit.hash,
          branch: currentBranch ?? undefined
        }
      }}
    >
      <p className="gg-margin-0 gg-font-12">
        This will rebase <code>HEAD</code> onto the parent of{' '}
        <code>{dialog.commit.abbreviatedHash}</code>, removing this commit from the current branch
        history.
      </p>
    </GitDialog>
  );
}
