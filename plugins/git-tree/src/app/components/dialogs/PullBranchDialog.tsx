import { useState } from 'react';
import { CheckboxField, GitDialog, TextField } from './GitDialog.js';
import type { GitDialogProps } from './dialog-types.js';

export function PullBranchDialog({ dialog, host, defaultRemote, currentBranch }: GitDialogProps<'pull-branch'>) {
  const [remoteInput, setRemoteInput] = useState('');
  const remote = remoteInput || dialog.remote || defaultRemote;
  const [rebase, setRebase] = useState(false);

  return (
    <GitDialog
      kind="pull-branch"
      host={host}
      title={`Pull Branch ${dialog.branchName}`}
      submit={{
        label: 'Pull',
        action: {
          kind: 'pull-branch',
          remote: remote.trim(),
          branchName: dialog.branchName,
          noFastForward: false,
          squash: false,
          rebase
        }
      }}
    >
      <TextField
        label="Remote"
        value={remote}
        onChange={setRemoteInput}
      />
      {dialog.branchName === currentBranch ? (
        <CheckboxField
          label="Rebase instead of merge (--rebase)"
          checked={rebase}
          onChange={setRebase}
        />
      ) : (
        <p className="gg-margin-0 gg-font-12">
          <code>{dialog.branchName}</code> is not checked out, so it will only be fast-forwarded. Your
          current branch is not changed.
        </p>
      )}
    </GitDialog>
  );
}
