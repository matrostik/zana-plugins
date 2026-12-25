import { useState } from 'react';
import { CheckboxField, GitDialog, TextField } from './GitDialog.js';
import type { GitDialogProps } from './dialog-types.js';

export function AddTagDialog({ dialog, host, defaultRemote }: GitDialogProps<'add-tag'>) {
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [annotated, setAnnotated] = useState(true);
  const [push, setPush] = useState(false);

  return (
    <GitDialog
      kind="add-tag"
      host={host}
      title={`Add Tag at ${dialog.commit.abbreviatedHash}`}
      submit={{
        label: 'Create Tag',
        disabled: !name.trim(),
        action: {
          kind: 'create-tag',
          tagName: name.trim(),
          commitHash: dialog.commit.hash,
          annotated,
          message: message.trim() || name.trim(),
          pushToRemote: push ? defaultRemote : null
        }
      }}
    >
      <TextField
        label="Tag Name"
        placeholder="v1.0.0"
        value={name}
        onChange={setName}
        autoFocus
      />
      <CheckboxField
        label="Annotated Tag (-a)"
        checked={annotated}
        onChange={setAnnotated}
      />
      {annotated && (
        <TextField
          label="Tag Message"
          placeholder="Release v1.0.0"
          value={message}
          onChange={setMessage}
        />
      )}
      <CheckboxField
        label={`Push tag to ${defaultRemote} immediately`}
        checked={push}
        onChange={setPush}
      />
    </GitDialog>
  );
}
