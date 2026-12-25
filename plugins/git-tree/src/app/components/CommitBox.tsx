import type { KeyboardEvent } from 'react';
import type { BranchUpstream, GitFileChange, OperationState } from '../../server/types.js';
import type { CommitDraft } from '../hooks/useCommitDraft.js';

export interface CommitBoxProps {
  files: GitFileChange[];
  /** A stopped operation or unresolved conflicts, which have to be finished first. */
  operation: OperationState | null;
  /** False before the first commit, when there is nothing to amend. */
  canAmend: boolean;
  /** Of the current branch, to tell whether the last commit was pushed. */
  upstream: BranchUpstream | null;
  draft: CommitDraft;
}

function amendHint(upstream: BranchUpstream | null): string {
  if (!upstream || upstream.gone) {
    return 'Replaces the last commit. Avoid this if you have already pushed it.';
  }
  if (upstream.ahead > 0) return `Replaces the last commit, which is not in ${upstream.name} yet.`;
  return `The last commit is already in ${upstream.name}. After amending it you will have to force-push.`;
}

/** Writes the next commit: the staged files, or every change when nothing is staged. */
export function CommitBox({ files, operation, canAmend, upstream, draft }: CommitBoxProps) {
  if (operation) {
    return (
      <div className="gg-commit-box" data-testid="gg-commit-box">
        <span className="gg-commit-hint">
          {operation.kind
            ? `A ${operation.kind} is in progress. Use Continue above to finish it.`
            : 'Resolve the conflicted files before committing.'}
        </span>
      </div>
    );
  }

  const stagedCount = files.filter((file) => file.staged).length;
  const commitsAll = stagedCount === 0 && !draft.amend;
  const canSubmit = Boolean(draft.message.trim()) && !draft.committing;
  const submit = () => {
    if (canSubmit) void draft.submit(commitsAll);
  };
  const handleKeyDown = (e: KeyboardEvent) => {
    // Keep typing apart from the tab's shortcuts, such as the arrow keys that change the commit.
    e.stopPropagation();
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      submit();
    }
  };

  const allCount = new Set(files.map((file) => file.newPath)).size;
  const label = draft.amend
    ? 'Amend commit'
    : commitsAll
      ? `Commit all (${allCount})`
      : `Commit ${stagedCount} staged`;
  return (
    <div className="gg-commit-box" data-testid="gg-commit-box">
      <textarea
        className="gg-commit-message"
        aria-label="Commit message"
        placeholder="Commit message (Ctrl+Enter to commit)"
        rows={3}
        value={draft.message}
        disabled={draft.committing}
        onChange={(e) => draft.setMessage(e.target.value)}
        onKeyDown={handleKeyDown}
      />
      <div className="gg-commit-actions">
        {canAmend && (
          <label>
            <input
              type="checkbox"
              checked={draft.amend}
              disabled={draft.committing}
              onChange={(e) => void draft.changeAmend(e.target.checked)}
            />{' '}
            Amend last commit
          </label>
        )}
        <span className="gg-banner-spacer" />
        <button
          type="button"
          className="gg-btn gg-btn-primary"
          disabled={!canSubmit}
          title={commitsAll ? 'Stages every change, including untracked files, and commits it' : undefined}
          onClick={submit}
          data-testid="gg-commit-btn"
        >
          {draft.committing ? 'Committing…' : label}
        </button>
      </div>
      {draft.amend && (
        <span className="gg-commit-hint">{amendHint(upstream)}</span>
      )}
    </div>
  );
}
