import { useCallback, useState } from 'react';
import { useRpc } from '@zana-ai/zcc-plugin-sdk/app';
import type { GitGraphGlobalSettings, RepoSettings } from '../../server/types.js';
import type { GitAction } from '../../shared/git-action.js';
import type { Notifier } from './useNotifier.js';
import type { RepoGraph } from './useRepoGraph.js';

/** Changes to the repository and to settings. Failures are shown through the notifier. */
export function useGitActions(repoGraph: RepoGraph, notifier: Notifier) {
  const rpc = useRpc();
  const { callRepo, origin, reload, applyGlobalSettings } = repoGraph;
  const [initializing, setInitializing] = useState(false);

  const updateGlobalSettings = useCallback(
    async (patch: Partial<GitGraphGlobalSettings>) => {
      await notifier.attempt(async () => {
        await rpc.call('updateGlobalSettings', { patch });
        applyGlobalSettings(patch);
      });
    },
    [rpc, notifier, applyGlobalSettings]
  );

  return {
    initializing,
    updateGlobalSettings,

    /** Runs an action, reloads the graph, and returns whether the action succeeded. */
    run: async (action: GitAction): Promise<boolean> => {
      let succeeded = false;
      notifier.clear();
      await notifier.attempt(async () => {
        try {
          const outcome = await callRepo<{ notice?: string } | undefined>('runGitAction', {
            origin,
            action
          });
          succeeded = true;
          if (outcome?.notice) notifier.info(outcome.notice);
        } finally {
          // A failed action can still change the repository, for example by stopping on a conflict.
          await reload();
        }
      });
      return succeeded;
    },

    /** Creates a repository at the project root. */
    initRepo: async () => {
      if (!repoGraph.projectId || initializing) return;
      setInitializing(true);
      notifier.clear();
      await notifier.attempt(async () => {
        await callRepo('runGitAction', { subRepoRelPath: '', origin, action: 'init' });
        await repoGraph.rediscover();
      });
      setInitializing(false);
    },

    updateRepoSettings: async (patch: Partial<RepoSettings>) => {
      await notifier.attempt(async () => {
        await callRepo('updateRepoSettings', { origin, patch });
        await reload();
      });
    },

    exportRepoConfig: async () => {
      await notifier.attempt(async () => {
        const res = await callRepo<{ filePath: string }>('exportRepoConfig');
        notifier.info(`Exported repository config to ${res.filePath}`);
      });
    },

    openPullRequest: async (sourceBranch: string) => {
      await notifier.attempt(async () => {
        const res = await callRepo<{ url: string | null }>('buildPullRequestUrl', { sourceBranch });
        if (res.url) window.open(res.url, '_blank', 'noopener,noreferrer');
        else notifier.error('Could not derive a Pull Request URL from the configured remote.');
      });
    }
  };
}
