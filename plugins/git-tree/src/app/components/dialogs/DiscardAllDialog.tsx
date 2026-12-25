import { GitDialog } from './GitDialog.js';
import type { GitDialogProps } from './dialog-types.js';

export function DiscardAllDialog({ host }: GitDialogProps<'discard-all'>) {
  return (
    <GitDialog
      kind="discard-all"
      host={host}
      title="Discard All Changes"
      submit={{
        label: 'Discard All',
        action: { kind: 'discard-all' },
        danger: true
      }}
    >
      <p>
        This resets all tracked files to HEAD and deletes all untracked files and directories. This
        cannot be undone.
      </p>
    </GitDialog>
  );
}
