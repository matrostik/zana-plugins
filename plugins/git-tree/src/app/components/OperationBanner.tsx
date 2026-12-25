import type { OperationState } from '../../server/types.js';
import type { GitAction, GitOperation } from '../../shared/git-action.js';
import type { ActiveGitDialog } from './dialogs/dialog-types.js';

const OPERATION_NAMES: Record<GitOperation, string> = {
  merge: 'Merge',
  rebase: 'Rebase',
  'cherry-pick': 'Cherry-pick',
  revert: 'Revert'
};

export interface OperationBannerProps {
  state: OperationState | null;
  onRunAction: (action: GitAction) => void;
  onOpenDialog: (dialog: ActiveGitDialog) => void;
  onShowFiles: () => void;
  onAskAgent: () => void;
}

/** Shows a stopped operation or unresolved conflicts until they are dealt with. */
export function OperationBanner(props: OperationBannerProps) {
  const { state, onShowFiles, onAskAgent } = props;
  if (!state) return null;
  const { kind, conflictedFiles } = state;
  const count = conflictedFiles.length;
  return (
    <div className="gg-banner gg-banner-operation" role="status" data-testid="gg-operation-banner">
      <strong>{kind ? `${OPERATION_NAMES[kind]} in progress` : 'Unresolved conflicts'}</strong>
      {count > 0 ? (
        <button
          type="button"
          className="gg-banner-link"
          title="Show the uncommitted changes"
          onClick={onShowFiles}
        >
          {count} conflicted {count === 1 ? 'file' : 'files'}
        </button>
      ) : (
        <span>No unresolved conflicts</span>
      )}
      <span className="gg-banner-spacer" />
      {count > 0 && (
        <button type="button" className="gg-btn" onClick={onAskAgent}>
          ✨ Ask agent to resolve
        </button>
      )}
      {kind && <OperationButtons {...props} operation={kind} hasConflicts={count > 0} />}
    </div>
  );
}

function OperationButtons({
  operation,
  hasConflicts,
  onRunAction,
  onOpenDialog
}: Pick<OperationBannerProps, 'onRunAction' | 'onOpenDialog'> & {
  operation: GitOperation;
  hasConflicts: boolean;
}) {
  const name = OPERATION_NAMES[operation];
  return (
    <>
      <button
        type="button"
        className="gg-btn gg-btn-primary"
        disabled={hasConflicts}
        title={hasConflicts ? 'Mark every conflicted file as resolved first' : undefined}
        onClick={() => onRunAction({ kind: 'operation-continue', operation })}
      >
        Continue
      </button>
      {operation !== 'merge' && (
        <button
          type="button"
          className="gg-btn"
          title="Leave out the commit that stopped"
          onClick={() =>
            onOpenDialog({
              kind: 'confirm-action',
              title: 'Skip This Commit?',
              message: `The ${operation} leaves out the commit it stopped on and discards the changes made while resolving it.`,
              confirmLabel: 'Skip Commit',
              action: { kind: 'operation-skip', operation }
            })
          }
        >
          Skip Commit…
        </button>
      )}
      <button
        type="button"
        className="gg-btn gg-btn-danger"
        onClick={() =>
          onOpenDialog({
            kind: 'confirm-action',
            title: `Abort ${name}?`,
            message: `This returns the branch to its state before the ${operation} and discards the conflict resolutions made so far.`,
            confirmLabel: `Abort ${name}`,
            action: { kind: 'operation-abort', operation }
          })
        }
      >
        Abort…
      </button>
    </>
  );
}
