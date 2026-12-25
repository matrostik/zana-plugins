import { useState } from 'react';
import { CheckboxField, GitDialog, TextField } from './GitDialog.js';
import type { GitDialogProps } from './dialog-types.js';

export function CreateBranchDialog({ dialog, host }: GitDialogProps<'create-branch'>) {
  const [name, setName] = useState('');
  const [checkout, setCheckout] = useState(true);

  return (
    <GitDialog
      kind="create-branch"
      host={host}
      title={`Create Branch at ${dialog.commit.abbreviatedHash}`}
      submit={{
        label: 'Create Branch',
        disabled: !name.trim(),
        action: {
          kind: 'create-branch',
          branchName: name.trim(),
          startPoint: dialog.commit.hash,
          checkout
        }
      }}
    >
      <TextField
        label="Branch Name"
        placeholder="feature/my-branch"
        value={name}
        onChange={setName}
        autoFocus
      />
      <CheckboxField
        label="Check out branch after creation"
        checked={checkout}
        onChange={setCheckout}
      />
    </GitDialog>
  );
}
