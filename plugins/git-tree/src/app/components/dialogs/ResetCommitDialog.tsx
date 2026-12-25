import { useState } from 'react';
import type { ResetMode } from '../../../shared/git-action.js';
import { GitDialog } from './GitDialog.js';
import type { GitDialogProps } from './dialog-types.js';

export function ResetCommitDialog({ dialog, host }: GitDialogProps<'reset-commit'>) {
  const [mode, setMode] = useState<ResetMode>(dialog.defaultMode);

  return (
    <GitDialog
      kind="reset-commit"
      host={host}
      title={`Reset Current Branch to ${dialog.commit.abbreviatedHash}`}
      submit={{
        label: `Reset (${mode})`,
        action: { kind: 'reset-to-commit', commitHash: dialog.commit.hash, mode }
      }}
    >
      <div className="gg-field">
        <label className="gg-field-label">Reset Mode</label>
        <select
          className="gg-select"
          value={mode}
          onChange={(e) => setMode(e.target.value as ResetMode)}
        >
          <option value="soft">Soft — Keep all changes staged</option>
          <option value="mixed">Mixed — Keep working tree, unstage index</option>
          <option value="hard">Hard — Discard all uncommitted changes</option>
        </select>
      </div>
    </GitDialog>
  );
}
