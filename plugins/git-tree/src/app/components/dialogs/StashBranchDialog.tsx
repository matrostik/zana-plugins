import { useState } from 'react';
import { GitDialog, TextField } from './GitDialog.js';
import type { GitDialogProps } from './dialog-types.js';

export function StashBranchDialog({ dialog, host }: GitDialogProps<'stash-branch'>) {
  const [name, setName] = useState('');

  return (
    <GitDialog
      kind="stash-branch"
      host={host}
      title={`Create Branch from ${dialog.selector}`}
      submit={{
        label: 'Create Branch',
        disabled: !name.trim(),
        action: { kind: 'stash-branch', selector: dialog.selector, branchName: name.trim() }
      }}
    >
      <TextField
        label="Branch Name"
        placeholder="stash-recovery"
        value={name}
        onChange={setName}
        autoFocus
      />
    </GitDialog>
  );
}
