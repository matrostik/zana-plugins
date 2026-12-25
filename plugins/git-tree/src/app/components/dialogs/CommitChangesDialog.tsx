import { useState } from 'react';
import { GitDialog, TextField } from './GitDialog.js';
import type { GitDialogProps } from './dialog-types.js';

export function CommitChangesDialog({ host }: GitDialogProps<'commit-uncommitted'>) {
  const [message, setMessage] = useState('');

  return (
    <GitDialog
      kind="commit-uncommitted"
      host={host}
      title="Commit Uncommitted Changes"
      submit={{
        label: 'Commit',
        disabled: !message.trim(),
        action: { kind: 'commit-uncommitted', message: message.trim() }
      }}
    >
      <TextField
        label="Commit Message"
        placeholder="Describe your changes"
        value={message}
        onChange={setMessage}
        autoFocus
      />
    </GitDialog>
  );
}
