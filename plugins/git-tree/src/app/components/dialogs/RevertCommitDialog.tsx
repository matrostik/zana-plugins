import { useState } from 'react';
import { mainlineParent } from './mainline-parent.js';
import { CheckboxField, GitDialog } from './GitDialog.js';
import type { GitDialogProps } from './dialog-types.js';

export function RevertCommitDialog({ dialog, host }: GitDialogProps<'revert-commit'>) {
  const [noCommit, setNoCommit] = useState(false);

  return (
    <GitDialog
      kind="revert-commit"
      host={host}
      title={`Revert Commit ${dialog.commit.abbreviatedHash}`}
      submit={{
        label: 'Revert',
        action: {
          kind: 'revert-commit',
          commitHash: dialog.commit.hash,
          parentIndex: mainlineParent(dialog.commit),
          noCommit
        }
      }}
    >
      <CheckboxField
        label="Stage revert changes without committing (--no-commit)"
        checked={noCommit}
        onChange={setNoCommit}
      />
    </GitDialog>
  );
}
