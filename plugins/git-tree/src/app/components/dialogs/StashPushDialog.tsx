import { useState } from 'react';
import { CheckboxField, GitDialog, TextField } from './GitDialog.js';
import type { GitDialogProps } from './dialog-types.js';

export function StashPushDialog({ host }: GitDialogProps<'stash-push'>) {
  const [message, setMessage] = useState('');
  const [includeUntracked, setIncludeUntracked] = useState(true);

  return (
    <GitDialog
      kind="stash-push"
      host={host}
      title="Stash Uncommitted Changes"
      submit={{
        label: 'Stash Changes',
        action: {
          kind: 'stash-push',
          message: message.trim() || undefined,
          includeUntracked
        }
      }}
    >
      <TextField
        label="Stash Message (optional)"
        placeholder="WIP: feature changes"
        value={message}
        onChange={setMessage}
        autoFocus
      />
      <CheckboxField
        label="Include untracked files (-u)"
        checked={includeUntracked}
        onChange={setIncludeUntracked}
      />
    </GitDialog>
  );
}
