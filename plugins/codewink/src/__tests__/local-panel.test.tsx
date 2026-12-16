// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Profiler } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CodewinkPanel } from '../app/CodewinkPanel.tsx';
import { LocalDetail } from '../app/LocalDetail.tsx';
import { clearModelCache } from '../app/model-cache.ts';
import { CODEWINK_STYLES } from '../app/styles.ts';
import type { LocalOverview } from '../app/types.ts';
import type { BranchList, CommitPage } from '../server/local/git.ts';
import type { LocalLocationSummary, LocalReviewStatus } from '../server/local/service.ts';
import type { LocalFixRunRow } from '../server/types.ts';
import type { LocalDetail as LocalDetailData } from '../server/views.ts';
import { detail, finding, NOW } from './pr-fixtures.ts';

const sdk = vi.hoisted(() => {
  const call = vi.fn();
  const realtime = new Map<string, Set<(payload: unknown) => void>>();
  return {
    call,
    rpc: { call },
    realtime,
    emit(event: string, payload: unknown) {
      for (const listener of realtime.get(event) ?? []) listener(payload);
    },
    toThread: undefined as undefined | ((threadId: string) => void)
  };
});

vi.mock('@zana-ai/zcc-plugin-sdk/app', async (importActual) => {
  const React = await import('react');
  return {
    ...(await importActual<Record<string, unknown>>()),
    useRpc: () => sdk.rpc,
    useRealtime: (event: string, listener: (payload: unknown) => void) => {
      const ref = React.useRef(listener);
      ref.current = listener;
      React.useEffect(() => {
        const set = sdk.realtime.get(event) ?? new Set();
        const handler = (payload: unknown) => ref.current(payload);
        set.add(handler);
        sdk.realtime.set(event, set);
        return () => {
          set.delete(handler);
        };
      }, [event]);
    },
    useZccNavigate: () => (sdk.toThread ? { toThread: sdk.toThread } : {})
  };
});

vi.mock('../app/SettingsView.tsx', () => ({ SettingsView: () => <p>Settings stub</p> }));

const TARGET_ID = 'local:abc';

function location(overrides: Partial<LocalLocationSummary> = {}): LocalLocationSummary {
  return {
    targetId: TARGET_ID,
    projectId: 'app',
    projectName: 'App',
    worktreePath: '/work/app',
    branch: 'feat/login',
    isMain: true,
    changedFiles: 3,
    lastScope: null,
    latest: null,
    ...overrides
  };
}

function branchListFixture(overrides: Partial<BranchList> = {}): BranchList {
  return {
    currentBranch: 'feat/login',
    defaultBase: 'origin/main',
    branches: [
      { ref: 'feat/login', kind: 'local', isCurrent: true },
      { ref: 'feat/other', kind: 'local', isCurrent: false },
      { ref: 'origin/main', kind: 'remote', isCurrent: false },
      { ref: 'origin/develop', kind: 'remote', isCurrent: false }
    ],
    ...overrides
  };
}

function fixRunFixture(overrides: Partial<LocalFixRunRow> = {}): LocalFixRunRow {
  return {
    id: 'fix-run-1',
    reviewId: 'rev-2',
    targetId: TARGET_ID,
    threadId: 'fix-1',
    providerId: 'cursor',
    model: 'a',
    reasoningLevel: null,
    permissionMode: 'full',
    findingIds: ['f1'],
    status: 'running',
    summary: null,
    error: null,
    startedAt: NOW - 15_000,
    completedAt: null,
    ...overrides
  };
}

function commitPageFixture(start: number, count: number, hasMore: boolean): CommitPage {
  return {
    commits: Array.from({ length: count }, (_, idx) => {
      const n = start + idx + 1;
      const sha = n.toString(16).padStart(40, '0');
      return {
        sha,
        shortSha: sha.slice(0, 7),
        subject: `Commit ${n}`,
        author: 'Alice',
        authoredAt: new Date(NOW - n * 60_000).toISOString()
      };
    }),
    hasMore
  };
}

function localDetail(overrides: Partial<LocalDetailData> = {}): LocalDetailData {
  const completed = detail('completed', { createdAt: NOW - 60_000, completedAt: NOW });
  return {
    target: { id: TARGET_ID, projectId: 'app', worktreePath: '/work/app', branch: 'feat/login', lastScope: 'uncommitted', lastSeenAt: NOW, createdAt: NOW },
    review: { ...completed.review!, id: 'rev-2', prId: TARGET_ID, targetKind: 'local', headSha: 'a'.repeat(40) },
    snapshot: {
      scope: 'branch',
      baseRef: 'origin/main',
      baseSha: 'b'.repeat(40),
      headSha: 'a'.repeat(40),
      snapshotSha: 'c'.repeat(40),
      treeSha: 'd'.repeat(40),
      intent: 'Add login',
      source: 'ui',
      files: [{ path: 'src/login.ts', status: 'modified', additions: 3, deletions: 1 }],
      skipped: [
        { path: '.env.local', reason: 'possible-secret' },
        { path: 'logo.png', reason: 'binary' }
      ]
    },
    runs: completed.runs,
    findings: [finding({ reviewId: 'rev-2' })],
    history: [
      { id: 'rev-2', status: 'completed', riskScore: 2, createdAt: NOW - 60_000, scope: 'branch', baseRef: 'origin/main', findingCount: 1 },
      { id: 'rev-1', status: 'completed', riskScore: 8, createdAt: NOW - 3_600_000, scope: 'uncommitted', baseRef: null, findingCount: 4 }
    ],
    ...overrides
  };
}

function fresh(stale = false): LocalReviewStatus {
  return { reviewId: 'rev-2', stale, missing: false, reviewedTree: 'd'.repeat(40), currentTree: stale ? 'e'.repeat(40) : 'd'.repeat(40) };
}

const LOGIN_PATCH = '@@ -10,3 +10,4 @@\n const a = 1;\n const b = 2;\n+  const token = getToken();\n const c = 3;';
const LOGIN_DIFF = [{ path: 'src/login.ts', status: 'modified', additions: 1, deletions: 0, patch: LOGIN_PATCH }];

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function answer(responses: Record<string, unknown | ((args: Record<string, unknown>) => unknown)>) {
  sdk.call.mockImplementation(async (method: string, args?: unknown) => {
    const response = responses[method];
    if (response === undefined) throw new Error(`unexpected rpc ${method}`);
    if (response instanceof Error) throw response;
    return typeof response === 'function' ? (response as (args: Record<string, unknown>) => unknown)((args ?? {}) as Record<string, unknown>) : response;
  });
}

function calls(method: string): Array<Record<string, unknown>> {
  return sdk.call.mock.calls.filter(([name]) => name === method).map(([, args]) => (args ?? {}) as Record<string, unknown>);
}

function renderDetail(overrides: Partial<LocalLocationSummary> = {}) {
  return render(<LocalDetail rpc={sdk.rpc} location={location(overrides)} defaultModels={[{ providerId: 'cursor', model: 'a' }]} hasModels onOpenSettings={() => {}} />);
}

beforeEach(() => {
  clearModelCache();
  sdk.call.mockReset();
  sdk.realtime.clear();
  sdk.toThread = undefined;
  const stored = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => {
      stored.set(key, value);
    },
    clear: () => stored.clear()
  });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('segmented styles', () => {
  it('keeps the settings tabs on the shared segmented pill style', () => {
    expect(CODEWINK_STYLES).toContain('.cn-segmented, .cn-settings-tabs {');
    expect(CODEWINK_STYLES).toContain('.cn-segmented .cn-tab[aria-checked="true"]');
  });
});

describe('Pull requests | Local changes switch', () => {
  const overview = { prs: [], hosts: [], syncing: false, lastSyncAt: null, autoSyncEnabled: true, activeReviews: 0, hasModels: true, hasWatchedRepos: true };
  const locals: LocalOverview = {
    locations: [
      location(),
      location({ targetId: 'local:clean', worktreePath: '/work/app-clean', branch: 'main', isMain: false, changedFiles: 0 }),
      location({ targetId: 'local:web', projectId: 'web', projectName: 'Web', worktreePath: '/work/web', branch: 'fix/nav', changedFiles: 1, latest: { id: 'r', status: 'completed', riskScore: 8, createdAt: NOW } })
    ],
    scopes: ['uncommitted', 'staged', 'branch', 'commits'],
    hasModels: true
  };

  it('restores the saved checkout when switching projects on the mounted panel', async () => {
    localStorage.setItem('codewink.mode:app', 'local');
    localStorage.setItem('codewink.mode:web', 'local');
    localStorage.setItem('codewink.localTarget:web', 'local:web');
    answer({ overview, config: { models: [] }, localTargets: (args: Record<string, unknown>) => ({ ...locals, locations: locals.locations.filter((item) => item.projectId === args.projectId) }), localDetail: localDetail(), localStatus: fresh() });
    const { rerender } = render(<CodewinkPanel pluginId="codewink" projectId="app" />);
    fireEvent.click(await screen.findByRole('button', { name: /feat\/login/ }));
    expect(localStorage.getItem('codewink.localTarget:app')).toBe(TARGET_ID);
    rerender(<CodewinkPanel pluginId="codewink" projectId="web" />);
    const selected = await screen.findByRole('button', { name: /fix\/nav/ });
    expect(selected.getAttribute('aria-current')).toBe('true');
    expect(screen.queryByRole('button', { name: /feat\/login/ })).toBeNull();
  });

  it('does not claim to be looking for checkouts after a failed load is dismissed', async () => {
    localStorage.setItem('codewink.mode', 'local');
    answer({ overview, config: { models: [] }, localTargets: new Error('git not found') });
    render(<CodewinkPanel pluginId="codewink" />);
    expect(await screen.findByText('git not found')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss message' }));
    expect(screen.queryByText('git not found')).toBeNull();
    expect(screen.queryByText('Looking for checkouts…')).toBeNull();
    answer({ overview, config: { models: [] }, localTargets: locals });
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByRole('button', { name: /feat\/login/ })).toBeTruthy();
  });

  it('switches modes with the keyboard, remembers the choice, and groups checkouts by project', async () => {
    answer({ overview, config: { models: [] }, localTargets: locals });
    const { unmount } = render(<CodewinkPanel pluginId="codewink" />);

    const switcher = await screen.findByRole('tablist', { name: 'Review source' });
    const prTab = within(switcher).getByRole('tab', { name: 'Pull requests' });
    expect(prTab.getAttribute('aria-selected')).toBe('true');
    expect(within(switcher).getByRole('tab', { name: 'Local changes' }).tabIndex).toBe(-1);
    fireEvent.keyDown(prTab, { key: 'ArrowRight' });

    expect(within(switcher).getByRole('tab', { name: 'Local changes' }).getAttribute('aria-selected')).toBe('true');
    expect(localStorage.getItem('codewink.mode')).toBe('local');
    const list = await screen.findByRole('navigation', { name: 'Local checkouts' });
    expect(within(list).getByRole('heading', { name: 'App' })).toBeTruthy();
    expect(within(list).getByRole('heading', { name: 'Web' })).toBeTruthy();
    expect(within(list).getByText('3 changed')).toBeTruthy();
    expect(within(list).getByText('Risk 8/10').className).toContain('cn-badge-danger');
    expect(within(list).queryByText('main')).toBeNull();

    fireEvent.click(within(list).getByRole('checkbox', { name: /Show clean \(1 hidden\)/ }));
    expect(within(list).getByText('Clean')).toBeTruthy();

    unmount();
    render(<CodewinkPanel pluginId="codewink" />);
    expect((await screen.findByRole('tab', { name: 'Local changes' })).getAttribute('aria-selected')).toBe('true');
  });

  it('shows Fixing… badge and keeps clean checkouts visible while a fix run is active', async () => {
    const localsWithFix: LocalOverview = {
      ...locals,
      locations: [
        location({
          targetId: 'local:clean-fixing',
          worktreePath: '/work/app-clean-fixing',
          branch: 'fix/active',
          isMain: false,
          changedFiles: 0,
          latestFix: fixRunFixture({ targetId: 'local:clean-fixing', status: 'running' })
        })
      ]
    };
    answer({ overview, config: { models: [] }, localTargets: localsWithFix });
    localStorage.setItem('codewink.mode', 'local');
    render(<CodewinkPanel pluginId="codewink" />);

    const list = await screen.findByRole('navigation', { name: 'Local checkouts' });
    expect(within(list).getByText('fix/active')).toBeTruthy();
    expect(within(list).getByText('Fixing…')).toBeTruthy();
    expect(within(list).queryByRole('checkbox', { name: /hidden/ })).toBeNull();
  });

  it('opens the selected checkout and reloads the list and its status on Refresh', async () => {
    answer({ overview, config: { models: [] }, localTargets: locals, localDetail: localDetail(), localStatus: fresh() });
    localStorage.setItem('codewink.mode', 'local');
    render(<CodewinkPanel pluginId="codewink" />);

    fireEvent.click(await screen.findByRole('button', { name: /fix\/nav/ }));
    expect(await screen.findByRole('region', { name: /Local changes in Web · fix\/nav/ })).toBeTruthy();
    expect(localStorage.getItem('codewink.localTarget')).toBe('local:web');
    await waitFor(() => expect(calls('localDetail')).toHaveLength(1));
    await waitFor(() => expect(calls('localStatus')).toHaveLength(1));
    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    await waitFor(() => expect(calls('localTargets')).toHaveLength(2));
    // Refresh re-checks the open checkout's detail and freshness, not just the list.
    await waitFor(() => expect(calls('localDetail')).toHaveLength(2));
    await waitFor(() => expect(calls('localStatus')).toHaveLength(2));
    expect(calls('refresh')).toHaveLength(0);
  });
});

describe('LocalDetail', () => {
  it('keeps the fix picker open when clicked as soon as review results are committed', async () => {
    answer({
      localDetail: localDetail(), localStatus: fresh(), localDiff: [],
      availableFixModels: [{ providerId: 'cursor', displayName: 'Cursor', models: [{ id: 'a', label: 'A', reasoningLevels: [] }], permissionModes: ['edit'], error: null }]
    });
    let clicked = false;
    render(
      <Profiler id="local-detail" onRender={() => {
        const button = screen.queryByRole('button', { name: 'Fix with agent' }) as HTMLButtonElement | null;
        if (clicked || !button || button.disabled) return;
        clicked = true;
        // Exercise the first interactive commit, before passive review-reset effects run.
        button.click();
      }}>
        <LocalDetail rpc={sdk.rpc} location={location()} defaultModels={[{ providerId: 'cursor', model: 'a' }]} hasModels onOpenSettings={() => {}} />
      </Profiler>
    );
    const picker = await screen.findByRole('dialog', { name: 'Fix with agent' });
    expect(clicked).toBe(true);
    expect(await within(picker).findByLabelText('Mode')).toBeTruthy();
    expect(calls('localFix')).toHaveLength(0);
  });

  it.each(['queued', 'running'] as const)('selects findings when the same %s review completes and preserves later manual selection', async (status) => {
    const completed = localDetail();
    let current = localDetail({ review: { ...completed.review!, status }, findings: [], runs: [] });
    answer({ localDetail: () => current, localStatus: fresh(), localDiff: [] });
    const view = renderDetail();
    await screen.findByRole('button', { name: 'Cancel review' });
    current = completed;
    const refresh = (reloadToken: number) => view.rerender(<LocalDetail rpc={sdk.rpc} location={location()} defaultModels={[{ providerId: 'cursor', model: 'a' }]} hasModels onOpenSettings={() => {}} reloadToken={reloadToken} />);
    refresh(1);
    const checkbox = await screen.findByRole('checkbox', { name: 'Select finding in src/login.ts:12' });
    expect((checkbox as HTMLInputElement).checked).toBe(true);
    expect((screen.getByRole('button', { name: 'Fix with agent' }) as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(checkbox);
    expect((checkbox as HTMLInputElement).checked).toBe(false);
    const beforeRefresh = calls('localDetail').length;
    refresh(2);
    await waitFor(() => expect(calls('localDetail').length).toBeGreaterThan(beforeRefresh));
    expect((screen.getByRole('checkbox', { name: 'Select finding in src/login.ts:12' }) as HTMLInputElement).checked).toBe(false);
  });

  it('starts a new review from history using the latest view instead of restoring the historical result', async () => {
    let started = false;
    const previous = localDetail();
    const running = { ...localDetail().review!, id: 'rev-3', status: 'running' as const, summary: null };
    answer({
      localDetail: (args: Record<string, unknown>) => started && !args.reviewId ? localDetail({ review: running, findings: [], runs: [] }) : previous,
      localStatus: fresh(), localDiff: [],
      startLocalReview: () => { started = true; return running; }
    });
    renderDetail();
    const history = (await screen.findByText('History (2)')).closest('details')!;
    fireEvent.click(within(history).getByRole('button', { name: 'View' }));
    await waitFor(() => expect(calls('localDetail').at(-1)?.reviewId).toBe('rev-1'));
    fireEvent.click(screen.getByRole('button', { name: 'Rerun' }));
    await screen.findByRole('button', { name: 'Cancel review' });
    expect(screen.queryByText('Null token crashes login')).toBeNull();
    expect(calls('localDetail').at(-1)?.reviewId).toBeUndefined();
  });

  it('starts a review for the chosen scope, branch dropdowns, and intent', async () => {
    answer({
      localDetail: localDetail({ review: null, snapshot: null, runs: [], findings: [], history: [] }),
      localBranches: branchListFixture(),
      startLocalReview: { id: 'rev-3' }
    });
    renderDetail();

    const scopes = await screen.findByRole('radiogroup', { name: 'Changes to review' });
    const uncommitted = within(scopes).getByRole('radio', { name: 'Uncommitted' });
    expect(uncommitted.getAttribute('aria-checked')).toBe('true');
    fireEvent.keyDown(uncommitted, { key: 'ArrowRight' });
    fireEvent.keyDown(within(scopes).getByRole('radio', { name: 'Staged' }), { key: 'ArrowRight' });
    expect(within(scopes).getByRole('radio', { name: 'Branch vs base' }).getAttribute('aria-checked')).toBe('true');

    await waitFor(() => expect(calls('localBranches')).toEqual([{ targetId: TARGET_ID }]));
    const targetSelect = screen.getByLabelText('Target branch') as HTMLSelectElement;
    const baseSelect = screen.getByLabelText('Base branch') as HTMLSelectElement;
    expect(within(targetSelect).getByRole('option', { name: 'feat/other' })).toBeTruthy();
    fireEvent.change(targetSelect, { target: { value: 'feat/other' } });
    fireEvent.change(baseSelect, { target: { value: 'origin/develop' } });
    fireEvent.change(screen.getByLabelText('Intent (optional)'), { target: { value: 'Add login' } });
    fireEvent.click(screen.getByRole('button', { name: 'Review changes' }));

    expect(await screen.findByText('Snapshot taken')).toBeTruthy();
    expect(calls('startLocalReview')).toEqual([
      { projectId: 'app', worktreePath: '/work/app', scope: 'branch', base: 'origin/develop', headRef: 'feat/other', intent: 'Add login' }
    ]);
    expect(screen.getByText('Not reviewed yet.')).toBeTruthy();
  });

  it('loads commits in pages of 10, paginates with Show 10 more, and reviews selected commits', async () => {
    answer({
      localDetail: localDetail({ review: null, snapshot: null, runs: [], findings: [], history: [] }),
      localCommits: (args: Record<string, unknown>) =>
        args.skip === 0 ? commitPageFixture(0, 10, true) : commitPageFixture(10, 5, false),
      startLocalReview: { id: 'rev-3' }
    });
    renderDetail();

    fireEvent.click(await screen.findByRole('radio', { name: 'Commits' }));
    await waitFor(() => expect(calls('localCommits')).toEqual([{ targetId: TARGET_ID, limit: 10, skip: 0 }]));
    expect(await screen.findByText('Commit 1')).toBeTruthy();
    expect(screen.getByText('Commit 10')).toBeTruthy();
    const reviewBtn = screen.getByRole('button', { name: 'Review changes' }) as HTMLButtonElement;
    expect(reviewBtn.disabled).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'Show 10 more' }));
    await waitFor(() => expect(calls('localCommits')).toEqual([
      { targetId: TARGET_ID, limit: 10, skip: 0 },
      { targetId: TARGET_ID, limit: 10, skip: 10 }
    ]));
    expect(await screen.findByText('Commit 15')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Show 10 more' })).toBeNull();

    const commit1Box = screen.getByText('Commit 1').closest('label')!.querySelector('input[type="checkbox"]') as HTMLInputElement;
    const commit12Box = screen.getByText('Commit 12').closest('label')!.querySelector('input[type="checkbox"]') as HTMLInputElement;
    fireEvent.click(commit1Box);
    fireEvent.click(commit12Box);
    expect(screen.getByText('2 selected')).toBeTruthy();
    expect(reviewBtn.disabled).toBe(false);

    fireEvent.click(reviewBtn);
    await waitFor(() =>
      expect(calls('startLocalReview')).toEqual([
        {
          projectId: 'app',
          worktreePath: '/work/app',
          scope: 'commits',
          base: null,
          commits: [
            (1).toString(16).padStart(40, '0'),
            (12).toString(16).padStart(40, '0')
          ],
          intent: null
        }
      ])
    );

    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(reviewBtn.disabled).toBe(true);
  });

  it('remembers the last scope and hides the base field outside branch scope', async () => {
    answer({ localDetail: localDetail({ review: null, snapshot: null, history: [] }) });
    renderDetail({ lastScope: 'staged' });

    expect((await screen.findByRole('radio', { name: 'Staged' })).getAttribute('aria-checked')).toBe('true');
    expect(screen.queryByLabelText('Base branch')).toBeNull();
  });

  it('shows results with snapshot code context, reviewed files, no GitHub controls, skipped files and history', async () => {
    answer({
      localDetail: (args: Record<string, unknown>) => localDetail(args.reviewId === 'rev-1' ? { review: { ...localDetail().review!, id: 'rev-1' } } : {}),
      localStatus: fresh(),
      localDiff: LOGIN_DIFF
    });
    renderDetail();

    expect(await screen.findByText('Looks fine')).toBeTruthy();
    expect(screen.getByText(/Branch vs base vs origin\/main · 1 file\(s\) reviewed/)).toBeTruthy();
    expect(screen.queryByText(/to GitHub/)).toBeNull();
    expect(screen.queryByText(/unposted/)).toBeNull();
    expect(screen.queryByRole('link', { name: /GitHub/ })).toBeNull();

    // The finding renders code context pulled from the reviewed snapshot (localDiff RPC).
    const snippet = await screen.findByRole('region', { name: 'Code context for src/login.ts:12' });
    expect(within(snippet).getByText('const token = getToken();')).toBeTruthy();
    expect(screen.queryByText('Code context unavailable for this finding.')).toBeNull();
    expect(calls('localDiff').at(-1)).toEqual({ reviewId: 'rev-2' });

    // The Files tab reads the same reviewed snapshot.
    fireEvent.click(screen.getByRole('tab', { name: 'Files (1)' }));
    const fileSection = await screen.findByRole('region', { name: 'Diff of src/login.ts' });
    expect(within(fileSection).getByText(/const token = getToken\(\);/)).toBeTruthy();

    expect(screen.getByText('2 files not reviewed')).toBeTruthy();
    expect(screen.getByText('Possible secret skipped')).toBeTruthy();
    expect(screen.getByText('Possible secret').className).toContain('cn-badge-danger');
    expect(screen.getByText('Binary')).toBeTruthy();

    const history = screen.getByText('History (2)').closest('details')!;
    expect(within(history).getAllByRole('row')).toHaveLength(3);
    fireEvent.click(within(history).getByRole('button', { name: 'View' }));
    await waitFor(() => expect(calls('localDetail').at(-1)).toEqual({ targetId: TARGET_ID, reviewId: 'rev-1' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Show latest' }));
    await waitFor(() => expect(calls('localDetail').at(-1)).toEqual({ targetId: TARGET_ID }));
  });

  it('surfaces a context error when the snapshot diff fails and recovers on the next review', async () => {
    answer({ localDetail: localDetail(), localStatus: fresh(), localDiff: new Error('snapshot unreadable') });
    renderDetail();

    expect(await screen.findByText('Looks fine')).toBeTruthy();
    expect(await screen.findByText(/Could not load code context: snapshot unreadable/)).toBeTruthy();

    // The Files tab reports its own error without crashing the panel.
    fireEvent.click(screen.getByRole('tab', { name: 'Files (1)' }));
    expect(await screen.findByText('snapshot unreadable')).toBeTruthy();
  });

  it('ignores a stale localStatus response that resolves after switching reviews', async () => {
    const rev2Status = deferred<LocalReviewStatus>();
    const rev1Status = deferred<LocalReviewStatus>();
    const statusByReview: Record<string, Promise<LocalReviewStatus>> = { 'rev-2': rev2Status.promise, 'rev-1': rev1Status.promise };
    answer({
      localDetail: (args: Record<string, unknown>) => localDetail(args.reviewId === 'rev-1' ? { review: { ...localDetail().review!, id: 'rev-1' } } : {}),
      localStatus: (args: Record<string, unknown>) => statusByReview[args.reviewId as string] ?? fresh(),
      localDiff: []
    });
    renderDetail();

    await screen.findByText('Looks fine');
    const history = screen.getByText('History (2)').closest('details')!;
    fireEvent.click(within(history).getByRole('button', { name: 'View' }));
    // Now viewing the older rev-1, whose status is stale.
    await waitFor(() => expect(calls('localDetail').at(-1)).toEqual({ targetId: TARGET_ID, reviewId: 'rev-1' }));
    await waitFor(() => expect(calls('localStatus').some((args) => args.reviewId === 'rev-1')).toBe(true));

    // The current review (rev-1) resolves first as stale; the previous request for rev-2 resolves later as fresh.
    rev1Status.resolve({ reviewId: 'rev-1', stale: true, missing: false, reviewedTree: 'd'.repeat(40), currentTree: 'f'.repeat(40) });
    expect(await screen.findByRole('status', { name: 'Review outdated' })).toBeTruthy();
    rev2Status.resolve(fresh(false));

    // The late rev-2 response must not clear the stale banner for the review on screen.
    await waitFor(() => expect(calls('localDetail').at(-1)).toEqual({ targetId: TARGET_ID, reviewId: 'rev-1' }));
    expect(screen.getByRole('status', { name: 'Review outdated' })).toBeTruthy();
  });

  it('keeps the outdated banner when a later localStatus request fails', async () => {
    let statusCalls = 0;
    answer({
      localDetail: localDetail(),
      localStatus: () => {
        statusCalls += 1;
        if (statusCalls === 1) return fresh(true);
        throw new Error('rpc unavailable');
      },
      localDiff: []
    });
    renderDetail();

    expect(await screen.findByRole('status', { name: 'Review outdated' })).toBeTruthy();
    // Step past the status-check throttle so the focus event issues a second request.
    const now = Date.now();
    vi.spyOn(Date, 'now').mockReturnValue(now + 61_000);
    fireEvent.focus(window);
    expect(await screen.findByText(/Could not check checkout status: rpc unavailable/)).toBeTruthy();
    expect(screen.getByRole('status', { name: 'Review outdated' })).toBeTruthy();
  });

  it('warns when the working tree changed and reruns with the reviewed scope', async () => {
    answer({ localDetail: localDetail(), localStatus: fresh(true), localDiff: [], startLocalReview: { id: 'rev-3' } });
    renderDetail();

    const banner = await screen.findByRole('status', { name: 'Review outdated' });
    expect(within(banner).getByText('Working tree changed since this review')).toBeTruthy();
    expect(within(banner).getByText('ddddddd')).toBeTruthy();
    expect(within(banner).getByText('eeeeeee')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Review outdated — Rerun' }));

    await waitFor(() => expect(calls('startLocalReview')).toEqual([{ projectId: 'app', worktreePath: '/work/app', scope: 'branch', base: 'origin/main', intent: 'Add login' }]));
  });

  it('asks before fixing a changed checkout, then offers a re-review', async () => {
    const toThread = vi.fn();
    sdk.toThread = toThread;
    answer({
      localDetail: localDetail(),
      localStatus: fresh(true),
      localDiff: [],
      availableFixModels: [{ providerId: 'cursor', displayName: 'Cursor', models: [{ id: 'a', label: 'A', reasoningLevels: [] }], permissionModes: ['edit', 'full'], error: null }],
      localFix: (args: Record<string, unknown>) =>
        args.force ? { needsConfirmation: false, threadId: 'fix-1', priority: 1, model: { providerId: 'cursor', model: 'a' }, usedFallback: false } : { needsConfirmation: true, reason: 'Files changed since this review.' },
      startLocalReview: { id: 'rev-3' }
    });
    renderDetail();

    fireEvent.click(await screen.findByRole('button', { name: 'Fix with agent' }));
    const picker = await screen.findByRole('dialog', { name: 'Fix with agent' });
    expect(calls('localFix')).toHaveLength(0);
    fireEvent.change(within(picker).getByLabelText('Mode'), { target: { value: 'full' } });
    fireEvent.click(within(picker).getByRole('button', { name: 'Start fix' }));
    const confirm = await screen.findByRole('group', { name: 'Confirm fix' });
    fireEvent.click(within(confirm).getByRole('button', { name: 'Fix anyway' }));

    expect(await screen.findByText(/A fix agent is editing this checkout/)).toBeTruthy();
    expect(calls('localFix')).toEqual([
      { reviewId: 'rev-2', findingIds: [], force: false, agent: { providerId: 'cursor', model: 'a', permissionMode: 'full' } },
      { reviewId: 'rev-2', findingIds: [], force: true, agent: { providerId: 'cursor', model: 'a', permissionMode: 'full' } }
    ]);
    expect(toThread).toHaveBeenCalledWith('fix-1');
    fireEvent.click(screen.getByRole('button', { name: 'Re-review' }));
    await waitFor(() => expect(calls('startLocalReview')).toHaveLength(1));
  });

  it('reflects persisted running, completed, failed, and stopped fix runs and lets users stop an active fix', async () => {
    const toThread = vi.fn();
    sdk.toThread = toThread;
    const runningFix = fixRunFixture();
    let currentDetail = localDetail({ activeFix: runningFix, latestFix: runningFix });
    answer({
      localDetail: () => currentDetail,
      localStatus: fresh(),
      localDiff: [],
      stopLocalFix: () => {
        const stopped = fixRunFixture({ status: 'stopped', completedAt: NOW - 5_000 });
        currentDetail = localDetail({ activeFix: null, latestFix: stopped });
        return stopped;
      }
    });
    renderDetail();

    expect(await screen.findByText(/A fix agent is editing this checkout · cursor\/a \(full\)/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Open fix thread' }));
    expect(toThread).toHaveBeenCalledWith('fix-1');

    fireEvent.click(screen.getByRole('button', { name: 'Stop fix' }));
    await waitFor(() => expect(calls('stopLocalFix')).toEqual([{ fixRunId: 'fix-run-1' }]));
    expect(await screen.findByText('Fix stopped')).toBeTruthy();

    cleanup();
    const completedFix = fixRunFixture({ status: 'completed', summary: 'Fixed null check in login.ts', completedAt: NOW - 2_000 });
    answer({ localDetail: localDetail({ activeFix: null, latestFix: completedFix }), localStatus: fresh(), localDiff: [] });
    renderDetail();
    expect(await screen.findByText('Fix completed')).toBeTruthy();
    expect(screen.getByText('Fixed null check in login.ts')).toBeTruthy();

    cleanup();
    const failedFix = fixRunFixture({ status: 'failed', error: 'Agent crashed', completedAt: NOW - 2_000 });
    answer({ localDetail: localDetail({ activeFix: null, latestFix: failedFix }), localStatus: fresh(), localDiff: [] });
    renderDetail();
    expect(await screen.findByText('Fix failed')).toBeTruthy();
    expect(screen.getByText(/Agent crashed/)).toBeTruthy();
  });

  it('keeps launch errors in the picker and releases busy state for a retry', async () => {
    let fail = true;
    answer({
      localDetail: localDetail(), localStatus: fresh(), localDiff: [],
      availableFixModels: [{ providerId: 'cursor', displayName: 'Cursor', models: [{ id: 'a', label: 'A', reasoningLevels: [] }], permissionModes: ['edit'], error: null }],
      localFix: () => {
        if (fail) throw new Error('Agent unavailable');
        return { needsConfirmation: false, threadId: 'fix-1' };
      }
    });
    renderDetail();
    fireEvent.click(await screen.findByRole('button', { name: 'Fix with agent' }));
    const picker = await screen.findByRole('dialog', { name: 'Fix with agent' });
    await within(picker).findByLabelText('Mode');
    fireEvent.click(within(picker).getByRole('button', { name: 'Start fix' }));
    expect(await within(picker).findByRole('alert')).toHaveProperty('textContent', 'Agent unavailable');
    expect((screen.getByRole('button', { name: 'Rerun' }) as HTMLButtonElement).disabled).toBe(false);
    fail = false;
    fireEvent.click(within(picker).getByRole('button', { name: 'Start fix' }));
    expect(await screen.findByText(/A fix agent is editing this checkout/)).toBeTruthy();
    expect(screen.queryByRole('dialog', { name: 'Fix with agent' })).toBeNull();
  });

  it('reports confirmation errors and clears them while retrying a fix', async () => {
    const retry = deferred<{ needsConfirmation: false; threadId: string }>();
    let attempts = 0;
    answer({
      localDetail: localDetail(), localStatus: fresh(), localDiff: [],
      availableFixModels: [{ providerId: 'cursor', displayName: 'Cursor', models: [{ id: 'a', label: 'A', reasoningLevels: [] }], permissionModes: ['edit'], error: null }],
      localFix: (args: Record<string, unknown>) => {
        if (!args.force) return { needsConfirmation: true, reason: 'Files changed.' };
        if (++attempts === 1) throw new Error('Agent unavailable');
        return retry.promise;
      }
    });
    renderDetail();
    fireEvent.click(await screen.findByRole('button', { name: 'Fix with agent' }));
    const picker = await screen.findByRole('dialog', { name: 'Fix with agent' });
    await within(picker).findByLabelText('Mode');
    fireEvent.click(within(picker).getByRole('button', { name: 'Start fix' }));
    const confirm = await screen.findByRole('group', { name: 'Confirm fix' });
    fireEvent.click(within(confirm).getByRole('button', { name: 'Fix anyway' }));
    expect(await screen.findByText('Agent unavailable')).toBeTruthy();
    fireEvent.click(within(confirm).getByRole('button', { name: 'Fix anyway' }));
    expect(screen.queryByText('Agent unavailable')).toBeNull();
    expect((within(confirm).getByRole('button', { name: 'Fix anyway' }) as HTMLButtonElement).disabled).toBe(true);
    retry.resolve({ needsConfirmation: false, threadId: 'fix-1' });
    expect(await screen.findByText(/A fix agent is editing this checkout/)).toBeTruthy();
    expect(screen.queryByRole('group', { name: 'Confirm fix' })).toBeNull();
  });

  it('starts Deep Review for the selected findings and deletes a review after confirming', async () => {
    const data = localDetail({ findings: [finding({ reviewId: 'rev-2' }), finding({ id: 'f2', reviewId: 'rev-2', line: 20, description: 'Second' })] });
    answer({
      localDetail: data,
      localStatus: fresh(),
      localDiff: [],
      localDeepReview: { threadId: 'deep-1', priority: 1, model: { providerId: 'cursor', model: 'a' }, usedFallback: false },
      deleteLocalReview: { ok: true }
    });
    renderDetail();

    fireEvent.click((await screen.findAllByRole('checkbox', { name: /Select finding/ }))[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Deep Review (1 selected)' }));
    await waitFor(() => expect(calls('localDeepReview')).toEqual([{ reviewId: 'rev-2', findingIds: ['f2'] }]));
    expect(await screen.findByText('Deep Review thread started. Find it in your thread list.')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Delete review' }));
    expect(screen.getByText('Delete this review and its snapshot?')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(calls('deleteLocalReview')).toEqual([{ reviewId: 'rev-2' }]));
  });

  it('does not send an empty selection as "fix everything" when every finding is deselected', async () => {
    answer({ localDetail: localDetail(), localStatus: fresh(), localDiff: [] });
    renderDetail();

    const boxes = await screen.findAllByRole('checkbox', { name: /Select finding/ });
    fireEvent.click(boxes[0]);
    expect((screen.getByRole('button', { name: 'Fix with agent' }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: 'Deep Review in thread' }) as HTMLButtonElement).disabled).toBe(true);
    expect(calls('localFix')).toHaveLength(0);
  });

  it('keeps showing an in-flight review while an older one is selected', async () => {
    const running = detail('running');
    const runningReview = { ...running.review!, id: 'rev-3', prId: TARGET_ID, targetKind: 'local' as const };
    const completedOld = localDetail({ review: { ...localDetail().review!, id: 'rev-1' } });
    answer({
      localDetail: (args: Record<string, unknown>) =>
        args.reviewId === 'rev-1'
          ? { ...completedOld, review: { ...completedOld.review!, id: 'rev-1' }, latestAttempt: runningReview, latestRuns: running.runs }
          : { ...localDetail(), latestAttempt: runningReview, latestRuns: running.runs },
      localStatus: fresh(),
      localDiff: []
    });
    renderDetail();

    const history = await screen.findByText('History (2)').then((el) => el.closest('details')!);
    fireEvent.click(within(history).getByRole('button', { name: 'View' }));
    await waitFor(() => expect(calls('localDetail').at(-1)).toEqual({ targetId: TARGET_ID, reviewId: 'rev-1' }));

    expect(await screen.findByText(/Review running · 1\/3 model\(s\) done/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Cancel review' })).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Review changes' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('shows progress with a cancel action while a review runs', async () => {
    const running = detail('running');
    answer({ localDetail: localDetail({ review: { ...running.review!, id: 'rev-2', prId: TARGET_ID, targetKind: 'local' }, runs: running.runs, findings: [] }), cancelReview: { cancelled: true } });
    renderDetail();

    expect(await screen.findByText(/Review running · 1\/3 model\(s\) done/)).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Review changes' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Cancel review' }));
    await waitFor(() => expect(calls('cancelReview')).toEqual([{ reviewId: 'rev-2' }]));
    expect(calls('localStatus')).toHaveLength(0);
  });

  it('shows the displayed review runs in the Models tab and avoids showing latest attempt errors', async () => {
    const rev2 = localDetail();
    const rev1Runs = [
      { id: 'run-1', reviewId: 'rev-1', providerId: 'claude', model: 'opus', status: 'completed' as const, startedAt: NOW - 3600000, completedAt: NOW - 3590000, riskScore: 8, coverageScore: null, coverageNote: null, requirementsScore: null, requirementsNote: null, simplicityScore: null, simplicityNote: null, stabilityScore: null, stabilityNote: null, issueCount: 4, summary: 'Older run', error: null, threadId: null },
      { id: 'run-2', reviewId: 'rev-1', providerId: 'openai', model: 'gpt-4', status: 'completed' as const, startedAt: NOW - 3600000, completedAt: NOW - 3590000, riskScore: 8, coverageScore: null, coverageNote: null, requirementsScore: null, requirementsNote: null, simplicityScore: null, simplicityNote: null, stabilityScore: null, stabilityNote: null, issueCount: 4, summary: 'Older run 2', error: null, threadId: null }
    ];
    answer({
      localDetail: (args: Record<string, unknown>) =>
        args.reviewId === 'rev-1'
          ? { ...rev2, review: { ...rev2.review!, id: 'rev-1', status: 'completed' as const }, runs: rev1Runs, latestAttempt: { ...rev2.review!, id: 'rev-2', status: 'failed' as const, error: 'boom' }, latestRuns: rev2.runs }
          : rev2,
      localStatus: fresh(),
      localDiff: []
    });
    renderDetail();

    const history = await screen.findByText('History (2)').then((el) => el.closest('details')!);
    fireEvent.click(within(history).getByRole('button', { name: 'View' }));
    await waitFor(() => expect(calls('localDetail').at(-1)).toEqual({ targetId: TARGET_ID, reviewId: 'rev-1' }));

    const modelsTab = await screen.findByRole('tab', { name: 'Models (2)' });
    expect(modelsTab).toBeTruthy();
    fireEvent.click(modelsTab);
    expect(await screen.findByText('claude/opus')).toBeTruthy();
    expect(screen.getByText('openai/gpt-4')).toBeTruthy();
    expect(screen.queryByText(/Review failed after/)).toBeNull();
  });

  it('disables rerun and review actions when the checkout is missing', async () => {
    answer({
      localDetail: localDetail(),
      localStatus: { reviewId: 'rev-2', stale: true, missing: true, reviewedTree: 'd'.repeat(40), currentTree: null },
      localDiff: []
    });
    renderDetail();

    expect(await screen.findByText(/This checkout can no longer be read/)).toBeTruthy();
    const rerunButton = screen.getByRole('button', { name: 'Review outdated — Rerun' }) as HTMLButtonElement;
    expect(rerunButton.disabled).toBe(true);
    const reviewChanges = screen.getByRole('button', { name: 'Review changes' }) as HTMLButtonElement;
    expect(reviewChanges.disabled).toBe(true);
  });

  it('rechecks localStatus on realtime fix events and ignores out-of-order status responses', async () => {
    const firstStatus = deferred<LocalReviewStatus>();
    const secondStatus = deferred<LocalReviewStatus>();
    let statusCall = 0;
    answer({
      localDetail: localDetail(),
      localStatus: () => (++statusCall === 1 ? firstStatus.promise : secondStatus.promise),
      localDiff: []
    });
    renderDetail();

    await waitFor(() => expect(calls('localStatus')).toHaveLength(1));
    sdk.emit('codewink:changed', { local: true, targetId: TARGET_ID, reviewId: 'rev-2', fix: 'fix-run-1' });
    await waitFor(() => expect(calls('localStatus')).toHaveLength(2));

    secondStatus.resolve(fresh(true));
    expect(await screen.findByRole('button', { name: 'Review outdated — Rerun' })).toBeTruthy();

    firstStatus.resolve(fresh(false));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Review outdated — Rerun' })).toBeTruthy());
  });

  it('filters findings by reviewer model and scopes Fix with agent to the selected model findings', async () => {
    const multiFindings = [
      finding({ id: 'f-codex', reviewId: 'rev-2', line: 10, description: 'Codex-only bug', agreedBy: ['codex/gpt-5'] }),
      finding({ id: 'f-claude', reviewId: 'rev-2', line: 20, description: 'Claude-only bug', agreedBy: ['claude/sonnet'] }),
      finding({ id: 'f-both', reviewId: 'rev-2', line: 30, description: 'Consensus bug', agreedBy: ['codex/gpt-5', 'claude/sonnet'] })
    ];
    answer({
      localDetail: localDetail({ findings: multiFindings }),
      localStatus: fresh(),
      localDiff: [],
      availableFixModels: [{ providerId: 'cursor', displayName: 'Cursor', models: [{ id: 'a', label: 'A', reasoningLevels: [] }], permissionModes: ['edit', 'full'], error: null }],
      localFix: { needsConfirmation: false, threadId: 'fix-scoped' }
    });
    renderDetail();

    const modelGroup = await screen.findByRole('group', { name: 'Filter by model' });
    expect(within(modelGroup).getByRole('button', { name: 'All models (3)' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('button', { name: 'Fix with agent' })).toBeTruthy();

    // Selecting only codex/gpt-5 narrows visible findings and updates Fix to target only those 2 findings.
    fireEvent.click(within(modelGroup).getByRole('button', { name: 'codex/gpt-5 (2)' }));
    expect(screen.getByText('Codex-only bug')).toBeTruthy();
    expect(screen.getByText('Consensus bug')).toBeTruthy();
    expect(screen.queryByText('Claude-only bug')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Fix 2 with agent' }));
    const picker = await screen.findByRole('dialog', { name: 'Fix with agent' });
    await within(picker).findByLabelText('Mode');
    fireEvent.click(within(picker).getByRole('button', { name: 'Start fix' }));

    await waitFor(() =>
      expect(calls('localFix')).toEqual([
        {
          reviewId: 'rev-2',
          findingIds: ['f-codex', 'f-both'],
          force: false,
          agent: { providerId: 'cursor', model: 'a', permissionMode: 'full' }
        }
      ])
    );
  });
});
