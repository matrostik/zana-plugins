import type { ZccPluginApi } from '@zana-ai/zcc-plugin-sdk/server';
import { registerGitTreeCliAndTools } from './src/server/cli-and-tools.js';
import { createTempFileGitRunner, type GitRunner } from './src/server/git-exec.js';
import { createGlobalSettingsStore } from './src/server/global-settings.js';
import {
  createNodeFsDeps,
  resolveConfinedRepoPath,
  type ProjectFsDeps
} from './src/server/project-repos.js';
import { createRepoSessionOpener } from './src/server/repo-session.js';
import { registerRpcMethods } from './src/server/rpc-methods.js';
import { GitGraphStorage } from './src/server/storage.js';

export { GIT_GRAPH_CHANGED_CHANNEL, GIT_TREE_CHANGED_CHANNEL } from './src/server/rpc-methods.js';

export interface GitTreePluginDeps {
  git?: GitRunner;
  fs?: ProjectFsDeps;
  now?: () => number;
}

export default async function createGitTreePlugin(
  zcc: ZccPluginApi,
  deps: GitTreePluginDeps = {}
): Promise<void> {
  const git = deps.git ?? createTempFileGitRunner();
  const fs = deps.fs ?? createNodeFsDeps();
  const storage = new GitGraphStorage(zcc.storage.kv, deps.now);
  const globalSettings = createGlobalSettingsStore(zcc);
  const listProjects = () => zcc.sdk.projects.list();
  const openRepoSession = createRepoSessionOpener({
    listProjects,
    git,
    fs,
    storage,
    readGlobalSettings: globalSettings.read
  });

  zcc.ui.registerProjectTabAvailability({
    tabId: 'git-tree',
    async evaluate({ projectId }) {
      try {
        await resolveConfinedRepoPath({ projectId, listProjects, fs });
        return { available: true };
      } catch (err) {
        return {
          available: false,
          reason: err instanceof Error ? err.message : 'Project folder is unavailable'
        };
      }
    }
  });

  registerRpcMethods({ zcc, openRepoSession, storage, globalSettings });
  registerGitTreeCliAndTools({ zcc, fs, openRepoSession });

  zcc.log.info('git-tree plugin initialized');
}
