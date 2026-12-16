import { describe, expect, it, vi } from 'vitest';
import createCodewinkPlugin from '../../server.ts';
import { remediationGateStaleReason } from '../server/cli-and-tools.ts';
import type { ConfigSnapshot } from '../app/types.ts';
import type { CommandRunner } from '../server/github/auth.ts';
import { DEFAULT_REVIEW_INSTRUCTIONS } from '../server/review/prompts.ts';
import type { FetchLike } from '../server/github/client.ts';
import type { PrDetail, PrListItem } from '../server/views.ts';
import type { GitRunner } from '../server/local/git.ts';
import type { LocalOverview, Overview } from '../app/types.ts';
import { resolve } from 'node:path';
import { createFakeFetch, createFakeHost, respond, type FakeThread } from './fake-host.ts';

const PATCH = '@@ -1,2 +1,3 @@\n const a = 1;\n+const user = find();\n+user.name.trim();';

describe('remediation gate stale reason', () => {
  it('distinguishes a superseded review from a changed pull request head', () => {
    const common = { currentHeadSha: 'sha1', finishedReview: { id: 'finished', headSha: 'sha1' } };

    expect(remediationGateStaleReason({
      ...common,
      currentReview: { id: 'newer', headSha: 'sha1', stale: false }
    })).toBe('Review is stale: a newer review superseded this result');
    expect(remediationGateStaleReason({
      ...common,
      currentHeadSha: 'sha2',
      currentReview: { id: 'finished', headSha: 'sha1', stale: true }
    })).toBe('Review is stale: head commit changed during review');
    expect(remediationGateStaleReason({
      ...common,
      currentReview: { id: 'finished', headSha: 'sha1', stale: false }
    })).toBeNull();
    expect(remediationGateStaleReason({ ...common, currentReview: null }))
      .toBe('Review is stale: no current review is available');
  });
});

const ANALYSIS = (risk: number, description: string) =>
  JSON.stringify({
    summary: `Review by risk ${risk}`,
    riskScore: risk,
    securityIssues: [],
    performanceIssues: [],
    logicIssues: [{ severity: 'high', file: 'src/a.ts', line: 3, description, suggestion: 'Guard against a null user' }],
    styleIssues: [],
    changeTypes: [],
    coverageScore: 2,
    coverageNote: 'No tests',
    requirementsScore: 8,
    requirementsNote: 'Matches the issue',
    simplicityScore: 9,
    simplicityNote: 'Simple',
    stabilityScore: 8,
    stabilityNote: 'Additive'
  });

function githubFixture(state: { headSha: string }) {
  const pull = () => ({
    number: 4,
    title: 'Trim user names',
    body: 'Fixes #12',
    html_url: 'https://github.com/acme/api/pull/4',
    state: 'open',
    draft: false,
    user: { login: 'teammate' },
    head: { sha: state.headSha, ref: 'feat/trim', repo: { full_name: 'acme/api' } },
    base: { ref: 'main', repo: { full_name: 'acme/api' } },
    updated_at: `2026-10-25T10:00:00Z-${state.headSha}`
  });
  const searchItem = () => ({
    number: 4,
    title: 'Trim user names',
    html_url: 'https://github.com/acme/api/pull/4',
    repository_url: 'https://api.github.com/repos/acme/api',
    updated_at: `2026-10-25T10:00:00Z-${state.headSha}`,
    user: { login: 'teammate' }
  });
  return createFakeFetch({
    'GET /user': () => ({ login: 'me', name: 'Mona Lisa', email: null, avatar_url: 'https://avatars.example/me' }),
    'GET /search/issues': (url) => {
      const query = url.searchParams.get('q') ?? '';
      if (query.includes('author:@me')) return { items: [] };
      if (query.includes('review-requested:@me') || query.includes('repo:acme/api')) return { items: [searchItem()] };
      return { items: [] };
    },
    'GET /repos/acme/api/pulls/4': () => pull(),
    'GET /repos/acme/api/pulls/4/files': () => [{ filename: 'src/a.ts', status: 'modified', additions: 2, deletions: 0, patch: PATCH }],
    'GET /repos/acme/api/pulls/4/comments': () => [],
    'GET /repos/acme/api/issues/4/comments': () => [{ id: 1, user: { login: 'ci[bot]' }, body: 'Coverage dropped', created_at: '2026-10-25T09:00:00Z' }],
    'GET /repos/acme/api/issues/12': () => ({ number: 12, title: 'Names must be trimmed', body: 'Trim whitespace', labels: [{ name: 'bug' }] }),
    [`GET /repos/acme/api/commits/sha1/check-runs`]: () => ({ total_count: 1, check_runs: [{ status: 'completed', conclusion: 'success' }] }),
    [`GET /repos/acme/api/commits/sha1/status`]: () => ({ state: 'pending', total_count: 0 }),
    [`GET /repos/acme/api/commits/sha2/check-runs`]: () => ({ total_count: 0, check_runs: [] }),
    [`GET /repos/acme/api/commits/sha2/status`]: () => ({ state: 'pending', total_count: 0 }),
    'POST /repos/acme/api/pulls/4/reviews': () => ({ id: 99, html_url: 'https://github.com/acme/api/pull/4#pullrequestreview-99' }),
    'GET /repos/other/x/pulls/1': () => respond(404, { message: 'Not Found' })
  });
}

const run: CommandRunner = async (command, args) => (command === 'gh' && args.includes('github.com') ? 'gho_test' : null);

function reply(thread: FakeThread, prompt: string): string {
  if (thread.args.model === 'sonnet' && thread.sent.length === 0) return 'Sure! I reviewed it and it looks mostly fine.';
  if (prompt.startsWith('Your previous reply')) return ANALYSIS(4, 'Calling trim on user.name throws when the user is null');
  return ANALYSIS(7, 'user.name.trim() throws when the user is null');
}

async function setup(
  options: {
    consumeApproval?: (input: { token: string; binding: unknown }) => Promise<boolean>;
    reply?: typeof reply;
    settings?: Record<string, string | number | boolean>;
    projects?: Array<{ id: string; name: string; path?: string }>;
    run?: CommandRunner;
    git?: GitRunner;
    onFetch?: (defaultFetch: FetchLike) => FetchLike;
  } = {}
) {
  const state = { headSha: 'sha1' };
  const github = githubFixture(state);
  const fetchImpl = options.onFetch ? options.onFetch(github.fetch as unknown as FetchLike) : (github.fetch as unknown as FetchLike);
  const host = createFakeHost({ reply: options.reply ?? reply, consumeApproval: options.consumeApproval, settings: options.settings, projects: options.projects });
  await createCodewinkPlugin(host.zcc, { run: options.run ?? run, git: options.git, fetch: fetchImpl, pollMs: 10 });
  return { host, github, state };
}

async function waitFor<T>(fn: () => Promise<T>, done: (value: T) => boolean, timeoutMs = 3_000): Promise<T> {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    const value = await fn();
    if (done(value)) return value;
    if (Date.now() > deadline) throw new Error(`timed out; last value: ${JSON.stringify(value).slice(0, 400)}`);
    await new Promise((resolve) => setTimeout(resolve, 15));
  }
}

const PR_ID = 'github.com/acme/api#4';
const MODELS = [
  { providerId: 'claude-code', model: 'opus' },
  { providerId: 'claude-code', model: 'sonnet', reasoningLevel: 'high' }
];

async function reviewToCompletion(host: Awaited<ReturnType<typeof setup>>['host']) {
  await host.callRpc('setModels', { models: MODELS });
  await host.callRpc('refresh');
  await host.callRpc('startReview', { prId: PR_ID });
  return waitFor(() => host.callRpc('detail', { prId: PR_ID }) as Promise<PrDetail>, (detail) => detail.review?.status === 'completed');
}

describe('codewink server', () => {
  it('only offers project remotes on configured GitHub hosts', async () => {
    const { host } = await setup({
      projects: [{ id: 'app', name: 'App', path: '/work/app' }],
      run: async (command, args) => command === 'git'
        ? 'origin\thttps://gitlab.com/acme/api.git (fetch)\nenterprise\tgit@unconfigured.example:acme/api.git (fetch)'
        : run(command, args)
    });
    expect(await host.callRpc('overview', { projectId: 'app' })).toMatchObject({ projectRepos: [], prs: [], hasWatchedRepos: false });
    await host.callRpc('setSettings', { githubHosts: ['github.com', 'unconfigured.example'] });
    const overview = await host.callRpc('overview', { projectId: 'app' }) as Overview;
    expect(overview.projectRepos?.map((repo) => repo.host)).toEqual(['unconfigured.example']);
  });

  it('includes configured models and activeFixes in overview and supports refreshing cached provider models', async () => {
    const { host } = await setup();
    const modelsSpy = vi.spyOn(host.zcc.sdk.providers, 'models');
    await host.callRpc('setModels', { models: [MODELS[0]] });

    const overview = (await host.callRpc('overview')) as Overview;
    expect(overview.models).toEqual([MODELS[0]]);
    expect(overview.activeFixes).toBe(0);

    modelsSpy.mockClear();
    await host.callRpc('availableModels');
    expect(modelsSpy).toHaveBeenCalledTimes(0);
    await host.callRpc('availableModels', { refresh: true });
    expect(modelsSpy).toHaveBeenCalledTimes(1);
  });

  it('returns saved review models without the full config and rejects stopping unknown model runs', async () => {
    const { host } = await setup();
    await host.callRpc('setModels', { models: [MODELS[0]] });
    expect(await host.callRpc('reviewModels')).toEqual([MODELS[0]]);
    expect(await host.callRpc('stopReviewModel', { runId: 'missing' })).toEqual({ stopped: false });
  });

  it('exposes localBranches, localCommits, and stopLocalFix RPCs', async () => {
    const sha = 'a'.repeat(40);
    const git = vi.fn<GitRunner>(async (cwd, args) => {
      if (args[0] === 'worktree') return { code: 0, stdout: `worktree ${cwd}\0HEAD ${sha}\0branch refs/heads/main\0\0` };
      if (args[0] === 'status') return { code: 0, stdout: ' M a.ts\0' };
      if (args[0] === 'rev-parse' && args.includes('--abbrev-ref')) return { code: 0, stdout: 'main\n' };
      if (args[0] === 'for-each-ref') return { code: 0, stdout: 'refs/heads/main\t\nrefs/remotes/origin/main\t\n' };
      if (args[0] === 'rev-parse') return { code: 0, stdout: `${sha}\n` };
      if (args[0] === 'log') return { code: 0, stdout: `${sha}\x1faaaaaaa\x1fInitial commit\x1fAlice\x1f2026-10-01T12:00:00Z\x1e` };
      return { code: 0, stdout: '' };
    });
    const { host } = await setup({ projects: [{ id: 'app', name: 'App', path: resolve('/work/app') }], git });
    const overview = (await host.callRpc('localTargets', { projectId: 'app' })) as LocalOverview;
    const targetId = overview.locations[0].targetId;

    const branches = await host.callRpc('localBranches', { targetId });
    expect(branches).toMatchObject({ currentBranch: 'main', defaultBase: 'origin/main', branches: [{ ref: 'main', kind: 'local', isCurrent: true }, { ref: 'origin/main', kind: 'remote', isCurrent: false }] });

    const commits = await host.callRpc('localCommits', { targetId, limit: 10, skip: 0 });
    expect(commits).toEqual({ commits: [{ sha, shortSha: 'aaaaaaa', subject: 'Initial commit', author: 'Alice', authoredAt: '2026-10-01T12:00:00Z' }], hasMore: false });

    await host.callRpc('localCommits', { targetId, limit: Number.NaN, skip: 1.5 });
    expect(git.mock.calls.filter(([, args]) => args[0] === 'log').at(-1)?.[1]).toEqual(
      expect.arrayContaining(['--skip=0', '--max-count=11'])
    );

    const db = host.zcc.storage.database();
    db.prepare("INSERT INTO reviews (id, pr_id, target_kind, head_sha, trigger, status, created_at) VALUES ('rev-fix', ?, 'local', ?, 'manual', 'completed', 1)").run(targetId, sha);
    db.prepare("INSERT INTO local_fix_runs (id, review_id, target_id, thread_id, provider_id, model, permission_mode, finding_ids_json, status, started_at) VALUES ('fix-1', 'rev-fix', ?, 'th-fix', 'claude-code', 'opus', 'full', '[]', 'running', 1)").run(targetId);

    expect(((await host.callRpc('overview')) as Overview).activeFixes).toBe(1);
    expect(((await host.callRpc('overview', { projectId: 'app' })) as Overview).activeFixes).toBe(1);
    expect(((await host.callRpc('overview', { projectId: 'other' })) as Overview).activeFixes).toBe(0);
    const stopped = (await host.callRpc('stopLocalFix', { fixRunId: 'fix-1' })) as { ok: true };
    expect(stopped).toEqual({ ok: true });
    expect(((await host.callRpc('overview')) as Overview).activeFixes).toBe(0);
  });

  it('scans only the requested project before discovering worktrees and counting changes', async () => {
    const git = vi.fn<GitRunner>(async (cwd, args) => ({ code: 0, stdout: args[0] === 'worktree'
      ? `worktree ${cwd}\0HEAD ${'a'.repeat(40)}\0branch refs/heads/main\0\0`
      : ' M a.ts\0' }));
    const { host } = await setup({ projects: [
      { id: 'app', name: 'App', path: resolve('/work/app') },
      { id: 'other', name: 'Other', path: resolve('/work/other') }
    ], git });
    // Plugin startup also sweeps retained worktrees; measure the RPC scan separately.
    await vi.waitFor(() => expect(git.mock.calls.filter(([, args]) => args[0] === 'worktree')).toHaveLength(2));
    git.mockClear();
    const overview = await host.callRpc('localTargets', { projectId: 'app' }) as LocalOverview;
    expect(overview.locations).toMatchObject([{ projectId: 'app', changedFiles: 1 }]);
    expect(git.mock.calls.map(([cwd]) => cwd)).toEqual([resolve('/work/app'), resolve('/work/app')]);
    git.mockClear();
    expect(await host.callRpc('localTargets', { projectId: 'missing' })).toMatchObject({ locations: [] });
    expect(git).not.toHaveBeenCalled();
    expect((await host.callRpc('localTargets') as LocalOverview).locations).toHaveLength(2);
  });

  it('refuses code context from a different PR head than the reviewed commit', async () => {
    const { host, state } = await setup();
    await reviewToCompletion(host);
    state.headSha = 'sha2';
    await expect(host.callRpc('diff', { prId: PR_ID, headSha: 'sha1' })).rejects.toThrow();
  });
  it('persists finding edits and posts the edited text, then rejects further edits', async () => {
    const { host, github } = await setup();
    const data = await reviewToCompletion(host);
    const input = { reviewId: data.review!.id, findingId: data.findings[0].id, description: 'Revised issue', suggestion: '  if (user) {\n    trim();\n  }' };
    await host.callRpc('editFinding', input);
    const edited = await host.callRpc('detail', { prId: PR_ID }) as PrDetail;
    expect(edited.findings[0]).toMatchObject({ description: input.description, suggestion: input.suggestion });
    await expect(host.callRpc('editFinding', { ...input, description: '  ' })).rejects.toThrow('Issue text is required');
    await expect(host.callRpc('editFinding', { ...input, reviewId: 'wrong' })).rejects.toThrow();
    await host.callRpc('post', { reviewId: input.reviewId, findingIds: [input.findingId], event: 'COMMENT' });
    expect(JSON.stringify(github.calls.find((call) => call.method === 'POST')?.body)).toContain('Revised issue');
    await expect(host.callRpc('editFinding', input)).rejects.toThrow('Posted findings cannot be edited');
  });

  it('bulk dismisses and restores only supplied findings, rejecting IDs from another review atomically', async () => {
    const { host } = await setup();
    const data = await reviewToCompletion(host);
    const input = { reviewId: data.review!.id, findingIds: [data.findings[0].id], dismissed: true };
    await expect(host.callRpc('setFindingsDismissed', { ...input, findingIds: [...input.findingIds, 'missing'] })).rejects.toThrow();
    expect(((await host.callRpc('detail', { prId: PR_ID })) as PrDetail).findings[0].dismissed).toBe(false);
    await host.callRpc('setFindingsDismissed', input);
    expect(((await host.callRpc('detail', { prId: PR_ID })) as PrDetail).findings[0].dismissed).toBe(true);
    await host.callRpc('setFindingsDismissed', { ...input, dismissed: false });
    expect(((await host.callRpc('detail', { prId: PR_ID })) as PrDetail).findings[0].dismissed).toBe(false);
  });

  it('syncs the inbox from GitHub search', async () => {
    const { host } = await setup();
    await host.callRpc('addRepo', { repo: 'acme/api' });
    await host.callRpc('refresh');
    const overview = (await host.callRpc('overview')) as { prs: PrListItem[]; hosts: Array<{ host: string; login: string; authSource: string }>; hasWatchedRepos: boolean };
    expect(overview.hasWatchedRepos).toBe(true);
    expect(overview.prs).toHaveLength(1);
    expect(overview.prs[0]).toMatchObject({ id: PR_ID, buckets: expect.arrayContaining(['needs-review', 'watched']), ciState: 'success', headSha: 'sha1', author: 'teammate' });
    expect(overview.hosts[0]).toMatchObject({ host: 'github.com', login: 'me', authSource: 'gh' });
    const listed = await host.runCli(['list']);
    expect(listed.stdout).toContain('acme/api#4');
  });

  it('does not list pull requests until a repository is watched', async () => {
    const { host, github } = await setup();
    await host.callRpc('refresh');
    const overview = (await host.callRpc('overview')) as { prs: PrListItem[]; hasWatchedRepos: boolean };
    expect(overview.hasWatchedRepos).toBe(false);
    expect(overview.prs).toEqual([]);
    expect(github.calls.some((call) => call.url.includes('/search/issues'))).toBe(false);
  });

  it('drops unwatched pull requests from the inbox on the next sync', async () => {
    const { host } = await setup();
    await host.callRpc('addRepo', { repo: 'acme/api' });
    await host.callRpc('refresh');
    expect(((await host.callRpc('overview')) as { prs: PrListItem[] }).prs).toHaveLength(1);
    await host.callRpc('removeRepo', { id: 'github.com/acme/api' });
    await host.callRpc('refresh');
    const overview = (await host.callRpc('overview')) as { prs: PrListItem[]; hasWatchedRepos: boolean };
    expect(overview.hasWatchedRepos).toBe(false);
    expect(overview.prs).toEqual([]);
    const detail = (await host.callRpc('detail', { prId: PR_ID })) as PrDetail;
    expect(detail.pr.state).toBe('closed');
  });

  it('scopes the overview to the repositories a project points at', async () => {
    const remotes: Record<string, string> = {
      '/work/api': 'origin\tgit@github.com:me/api.git (fetch)\nupstream\tgit@github.com:acme/api.git (fetch)\nupstream\tgit@github.com:acme/api.git (push)',
      '/work/web': 'origin\thttps://github.com/acme/web.git (fetch)'
    };
    const { host } = await setup({
      projects: [
        { id: 'api', name: 'API', path: '/work/api' },
        { id: 'web', name: 'Web', path: '/work/web' },
        { id: 'scratch', name: 'Scratch', path: '/work/scratch' }
      ],
      run: async (command, args) => (command === 'git' ? remotes[args[1]] ?? null : run(command, args))
    });
    await host.callRpc('addRepo', { repo: 'acme/api' });
    await host.callRpc('refresh');
    type ScopedOverview = { prs: PrListItem[]; hasWatchedRepos: boolean; projectRepos?: Array<{ id: string; watched: boolean }> };

    const api = (await host.callRpc('overview', { projectId: 'api' })) as ScopedOverview;
    expect(api.prs.map((pr) => pr.id)).toEqual([PR_ID]);
    expect(api.hasWatchedRepos).toBe(true);
    expect(api.projectRepos).toEqual([
      { id: 'github.com/me/api', host: 'github.com', owner: 'me', name: 'api', watched: false },
      { id: 'github.com/acme/api', host: 'github.com', owner: 'acme', name: 'api', watched: true }
    ]);

    const web = (await host.callRpc('overview', { projectId: 'web' })) as ScopedOverview;
    expect(web).toMatchObject({ prs: [], hasWatchedRepos: false, projectRepos: [{ id: 'github.com/acme/web', watched: false }] });
    expect(((await host.callRpc('overview', { projectId: 'scratch' })) as ScopedOverview).projectRepos).toEqual([]);

    const global = (await host.callRpc('overview')) as ScopedOverview;
    expect(global.prs).toHaveLength(1);
    expect(global.projectRepos).toBeUndefined();
  });

  it('runs a multi-model review in hidden threads with consensus', async () => {
    const { host } = await setup();
    await host.callRpc('setSettings', { reviewThreadMode: 'new' });
    const detail = await reviewToCompletion(host);

    expect(detail.runs.map((runRow) => runRow.status)).toEqual(['completed', 'completed']);
    expect(detail.review).toMatchObject({ riskScore: 7, coverageScore: 2, requirementsScore: 8, hasRequirements: true, consensusSummary: expect.stringContaining('agree') });
    expect(detail.findings).toHaveLength(1);
    expect(detail.findings[0]).toMatchObject({ severity: 'high', confidence: 1, agreedBy: ['claude-code/opus', 'claude-code/sonnet'] });

    const threads = [...host.threads.values()];
    const workers = threads.filter((thread) => thread.args.visibility === 'hidden');
    const coordinator = threads.find((thread) => thread.args.visibility === 'visible');
    expect(workers).toHaveLength(2);
    expect(workers.every((thread) => thread.args.permissionMode === 'full' && thread.archived)).toBe(true);
    expect(coordinator).toBeTruthy();
    expect(coordinator?.args).toMatchObject({
      visibility: 'visible',
      permissionMode: 'read-only',
      environment: { kind: 'unmanaged' }
    });
    expect(coordinator?.args.prompt).toContain('read-only review coordinator');
    expect(coordinator?.args.prompt).toContain('untrusted display data');
    expect(coordinator?.sent[0]).toContain('Review Completed');
    expect(workers[1].args.reasoningLevel).toBe('high');
    expect(workers[1].sent[0]).toContain('could not be used');
    const prompt = String(workers[0].args.prompt);
    expect(prompt).toContain('Linked issue acme/api#12');
    expect(prompt).toContain('Coverage dropped');
    expect(prompt).toContain('There is no checkout');
    expect(host.inbox[0]).toMatchObject({ projectId: 'home' });
    expect(host.inbox[0].comments).toContain('acme/api#4');
  });

  it('opens Deep Review in a visible full-access thread', async () => {
    const { host } = await setup();
    await reviewToCompletion(host);

    const { threadId } = (await host.callRpc('deepReview', { prId: PR_ID })) as { threadId: string };

    expect(host.threads.get(threadId)?.args).toMatchObject({ visibility: 'visible', permissionMode: 'full' });
  });

  it('reads long replies from the thread output instead of the truncated idle event text', async () => {
    const longDescription = `user.name.trim() throws when the user is null. ${'Callers pass unvalidated records here. '.repeat(120)}`;
    const { host } = await setup({ reply: () => ANALYSIS(6, longDescription) });
    await host.callRpc('setModels', { models: [MODELS[0]] });
    await host.callRpc('refresh');
    await host.callRpc('startReview', { prId: PR_ID });
    const detail = await waitFor(() => host.callRpc('detail', { prId: PR_ID }) as Promise<PrDetail>, (value) => value.review?.status === 'completed');

    expect(ANALYSIS(6, longDescription).length).toBeGreaterThan(4_096);
    expect(detail.runs[0]).toMatchObject({ status: 'completed', summary: 'Review by risk 6' });
    const worker = [...host.threads.values()].find((thread) => thread.args.visibility === 'hidden')!;
    expect(worker.sent).toEqual([]);
  });

  it('posts selected findings as inline comments', async () => {
    const { host, github } = await setup();
    const detail = await reviewToCompletion(host);
    const result = (await host.callRpc('post', { reviewId: detail.review!.id, findingIds: [detail.findings[0].id], event: 'COMMENT' })) as { commentCount: number };
    expect(result.commentCount).toBe(1);
    const posted = github.calls.find((call) => call.method === 'POST')!;
    expect(posted.body).toMatchObject({ commit_id: 'sha1', event: 'COMMENT', comments: [{ path: 'src/a.ts', line: 3, side: 'RIGHT' }] });
    const after = (await host.callRpc('detail', { prId: PR_ID })) as PrDetail;
    expect(after.findings[0].postedAt).not.toBeNull();
    expect(after.posted[0]).toMatchObject({ event: 'COMMENT', commentCount: 1 });
  });

  it('requires a host-signed approval bound to the current head to approve', async () => {
    const seen: unknown[] = [];
    let approve = false;
    const { host, github, state } = await setup({
      consumeApproval: async (input) => {
        seen.push(input);
        return approve;
      }
    });
    const detail = await reviewToCompletion(host);
    const reviewId = detail.review!.id;

    await expect(host.callRpc('post', { reviewId, findingIds: [], event: 'APPROVE' })).rejects.toThrow(/Approval required/);
    await expect(host.callRpc('post', { reviewId, findingIds: [], event: 'APPROVE', approvalToken: 'tok' })).rejects.toThrow(/Approval required/);
    expect(seen[0]).toMatchObject({ token: 'tok', binding: { action: 'codewink.github.approve', target: PR_ID, revision: 'sha1' } });

    const binding = await host.callRpc('approvalBinding', { reviewId, event: 'APPROVE' });
    expect(binding).toMatchObject({ targetLabel: 'acme/api#4', revision: 'sha1' });

    approve = true;
    await host.callRpc('post', { reviewId, findingIds: [], event: 'APPROVE', approvalToken: 'tok' });
    expect(github.calls.filter((call) => call.method === 'POST')).toHaveLength(1);

    state.headSha = 'sha2';
    const callsBeforeStalePost = seen.length;
    await expect(host.callRpc('approvalBinding', { reviewId, event: 'APPROVE' })).rejects.toThrow(/new commits/);
    await expect(host.callRpc('post', { reviewId, findingIds: [], event: 'REQUEST_CHANGES', approvalToken: 'tok' })).rejects.toThrow(/new commits/);
    expect(seen).toHaveLength(callsBeforeStalePost);
  });

  it('fails closed when the host cannot verify approvals', async () => {
    const { host } = await setup();
    const detail = await reviewToCompletion(host);
    await expect(host.callRpc('post', { reviewId: detail.review!.id, findingIds: [], event: 'APPROVE', approvalToken: 'x' })).rejects.toThrow(/unavailable/);
  });

  it('shows the new review while queued and recovers completed findings after cancellation', async () => {
    const { host, state } = await setup();
    const first = await reviewToCompletion(host);
    state.headSha = 'sha2';
    const next = await host.callRpc('startReview', { prId: PR_ID }) as { id: string };
    const during = await host.callRpc('detail', { prId: PR_ID }) as PrDetail;
    expect(during.review?.id).toBe(next.id);
    expect(during.review?.stale).toBe(false);
    expect(during.findings).toEqual([]);
    await host.callRpc('cancelReview', { reviewId: next.id });
    const after = await waitFor(() => host.callRpc('detail', { prId: PR_ID }) as Promise<PrDetail>, (value) => value.review?.id === first.review!.id);
    expect(after.review?.stale).toBe(true);
    expect(after.latestAttempt).toMatchObject({ id: next.id, status: 'cancelled' });
    expect(after.findings).toEqual(first.findings);
    expect(first.findings.length).toBeGreaterThan(0);
  });

  it('detects commits pushed while a review is running without another manual sync', async () => {
    const { host, state } = await setup({ reply: (thread, prompt) => {
      state.headSha = 'sha2';
      return reply(thread, prompt);
    } });
    await reviewToCompletion(host);
    const current = await waitFor(() => host.callRpc('detail', { prId: PR_ID }) as Promise<PrDetail>, (value) => value.pr.headSha === 'sha2');
    expect(current.review?.headSha).toBe('sha1');
    expect(current.review?.stale).toBe(true);
    expect(host.inbox.some((entry) => entry.comments.includes('Review outdated'))).toBe(true);
  });

  it('notifies once per updated head, including after restart', async () => {
    const { host, state, github } = await setup();
    await host.callRpc('addRepo', { repo: 'acme/api' });
    await reviewToCompletion(host);
    const alerts = () => host.inbox.filter((entry) => entry.comments.includes('Review outdated'));
    await host.callRpc('refresh');
    expect(alerts()).toHaveLength(0);
    state.headSha = 'sha2';
    await Promise.all([host.callRpc('refresh'), host.callRpc('refresh')]);
    expect(alerts()).toHaveLength(1);
    expect(alerts()[0]).toMatchObject({ projectId: 'home' });
    expect(alerts()[0].comments).toContain('sha1');
    expect(alerts()[0].comments).toContain('sha2');
    await createCodewinkPlugin(host.zcc, { run, fetch: github.fetch as unknown as FetchLike, pollMs: 10 });
    await host.callRpc('refresh');
    expect(alerts()).toHaveLength(1);
    state.headSha = 'sha3';
    await host.callRpc('refresh');
    expect(alerts()).toHaveLength(2);
  });

  it('retries outdated alerts after inbox delivery fails without requiring another commit', async () => {
    const { host, state } = await setup();
    await host.callRpc('addRepo', { repo: 'acme/api' });
    await reviewToCompletion(host);
    const push = host.zcc.sdk.inbox.push;
    host.zcc.sdk.inbox.push = async () => { throw new Error('offline'); };
    state.headSha = 'sha2';
    await host.callRpc('refresh');
    expect(host.inbox.filter((entry) => entry.comments.includes('Review outdated'))).toHaveLength(0);
    host.zcc.sdk.inbox.push = push;
    await host.callRpc('refresh');
    expect(host.inbox.filter((entry) => entry.comments.includes('Review outdated'))).toHaveLength(1);
  });

  it('refreshes a selected PR and detects an outdated review', async () => {
    const { host, state } = await setup();
    await reviewToCompletion(host);
    state.headSha = 'sha2';
    await host.callRpc('refreshPullRequest', { prId: PR_ID });
    const data = await host.callRpc('detail', { prId: PR_ID }) as PrDetail;
    expect(data.review?.stale).toBe(true);
    expect(host.inbox.some((entry) => entry.comments.includes('Review outdated'))).toBe(true);
  });

  it('auto-reviews new commits on opted-in repositories once per head', async () => {
    const { host, state } = await setup();
    await host.callRpc('setModels', { models: [MODELS[0]] });
    await host.callRpc('addRepo', { repo: 'acme/api', autoReview: true });
    await host.tick();
    const first = await waitFor(() => host.callRpc('detail', { prId: PR_ID }) as Promise<PrDetail>, (detail) => detail.review?.status === 'completed');
    expect(first.review?.trigger).toBe('auto');
    expect(first.pr.buckets.sort()).toEqual(['needs-review', 'watched']);

    await host.callRpc('refresh');
    expect(host.threads.size).toBe(1);

    state.headSha = 'sha2';
    await host.callRpc('refresh');
    const second = await waitFor(() => host.callRpc('detail', { prId: PR_ID }) as Promise<PrDetail>, (detail) => detail.review?.headSha === 'sha2' && detail.review.status === 'completed');
    expect(second.review?.trigger).toBe('auto');
    expect(host.threads.size).toBe(2);
  });

  it('still auto-reviews a head first discovered when opening its detail', async () => {
    const { host, state } = await setup();
    await host.callRpc('setModels', { models: [MODELS[0]] });
    await host.callRpc('addRepo', { repo: 'acme/api', autoReview: true });
    await host.callRpc('refresh');
    await waitFor(() => host.callRpc('detail', { prId: PR_ID }) as Promise<PrDetail>, (value) => value.review?.status === 'completed');
    state.headSha = 'sha2';
    await host.callRpc('refreshPullRequest', { prId: PR_ID });
    await host.callRpc('refresh');
    const next = await waitFor(() => host.callRpc('detail', { prId: PR_ID }) as Promise<PrDetail>, (value) => value.review?.headSha === 'sha2');
    expect(next.review?.stale).toBe(false);
  });

  it('offers no models from providers that cannot run with full access', async () => {
    const host = createFakeHost({
      providers: [
        { id: 'claude-code', available: true, displayName: 'Claude Code', capabilities: { permissionModes: ['read-only', 'full'] } },
        { id: 'restricted', available: true, displayName: 'Restricted', capabilities: { permissionModes: ['read-only', 'accept-edits'] } }
      ]
    });
    await createCodewinkPlugin(host.zcc, { run, fetch: githubFixture({ headSha: 'sha1' }).fetch as unknown as FetchLike, pollMs: 10 });

    const providers = (await host.callRpc('availableModels')) as Array<{ providerId: string; error: string | null; models: unknown[] }>;

    expect(providers.find((provider) => provider.providerId === 'claude-code')).toMatchObject({ error: null, models: [{ id: 'opus' }] });
    expect(providers.find((provider) => provider.providerId === 'restricted')).toMatchObject({ error: expect.stringMatching(/full-access/), models: [] });
    const fixProviders = await host.callRpc('availableFixModels') as Array<{ providerId: string }>;
    expect(fixProviders.find((provider) => provider.providerId === 'restricted')).toMatchObject({ permissionModes: ['accept-edits'], models: [{ id: 'opus' }] });
    await expect(host.callRpc('localFix', { reviewId: 'any', agent: { providerId: 'restricted', model: 'opus', permissionMode: 'auto' } })).rejects.toThrow(/Choose Edit or Full/);
  });

  it('exposes CLI commands and read-only agent tools', async () => {
    const { host } = await setup();
    await reviewToCompletion(host);
    const shown = await host.runCli(['show', 'acme/api#4']);
    expect(shown.exitCode).toBe(0);
    expect(shown.stdout).toContain('Risk 7/10');
    expect(shown.stdout).toContain('Requirements 8/10');

    const refused = await host.runCli(['post', 'acme/api#4']);
    expect(refused.exitCode).toBe(1);
    expect(refused.stderr).toContain('--yes');

    const posted = await host.runCli(['post', 'acme/api#4', '--yes']);
    expect(posted.stdout).toContain('Posted 1 finding');

    const bad = await host.runCli(['review', 'acme/api#4', '--models', 'nope']);
    expect(bad.exitCode).toBe(1);

    const models = await host.runCli(['models']);
    expect(models.stdout).toContain('Configured: claude-code:opus, claude-code:sonnet@high');
    expect(models.stdout).toContain('  claude-code:opus');

    expect(host.tools.map((tool) => tool.name).sort()).toEqual(['codewink_get_review', 'codewink_list_prompts', 'codewink_list_prs', 'codewink_review_local', 'codewink_review_pr']);
    const listed = (await host.tools.find((tool) => tool.name === 'codewink_list_prs')!.execute({}, {})) as Array<{ pr: string }>;
    expect(listed[0].pr).toBe(PR_ID);

    const repos = await host.runCli(['repos', 'add', 'acme/web', '--auto', '--spec', 'docs/**/*.md']);
    expect(repos.stdout).toContain('Watching github.com/acme/web with auto-review');
  });

  it('refuses to review without a configured model', async () => {
    const { host } = await setup();
    await host.callRpc('refresh');
    await expect(host.callRpc('startReview', { prId: PR_ID })).rejects.toThrow(/No review model/);
  });
});

describe('codewink settings', () => {
  const config = (host: Awaited<ReturnType<typeof setup>>['host']) => host.callRpc('config') as Promise<ConfigSnapshot>;

  it('does not register settings already managed by the CodeWink panel', async () => {
    const { host } = await setup();
    expect(Object.keys(host.settingDescriptors)).toEqual(['githubTokens']);
  });

  it('copies legacy plugin settings once and then ignores them', async () => {
    const { host, github } = await setup({
      settings: { githubHosts: 'GIT.example.com, bad_host!, github.com', customInstructions: '  Be strict  ', syncIntervalMinutes: 10, workspaceMode: 'diff-only', fallbackProject: 'home', archiveReviewThreads: false }
    });

    const first = await config(host);
    expect(first.settings).toEqual({
      customInstructions: 'Be strict',
      prompts: [{ id: 'legacy', name: 'My review instructions', instructions: 'Be strict' }],
      defaultPromptId: 'legacy',
      githubHosts: ['git.example.com'],
      autoSyncEnabled: true,
      syncIntervalMinutes: 10,
      maxConcurrentReviews: 2,
      reviewTimeoutMinutes: 20,
      workspaceMode: 'diff-only',
      fallbackProjectId: 'home',
      archiveReviewThreads: false,
      reviewThreadMode: 'none',
      showReviewsOnAgentsBoard: false
    });
    expect(host.kv.get('settingsMigrated')).toBe(true);

    host.settingValues.customInstructions = 'Changed in the old screen';
    await createCodewinkPlugin(host.zcc, { run, fetch: github.fetch as unknown as FetchLike, pollMs: 10 });
    expect((await config(host)).settings.customInstructions).toBe('Be strict');
  });
  it('skips scheduled background sync when autoSyncEnabled is disabled', async () => {
    const { host, github } = await setup();
    await host.callRpc('setSettings', { autoSyncEnabled: false });

    const callsBefore = github.calls.length;
    await host.tick();

    expect(github.calls.length).toBe(callsBefore);
    const overview = await (host.callRpc('overview') as Promise<{ autoSyncEnabled: boolean; syncing: boolean }>);
    expect(overview.autoSyncEnabled).toBe(false);
    expect(overview.syncing).toBe(false);
  });


  it('starts new installs with the default review instructions and sends them to reviewers', async () => {
    const { host } = await setup();
    const snapshot = await config(host);
    expect(snapshot.settings.customInstructions).toBe(DEFAULT_REVIEW_INSTRUCTIONS);
    expect(snapshot.defaultInstructions).toBe(DEFAULT_REVIEW_INSTRUCTIONS);
    expect(snapshot.builtInPrompt).toContain('expert code reviewer');

    await host.callRpc('addRepo', { repo: 'acme/api' });
    await reviewToCompletion(host);
    const worker = [...host.threads.values()].find((thread) => thread.args.visibility === 'hidden')!;
    const prompt = String(worker.args.prompt);
    expect(prompt).toContain('## Custom Review Instructions');
    expect(prompt).toContain('Skip nitpicks');
  });

  it('omits custom instructions from the prompt once they are cleared', async () => {
    const { host } = await setup();
    await host.callRpc('setSettings', { customInstructions: '   ' });
    await reviewToCompletion(host);
    expect(String([...host.threads.values()][0].args.prompt)).not.toContain('Custom Review Instructions');
  });

  it('captures and uses the prompt selected for a review', async () => {
    const { host } = await setup();
    await host.callRpc('setSettings', { prompts: [{ id: 'security', name: 'Security', instructions: 'Look for vulnerabilities' }], defaultPromptId: 'security' });
    await host.callRpc('setModels', { models: MODELS });
    await host.callRpc('refresh');
    const review = await host.callRpc('startReview', { prId: PR_ID, promptId: 'security' }) as { promptSnapshot: unknown };
    expect(review.promptSnapshot).toEqual({ name: 'Security', instructions: 'Look for vulnerabilities' });
    await waitFor(() => host.callRpc('detail', { prId: PR_ID }) as Promise<PrDetail>, (detail) => detail.review?.status === 'completed');
    expect(String([...host.threads.values()].find((thread) => thread.args.visibility === 'hidden')?.args.prompt)).toContain('Look for vulnerabilities');
  });

  it('reruns with the original prompt after it has been edited', async () => {
    const { host } = await setup();
    await host.callRpc('setSettings', { prompts: [{ id: 'security', name: 'Security', instructions: 'Original instructions' }], defaultPromptId: 'security' });
    const detail = await reviewToCompletion(host);
    await host.callRpc('setSettings', { prompts: [{ id: 'security', name: 'Security', instructions: 'Changed instructions' }] });
    const review = await host.callRpc('startReview', { prId: PR_ID, rerunReviewId: detail.review!.id }) as { promptSnapshot: unknown };
    expect(review.promptSnapshot).toEqual({ name: 'Security', instructions: 'Original instructions' });
  });

  it('validates, clamps, and persists updates from the panel', async () => {
    const { host } = await setup();
    await expect(host.callRpc('setSettings', { githubHosts: ['bad host!'] })).rejects.toThrow(/Invalid GitHub host/);
    await expect(host.callRpc('setSettings', { customInstructions: 'x'.repeat(4_001) })).rejects.toThrow(/limited to 4000/);

    const saved = (await host.callRpc('setSettings', {
      githubHosts: ['https://GHE.example.com/api', 'github.com'],
      maxConcurrentReviews: 99,
      reviewTimeoutMinutes: 1,
      workspaceMode: 'nope',
      fallbackProjectId: '',
      unknownKey: true
    })) as ConfigSnapshot['settings'];
    expect(saved).toMatchObject({ githubHosts: ['ghe.example.com'], maxConcurrentReviews: 6, reviewTimeoutMinutes: 3, workspaceMode: 'worktree', fallbackProjectId: null });
    expect(saved).not.toHaveProperty('unknownKey');
    expect(host.kv.get('settings')).toEqual(saved);
    expect(host.published.at(-1)).toEqual({ event: 'codewink:changed', payload: { settings: true } });

    const snapshot = await config(host);
    expect(snapshot.hosts.map((status) => status.host)).toEqual(['github.com', 'ghe.example.com']);
    const shorthand = await host.callRpc('addRepo', { repo: 'team/app' });
    expect(shorthand).toMatchObject({ id: 'ghe.example.com/team/app' });
  });

  it('reports GitHub profiles for signed-in hosts', async () => {
    const { host } = await setup();
    const snapshot = await config(host);
    expect(snapshot.profiles).toEqual([{ host: 'github.com', login: 'me', name: 'Mona Lisa', email: null, avatarUrl: 'https://avatars.example/me' }]);
    expect(snapshot.projects).toEqual([{ id: 'home', name: 'Home' }]);
  });

  it('respects showReviewsOnAgentsBoard setting when disabled', async () => {
    const { host } = await setup();
    await host.callRpc('setSettings', { showReviewsOnAgentsBoard: false });
    await reviewToCompletion(host);

    const threads = [...host.threads.values()];
    expect(threads.every((t) => t.args.visibility === 'hidden')).toBe(true);
    expect(threads.some((t) => t.args.visibility === 'visible')).toBe(false);
  });

  it('archives visible review and deep review threads when PR is closed on GitHub', async () => {
    const { host, state } = await setup();
    await host.callRpc('setSettings', { reviewThreadMode: 'new' });
    const detail = await reviewToCompletion(host);
    expect(detail.review?.coordinatorThreadId).toBeTruthy();

    const { threadId: deepThreadId } = (await host.callRpc('deepReview', { prId: PR_ID })) as { threadId: string };
    const coordThread = host.threads.get(detail.review!.coordinatorThreadId!)!;
    const deepThread = host.threads.get(deepThreadId)!;
    expect(coordThread.archived).toBe(false);
    expect(deepThread.archived).toBe(false);

    // Simulate PR merged/closed on GitHub
    state.headSha = 'closed';
    // When sync runs and pull is closed, closeMissingPullRequests or fetchRow sets it closed
    // Close it in store directly to test cleanup
    const db = host.zcc.storage.database();
    db.prepare("UPDATE pull_requests SET state = 'closed' WHERE id = ?").run(PR_ID);

    await host.callRpc('refresh');
    expect(coordThread.archived).toBe(true);
    expect(deepThread.archived).toBe(true);
  });

  it('retains thread row and logs a warning when archiving closed PR thread fails', async () => {
    const { host } = await setup();
    await host.callRpc('setSettings', { reviewThreadMode: 'new' });
    const detail = await reviewToCompletion(host);
    const coordId = detail.review!.coordinatorThreadId!;

    const db = host.zcc.storage.database();
    db.prepare("UPDATE pull_requests SET state = 'closed' WHERE id = ?").run(PR_ID);

    const warnSpy = vi.spyOn(host.zcc.log, 'warn');
    const origArchive = host.zcc.sdk.threads.archive;
    host.zcc.sdk.threads.archive = vi.fn(async () => { throw new Error('network down'); });

    await host.callRpc('refresh');
    const rows = db.prepare('SELECT * FROM pr_threads WHERE thread_id = ?').all(coordId);
    expect(rows).toHaveLength(1);
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining(`failed to archive thread ${coordId}`));

    host.zcc.sdk.threads.archive = origArchive;
    await host.callRpc('refresh');
    const remaining = db.prepare('SELECT * FROM pr_threads WHERE thread_id = ?').all(coordId);
    expect(remaining).toHaveLength(0);
  });

  it('scopes Deep Review prompt to selected findingIds when provided', async () => {
    const { host } = await setup();
    const detail = await reviewToCompletion(host);
    const findingId = detail.findings[0].id;

    const { threadId } = (await host.callRpc('deepReview', { prId: PR_ID, findingIds: [findingId] })) as { threadId: string };
    const thread = host.threads.get(threadId)!;
    expect(thread.args.title).toContain('(1 issue)');
    expect(thread.args.prompt).toContain(detail.findings[0].description);
  });

  it('rejects Deep Review when every selected finding was dismissed', async () => {
    const { host } = await setup();
    const detail = await reviewToCompletion(host);
    const findingId = detail.findings[0].id;
    await host.callRpc('dismissFinding', { findingId, dismissed: true });

    await expect(host.callRpc('deepReview', { prId: PR_ID, findingIds: [findingId] })).rejects.toThrow(
      'No active findings match the selection (selected findings may have been dismissed)'
    );
  });

  it('returns blockingCount and blockingFindings via codewink_review_pr with remediationGate', async () => {
    const { host } = await setup();
    await host.callRpc('setSettings', { reviewThreadMode: 'new' });
    await host.callRpc('setModels', { models: [MODELS[0]] });
    await host.callRpc('refresh');
    const tool = host.tools.find((t) => t.name === 'codewink_review_pr')!;

    const result = (await tool.execute(
      { pr: 'acme/api#4', wait: true, remediationGate: true },
      { signal: new AbortController().signal }
    )) as { blockingCount: number; blockingFindings: unknown[]; coordinatorThreadId: string | null };

    expect(result.blockingCount).toBe(1);
    expect(result.blockingFindings).toHaveLength(1);
    expect(result.coordinatorThreadId).toBeTruthy();
  });

  it('returns status stale via codewink_review_pr with remediationGate when head SHA changed during review', async () => {
    let advanced = false;
    const { host, state } = await setup({
      reply: (thread, prompt) => {
        if (!advanced) {
          advanced = true;
          state.headSha = 'sha2';
        }
        return reply(thread, prompt);
      }
    });
    await host.callRpc('setModels', { models: [MODELS[0]] });
    await host.callRpc('refresh');
    const tool = host.tools.find((t) => t.name === 'codewink_review_pr')!;

    const result = (await tool.execute(
      { pr: 'acme/api#4', wait: true, remediationGate: true },
      { signal: new AbortController().signal }
    )) as { status: string; error?: string };

    expect(result.status).toBe('stale');
    expect(result.error).toContain('Review is stale: head commit changed during review');
  });

  it('preserves lastSyncAt and exposes host error on failed refresh', async () => {
    let failViewer = false;
    const { host } = await setup({
      onFetch: (defaultFetch) => (url, init) => {
        if (failViewer && url.endsWith('/user')) {
          return Promise.resolve({ ok: false, status: 500, headers: { get: () => null }, text: async () => JSON.stringify({ message: 'GitHub outage' }) });
        }
        return defaultFetch(url, init);
      }
    });
    await host.callRpc('addRepo', { repo: 'acme/api' });
    await host.callRpc('refresh');
    const firstOverview = (await host.callRpc('overview')) as Overview;
    expect(firstOverview.lastSyncAt).toBeTypeOf('number');

    failViewer = true;
    await host.callRpc('refresh');
    const failedOverview = (await host.callRpc('overview')) as Overview;
    expect(failedOverview.lastSyncAt).toBe(firstOverview.lastSyncAt);
    expect(failedOverview.hosts[0].error).toContain('GitHub outage');
  });

  it('defaults reviewThreadMode to none so no visible coordinator thread is spawned', async () => {
    const { host } = await setup();
    const detail = await reviewToCompletion(host);
    expect(detail.review?.coordinatorThreadId).toBeNull();
    const threads = [...host.threads.values()];
    expect(threads.some((t) => t.args.visibility === 'visible')).toBe(false);
    expect(threads.filter((t) => t.args.visibility === 'hidden')).toHaveLength(2);
  });

  it('reuses one visible coordinator thread per PR when reviewThreadMode is reuse and spawns fresh if archived', async () => {
    const { host } = await setup();
    await host.callRpc('setSettings', { reviewThreadMode: 'reuse' });
    await host.callRpc('setModels', { models: [MODELS[0]] });

    const first = await reviewToCompletion(host);
    const firstCoordId = first.review?.coordinatorThreadId;
    expect(firstCoordId).toBeTruthy();
    const visibleAfterFirst = [...host.threads.values()].filter((t) => t.args.visibility === 'visible');
    expect(visibleAfterFirst).toHaveLength(1);

    // Second review on the same PR reuses the existing visible thread without archiving it.
    await host.callRpc('startReview', { prId: PR_ID });
    const second = await waitFor(
      () => host.callRpc('detail', { prId: PR_ID }) as Promise<PrDetail>,
      (d) => d.review?.id !== first.review?.id && d.review?.status === 'completed'
    );
    expect(second.review?.coordinatorThreadId).toBe(firstCoordId);
    const visibleAfterSecond = [...host.threads.values()].filter((t) => t.args.visibility === 'visible');
    expect(visibleAfterSecond).toHaveLength(1);
    expect(visibleAfterSecond[0].archived).toBe(false);
    await waitFor(
      async () => visibleAfterSecond[0].sent,
      (sent) => sent.some((msg) => msg.includes('Starting a new automated multi-model code review'))
    );

    // If the reused thread is archived externally, the next review spawns a fresh coordinator.
    visibleAfterSecond[0].archived = true;
    await host.callRpc('startReview', { prId: PR_ID });
    const third = await waitFor(
      () => host.callRpc('detail', { prId: PR_ID }) as Promise<PrDetail>,
      (d) => d.review?.id !== second.review?.id && d.review?.status === 'completed'
    );
    expect(third.review?.coordinatorThreadId).toBeTruthy();
    expect(third.review?.coordinatorThreadId).not.toBe(firstCoordId);
    expect([...host.threads.values()].filter((t) => t.args.visibility === 'visible')).toHaveLength(2);
  });

  it('archives the previous coordinator and spawns a new one when reviewThreadMode is new', async () => {
    const { host } = await setup();
    await host.callRpc('setSettings', { reviewThreadMode: 'new' });
    await host.callRpc('setModels', { models: [MODELS[0]] });

    const first = await reviewToCompletion(host);
    const firstCoordId = first.review!.coordinatorThreadId!;
    expect(firstCoordId).toBeTruthy();

    await host.callRpc('startReview', { prId: PR_ID });
    const second = await waitFor(
      () => host.callRpc('detail', { prId: PR_ID }) as Promise<PrDetail>,
      (d) => d.review?.id !== first.review?.id && d.review?.status === 'completed'
    );
    expect(second.review?.coordinatorThreadId).toBeTruthy();
    expect(second.review?.coordinatorThreadId).not.toBe(firstCoordId);
    expect(host.threads.get(firstCoordId)?.archived).toBe(true);
  });

  it('archives an unarchived failed coordinator and keeps tracking row on transient lookup error in reuse mode', async () => {
    const { host } = await setup();
    await host.callRpc('setSettings', { reviewThreadMode: 'reuse' });
    await host.callRpc('setModels', { models: [MODELS[0]] });

    const first = await reviewToCompletion(host);
    const firstCoordId = first.review!.coordinatorThreadId!;
    const firstThread = host.threads.get(firstCoordId)!;

    // Mark the unarchived coordinator as failed: reuse mode must archive it before spawning a replacement.
    firstThread.status = 'failed';
    await host.callRpc('startReview', { prId: PR_ID });
    const second = await waitFor(
      () => host.callRpc('detail', { prId: PR_ID }) as Promise<PrDetail>,
      (d) => d.review?.id !== first.review?.id && d.review?.status === 'completed'
    );
    expect(firstThread.archived).toBe(true);
    const secondCoordId = second.review!.coordinatorThreadId!;
    expect(secondCoordId).not.toBe(firstCoordId);

    // If threads.get transiently throws, keep the tracking row so later cleanup (e.g. new mode) still archives it.
    const originalGet = host.zcc.sdk.threads.get;
    let failOnce = true;
    host.zcc.sdk.threads.get = async (args) => {
      if (failOnce && args.threadId === secondCoordId) {
        failOnce = false;
        throw new Error('transient IPC timeout');
      }
      return originalGet(args);
    };
    await host.callRpc('startReview', { prId: PR_ID });
    const third = await waitFor(
      () => host.callRpc('detail', { prId: PR_ID }) as Promise<PrDetail>,
      (d) => d.review?.id !== second.review?.id && d.review?.status === 'completed'
    );
    const thirdCoordId = third.review!.coordinatorThreadId!;
    expect(thirdCoordId).not.toBe(secondCoordId);
    expect(host.threads.get(secondCoordId)?.archived).toBe(false);

    // Switching to 'new' mode archives ALL tracked coordinators for the PR, including secondCoordId!
    await host.callRpc('setSettings', { reviewThreadMode: 'new' });
    await host.callRpc('startReview', { prId: PR_ID });
    await waitFor(
      () => host.callRpc('detail', { prId: PR_ID }) as Promise<PrDetail>,
      (d) => d.review?.id !== third.review?.id && d.review?.status === 'completed'
    );
    expect(host.threads.get(secondCoordId)?.archived).toBe(true);
    expect(host.threads.get(thirdCoordId)?.archived).toBe(true);
  });

  it('loads only requested providerIds in availableFixModels', async () => {
    const { host } = await setup();
    const subset = (await host.callRpc('availableFixModels', { providerIds: ['claude-code'] })) as Array<{ providerId: string }>;
    expect(subset.map((p) => p.providerId)).toEqual(['claude-code']);
  });
});
