import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createFakePluginHost } from '@zana-ai/zcc-plugin-sdk/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import gitTreePlugin from '../../server.js';
import type { GitExecRequest } from '../server/git-exec.js';
import { createNodeFsDeps } from '../server/project-repos.js';
import { createRepoSessionOpener } from '../server/repo-session.js';
import { DEFAULT_GLOBAL_SETTINGS, DEFAULT_REPO_SETTINGS } from '../shared/settings.js';

let root = '';

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'git-tree-session-'));
  await mkdir(join(root, 'packages', 'api'), { recursive: true });
});

afterEach(async () => {
  await rm(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
});

function setup(settings: { repo?: object; global?: object } = {}) {
  const calls: GitExecRequest[] = [];
  const settingsReads: string[] = [];
  const open = createRepoSessionOpener({
    listProjects: (async () => [{ id: 'p1', name: 'Proj', path: root }]) as never,
    git: async (req) => {
      calls.push(req);
      return { code: 0, stdout: '', stderr: '' };
    },
    fs: createNodeFsDeps(),
    storage: {
      getRepoSettings: async (_projectId, relPath = '') => {
        settingsReads.push(relPath);
        return { ...DEFAULT_REPO_SETTINGS, ...settings.repo };
      }
    },
    readGlobalSettings: async () => ({ ...DEFAULT_GLOBAL_SETTINGS, ...settings.global })
  });
  return { open, calls, settingsReads };
}

const logArgs = (calls: GitExecRequest[]) => calls.map((c) => c.args).find((a) => a.includes('log')) ?? [];

describe('openRepoSession', () => {
  it('normalizes the repository path and loads that repository\'s settings', async () => {
    const { open, settingsReads } = setup();
    const session = await open({ projectId: 'p1', subRepoRelPath: '/packages/api/' });
    expect(session.location).toEqual({ projectId: 'p1', subRepoRelPath: 'packages/api' });
    expect(settingsReads).toEqual(['packages/api']);
  });

  it('refuses unknown projects and paths outside the project before running git', async () => {
    const { open, calls } = setup();
    await expect(open({ projectId: 'nope' })).rejects.toThrow(/not registered/);
    await expect(open({ projectId: 'p1', subRepoRelPath: '../other' })).rejects.toThrow(/outside the project/);
    await expect(open({ projectId: 'p1', subRepoRelPath: 'missing' })).rejects.toThrow(/does not exist/);
    expect(calls).toEqual([]);
  });

  it('runs git in the selected repository with the user\'s signing setting', async () => {
    const { open, calls } = setup({ global: { signCommits: true } });
    const session = await open({ projectId: 'p1', subRepoRelPath: 'packages/api' });
    await session.run({ kind: 'merge', target: 'dev' });
    expect(calls[0].args).toEqual(['merge', '-S', 'dev']);
    expect(calls[0].cwd).toBe(session.repoRoot);
    expect(session.repoRoot).toMatch(/api$/);
  });

  it('uses saved settings for the graph unless the caller overrides them', async () => {
    const { open, calls } = setup({ repo: { onlyFollowFirstParent: true } });
    const session = await open({ projectId: 'p1' });
    await session.graph();
    expect(logArgs(calls)).toContain('--first-parent');
    calls.length = 0;
    await session.graph({ onlyFollowFirstParent: false });
    expect(logArgs(calls)).not.toContain('--first-parent');
  });
});

describe('code review RPCs', () => {
  const review = { projectId: 'p1', fromHash: '', toHash: 'abc' };

  async function startPlugin() {
    const { zcc, harness } = createFakePluginHost({
      listProjects: () => [{ id: 'p1', name: 'Proj', path: root }]
    } as never);
    await gitTreePlugin(zcc);
    return harness;
  }

  it('store one review however the repository path is written', async () => {
    const harness = await startPlugin();
    await harness.callRpc('codeReviewStart', { ...review, subRepoRelPath: 'packages/api/' });
    await harness.callRpc('codeReviewToggleFile', {
      ...review,
      subRepoRelPath: 'packages/api',
      filePath: 'a.ts',
      reviewed: true
    });
    const reviews = await harness.callRpc('listCodeReviews', { projectId: 'p1' });
    expect(reviews).toEqual([
      expect.objectContaining({ subRepoRelPath: 'packages/api', reviewedFiles: ['a.ts'] })
    ]);
  });

  it('reject a path outside the project', async () => {
    const harness = await startPlugin();
    await expect(
      harness.callRpc('codeReviewStart', { ...review, subRepoRelPath: '../other' })
    ).rejects.toThrow(/outside the project/);
  });
});
