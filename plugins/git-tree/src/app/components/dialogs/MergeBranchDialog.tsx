import { useState } from 'react';
import { CheckboxField, GitDialog } from './GitDialog.js';
import type { GitDialogProps } from './dialog-types.js';

export function MergeBranchDialog({ dialog, host }: GitDialogProps<'merge-branch'>) {
  const [noFastForward, setNoFastForward] = useState(false);
  const [squash, setSquash] = useState(false);

  return (
    <GitDialog
      kind="merge-branch"
      host={host}
      title={`Merge ${dialog.branchName} into Current Branch`}
      submit={{
        label: 'Merge',
        action: {
          kind: 'merge',
          target: dialog.branchName,
          noFastForward,
          squash,
          noCommit: false
        }
      }}
    >
      <CheckboxField
        label="Create a new commit even if fast-forward is possible (--no-ff)"
        checked={noFastForward}
        onChange={setNoFastForward}
      />
      <CheckboxField
        label="Squash commits (--squash)"
        checked={squash}
        onChange={setSquash}
      />
    </GitDialog>
  );
}
