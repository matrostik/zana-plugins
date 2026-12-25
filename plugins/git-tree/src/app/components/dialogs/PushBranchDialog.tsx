import { useState } from 'react';
import { CheckboxField, GitDialog, TextField } from './GitDialog.js';
import type { GitDialogProps } from './dialog-types.js';

export function PushBranchDialog({ dialog, host, defaultRemote }: GitDialogProps<'push-branch'>) {
  const [remoteInput, setRemoteInput] = useState('');
  const remote = remoteInput || defaultRemote;
  const [setUpstream, setSetUpstream] = useState(true);
  const [forceWithLease, setForceWithLease] = useState(false);

  return (
    <GitDialog
      kind="push-branch"
      host={host}
      title={`Push Branch ${dialog.branchName}`}
      submit={{
        label: 'Push',
        action: {
          kind: 'push-branch',
          branchName: dialog.branchName,
          remote: remote.trim(),
          setUpstream,
          forceMode: forceWithLease ? 'force-with-lease' : 'none'
        }
      }}
    >
      <TextField
        label="Remote"
        value={remote}
        onChange={setRemoteInput}
      />
      <CheckboxField
        label="Set upstream (-u)"
        checked={setUpstream}
        onChange={setSetUpstream}
      />
      <CheckboxField
        label="Force with lease (--force-with-lease)"
        checked={forceWithLease}
        onChange={setForceWithLease}
      />
    </GitDialog>
  );
}
