import { GitDialog } from './GitDialog.js';
import type { GitDialogProps } from './dialog-types.js';

export function ConfirmActionDialog({ dialog, host }: GitDialogProps<'confirm-action'>) {
  return (
    <GitDialog
      kind="confirm-action"
      host={host}
      title={dialog.title}
      submit={{
        label: dialog.confirmLabel,
        action: dialog.action,
        danger: true,
        testId: 'gg-confirm-action'
      }}
    >
      <p>{dialog.message}</p>
    </GitDialog>
  );
}
