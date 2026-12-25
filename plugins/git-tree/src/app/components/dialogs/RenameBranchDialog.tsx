import { useState } from 'react';
import { GitDialog, TextField } from './GitDialog.js';
import type { GitDialogProps } from './dialog-types.js';

export function RenameBranchDialog({ dialog, host }: GitDialogProps<'rename-branch'>) {
  const [newName, setNewName] = useState('');

  return (
    <GitDialog
      kind="rename-branch"
      host={host}
      title={`Rename Branch ${dialog.branchName}`}
      submit={{
        label: 'Rename',
        disabled: !newName.trim(),
        action: { kind: 'rename-branch', oldName: dialog.branchName, newName: newName.trim() }
      }}
    >
      <TextField
        label="New Branch Name"
        placeholder={dialog.branchName}
        value={newName}
        onChange={setNewName}
        autoFocus
      />
    </GitDialog>
  );
}
