import { useEffect, useRef, useState } from 'react';
import type { GitCommitDetails } from '../../server/types.js';
import type { GitAction } from '../../shared/git-action.js';
import type { Notifier } from './useNotifier.js';
import type { RepoCall } from './useRepoGraph.js';

export type CommitDraft = ReturnType<typeof useCommitDraft>;

/**
 * The commit being written. It outlives the details pane, so looking at another commit does not
 * lose the message, and is cleared when the repository changes or the commit succeeds.
 */
export function useCommitDraft(
  callRepo: RepoCall,
  runAction: (action: GitAction) => Promise<boolean>,
  notifier: Notifier
) {
  const [message, setMessage] = useState('');
  const [amend, setAmend] = useState(false);
  const [committing, setCommitting] = useState(false);
  /** The message filled in by "amend", to tell it apart from one the user wrote. */
  const filledInRef = useRef('');
  // `callRepo` changes with the repository; results for the previous one must not touch this draft.
  const currentRepoRef = useRef(callRepo);
  currentRepoRef.current = callRepo;
  const isStale = () => currentRepoRef.current !== callRepo;

  const clear = () => {
    setMessage('');
    setAmend(false);
    filledInRef.current = '';
  };
  useEffect(clear, [callRepo]);

  return {
    message,
    setMessage,
    amend,
    committing,

    /** Turning amend on fills in the last message, unless the user has already written one. */
    changeAmend: async (next: boolean) => {
      setAmend(next);
      if (!next) {
        if (message === filledInRef.current) setMessage('');
        return;
      }
      if (message.trim()) return;
      await notifier.attempt(async () => {
        const { details } = await callRepo<{ details: GitCommitDetails }>('getCommitDetails', {
          commitHash: 'HEAD'
        });
        if (isStale()) return;
        const lastMessage = [details.subject, details.body].filter(Boolean).join('\n\n');
        filledInRef.current = lastMessage;
        setMessage((current) => (current.trim() ? current : lastMessage));
      }, isStale);
    },

    /** Commits the staged files, or with `all` every change. The message is kept on failure. */
    submit: async (all: boolean) => {
      setCommitting(true);
      const succeeded = await runAction(
        all ? { kind: 'commit-uncommitted', message } : { kind: 'commit-staged', message, amend }
      );
      setCommitting(false);
      if (succeeded && !isStale()) clear();
    }
  };
}
