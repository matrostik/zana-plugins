import { useState } from 'react';
import { CheckboxField, GitDialog } from './GitDialog.js';
import type { GitDialogProps } from './dialog-types.js';

export function DeleteBranchDialog({ dialog, host }: GitDialogProps<'delete-branch'>) {
  const [force, setForce] = useState(false);

  return (
    <GitDialog
      kind="delete-branch"
      host={host}
      title={`Delete Branch ${dialog.branchName}`}
      submit={{
        label: 'Delete Branch',
        action: { kind: 'delete-branch', branchName: dialog.branchName, force }
      }}
    >
      <CheckboxField
        label="Force delete (-D) even if unmerged"
        checked={force}
        onChange={setForce}
      />
    </GitDialog>
  );
}
