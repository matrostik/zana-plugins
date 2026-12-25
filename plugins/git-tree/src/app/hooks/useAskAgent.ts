import { useZccNavigate } from '@zana-ai/zcc-plugin-sdk/app';
import type { Notifier } from './useNotifier.js';
import type { RepoCall } from './useRepoGraph.js';

export interface AskAgentTarget {
  commitHash: string;
  fromHash?: string;
  filePath?: string;
  /** Ask about the unresolved conflicts instead of the change itself. */
  topic?: 'conflicts';
}

function useOptionalNavigate(): ReturnType<typeof useZccNavigate> | null {
  try {
    return useZccNavigate();
  } catch {
    return null; // The host does not offer navigation here.
  }
}

/**
 * Opens an editable agent draft in the side panel. Where the host has no side panel, starts a new
 * thread instead.
 */
export function useAskAgent(projectId: string, callRepo: RepoCall, notifier: Notifier) {
  const navigate = useOptionalNavigate();

  return async (target: AskAgentTarget): Promise<void> => {
    await notifier.attempt(async () => {
      notifier.info('Preparing agent draft…');
      const request = { ...target };
      const { prompt, title } = await callRepo<{ prompt: string; title: string }>(
        'draftAgentAboutCommit',
        request
      );
      const { commitHash, filePath } = target;
      const opened = navigate?.openPanelAgent?.({
        draft: {
          prompt,
          view: filePath ? `${commitHash}:${filePath}` : commitHash,
          ...(projectId ? { projectId } : {})
        },
        title
      });
      if (opened) {
        notifier.info(`Draft opened in side panel: ${title}`);
        return;
      }

      const thread = await callRepo<{ threadId: string; title: string }>(
        'askAgentAboutCommit',
        request
      );
      notifier.info(`Spawned Agent thread: ${thread.title}`);
      navigate?.toThread?.(thread.threadId);
    });
  };
}
