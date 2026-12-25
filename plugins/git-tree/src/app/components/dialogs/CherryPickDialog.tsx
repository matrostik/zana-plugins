import { useState } from 'react';
import { mainlineParent } from './mainline-parent.js';
import { CheckboxField, GitDialog } from './GitDialog.js';
import type { GitDialogProps } from './dialog-types.js';

export function CherryPickDialog({ dialog, host }: GitDialogProps<'cherry-pick'>) {
  const [recordOrigin, setRecordOrigin] = useState(true);
  const [noCommit, setNoCommit] = useState(false);

  return (
    <GitDialog
      kind="cherry-pick"
      host={host}
      title={`Cherry-Pick Commit ${dialog.commit.abbreviatedHash}`}
      submit={{
        label: 'Cherry-Pick',
        action: {
          kind: 'cherry-pick',
          commitHash: dialog.commit.hash,
          parentIndex: mainlineParent(dialog.commit),
          recordOrigin,
          noCommit
        }
      }}
    >
      <CheckboxField
        label="Record origin commit hash in message (-x)"
        checked={recordOrigin}
        onChange={setRecordOrigin}
      />
      <CheckboxField
        label="Stage changes without committing (--no-commit)"
        checked={noCommit}
        onChange={setNoCommit}
      />
    </GitDialog>
  );
}
