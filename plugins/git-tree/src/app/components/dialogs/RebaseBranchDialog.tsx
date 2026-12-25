import { useState } from 'react';
import { CheckboxField, GitDialog } from './GitDialog.js';
import type { GitDialogProps } from './dialog-types.js';

export function RebaseBranchDialog({ dialog, host }: GitDialogProps<'rebase-branch'>) {
  const [autostash, setAutostash] = useState(true);

  return (
    <GitDialog
      kind="rebase-branch"
      host={host}
      title={`Rebase Current Branch onto ${dialog.ontoBranch}`}
      submit={{
        label: 'Rebase',
        action: { kind: 'rebase', onto: dialog.ontoBranch, autostash }
      }}
    >
      <CheckboxField
        label="Auto-stash uncommitted changes before rebase (--autostash)"
        checked={autostash}
        onChange={setAutostash}
      />
    </GitDialog>
  );
}
