import { GitDialog } from './GitDialog.js';
import type { GitDialogProps } from './dialog-types.js';

export function TagDetailsDialog({ dialog, host }: GitDialogProps<'tag-details'>) {
  const { details } = dialog;
  return (
    <GitDialog
      kind="tag-details"
      host={host}
      title={`Tag Details: ${dialog.tagName}`}
    >
      {!details ? (
        <div>Loading tag details…</div>
      ) : (
        <div className="gg-details-meta-grid">
          <span className="gg-details-meta-label">Name:</span>
          <span>{details.name}</span>
          <span className="gg-details-meta-label">Type:</span>
          <span>{details.isAnnotated ? 'Annotated' : 'Lightweight'}</span>
          <span className="gg-details-meta-label">Target:</span>
          <code>{details.hash}</code>
          {details.taggerName && (
            <>
              <span className="gg-details-meta-label">Tagger:</span>
              <span>
                {details.taggerName} &lt;{details.taggerEmail}&gt;
              </span>
            </>
          )}
          {details.message && (
            <>
              <span className="gg-details-meta-label">Message:</span>
              <span>{details.message}</span>
            </>
          )}
        </div>
      )}
    </GitDialog>
  );
}
