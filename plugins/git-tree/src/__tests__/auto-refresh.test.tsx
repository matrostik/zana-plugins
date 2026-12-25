// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CommitBox } from '../app/components/CommitBox.js';
import { ControlBar } from '../app/components/ControlBar.js';
import { describeUpstream, RefBadge } from '../app/components/RefBadge.js';
import { remoteOfSameBranch } from '../app/graph-layout.js';
import { AUTO_REFRESH_INTERVAL_MS as INTERVAL, useAutoRefresh } from '../app/hooks/useAutoRefresh.js';
import { useCommitSelection } from '../app/hooks/useCommitSelection.js';
import { useRepoGraph } from '../app/hooks/useRepoGraph.js';
import type { BranchUpstream } from '../server/types.js';
import { DEFAULT_GLOBAL_SETTINGS, DEFAULT_REPO_SETTINGS } from '../shared/settings.js';

const host = vi.hoisted(() => ({ handler: (() => undefined) as (method: string) => unknown }));
vi.mock('@zana-ai/zcc-plugin-sdk/app', () => ({
  useRpc: () => ({ call: async (method: string) => host.handler(method) }),
  useRealtime: () => undefined
}));

const upstream = (extra: Partial<BranchUpstream> = {}): BranchUpstream => ({
  name: 'origin/main', ahead: 0, behind: 0, gone: false, ...extra
});

afterEach(() => cleanup());

describe('useAutoRefresh', () => {
  let current = 'f1';
  let calls: string[] = [];
  let checkFails = false;
  let loadFails = false;
  let autoRefresh = true;
  let hidden = false;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(document, 'hidden', 'get').mockImplementation(() => hidden);
    [current, calls, checkFails, loadFails, autoRefresh, hidden] = ['f1', [], false, false, true, false];
    host.handler = (method) => {
      calls.push(method);
      if (method === 'discoverRepos') return { repos: [{ relPath: '' }] };
      if (method === 'getFingerprint') {
        if (checkFails) throw new Error('git is busy');
        return { fingerprint: current };
      }
      if (loadFails) throw new Error('load failed');
      return { commits: [], fingerprint: current, globalSettings: { ...DEFAULT_GLOBAL_SETTINGS, autoRefresh } };
    };
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  const count = (method: string) => calls.filter((c) => c === method).length;
  const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
  async function open() {
    const loadingStates: boolean[] = [];
    const view = renderHook(() => {
      const repoGraph = useRepoGraph('p');
      loadingStates.push(repoGraph.loading);
      useAutoRefresh(repoGraph);
      return repoGraph;
    });
    await wait(0);
    expect(count('loadGraph')).toBe(1);
    return { ...view, loadingStates };
  }

  it('reloads only when the repository changed, without a loading state', async () => {
    const { loadingStates } = await open();
    await wait(INTERVAL * 2);
    expect(count('getFingerprint')).toBe(2);
    expect(count('loadGraph')).toBe(1);
    loadingStates.length = 0;
    current = 'f2';
    await wait(INTERVAL);
    expect(count('loadGraph')).toBe(2);
    expect(loadingStates).not.toContain(true);
    await wait(INTERVAL * 2);
    expect(count('loadGraph')).toBe(2);
  });

  it('waits while hidden and checks at once when shown again', async () => {
    await open();
    hidden = true;
    await wait(INTERVAL * 5);
    expect(count('getFingerprint')).toBe(0);
    hidden = false;
    current = 'f2';
    fireEvent(document, new Event('visibilitychange'));
    await wait(0);
    expect(count('loadGraph')).toBe(2);
    await wait(INTERVAL);
    expect(count('getFingerprint')).toBe(2);
  });

  it('keeps the graph when checking or reloading fails, logs once, and recovers', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { result } = await open();
    checkFails = true;
    await wait(INTERVAL * 3);
    expect(warn.mock.calls).toEqual([['Git Tree could not check for changes: git is busy']]);
    checkFails = false;
    current = 'f2';
    loadFails = true;
    await wait(INTERVAL);
    expect(result.current.loadError).toBeNull();
    expect(result.current.graph?.fingerprint).toBe('f1');
    loadFails = false;
    await wait(INTERVAL);
    expect(result.current.graph?.fingerprint).toBe('f2');
  });

  it('checks less often when a check is slow', async () => {
    await open();
    const answer = host.handler;
    host.handler = (method) =>
      method === 'getFingerprint'
        ? new Promise((resolve) => setTimeout(() => resolve(answer(method)), 2_000))
        : answer(method);
    await wait(INTERVAL + 2_000);
    expect(count('getFingerprint')).toBe(1);
    await wait(19_000);
    expect(count('getFingerprint')).toBe(1);
    await wait(3_000);
    expect(count('getFingerprint')).toBe(2);
  });

  it('does nothing when turned off, or after the tab is closed', async () => {
    autoRefresh = false;
    const off = await open();
    await wait(INTERVAL * 3);
    off.unmount();
    autoRefresh = true;
    calls = [];
    (await open()).unmount();
    await wait(INTERVAL * 3);
    expect(count('getFingerprint')).toBe(0);
  });
});

describe('refreshing the open file', () => {
  it('keeps the diff on screen until the new one arrives', async () => {
    const file = { oldPath: 'a', newPath: 'a', status: 'M', additions: 1, deletions: 0, staged: false };
    let diffs = 0;
    const callRepo = (async (method: string) => {
      if (method === 'getCommitDetails') return { details: { hash: '*', fileChanges: [file] }, codeReview: null };
      if (method === 'getFileContent') return { content: `v${diffs}` };
      diffs += 1;
      return { rawDiff: `diff ${diffs}` };
    }) as never;
    const notifier = { attempt: (task: () => Promise<void>) => task() } as never;
    const seen: Array<[boolean, string | undefined]> = [];
    const { result, rerender } = renderHook(({ version }) => {
      const selection = useCommitSelection(callRepo, notifier, version);
      seen.push([selection.loadingDiff, selection.fileDiff?.rawDiff]);
      return selection;
    }, { initialProps: { version: 1 } });
    await act(async () => result.current.select('*'));
    expect(result.current.fileDiff?.rawDiff).toBe('diff 1');
    seen.length = 0;
    await act(async () => rerender({ version: 2 }));
    expect(result.current.fileDiff?.rawDiff).toBe('diff 2');
    expect(seen.every(([loading, diff]) => !loading && diff)).toBe(true);
    expect(result.current.fileContent).not.toBeNull();
  });
});

describe('branch status in the UI', () => {
  it.each([
    [upstream(), 'Up to date with origin/main'],
    [upstream({ ahead: 1 }), '1 commit ahead of origin/main'],
    [upstream({ behind: 2 }), '2 commits behind origin/main'],
    [upstream({ ahead: 2, behind: 1 }), '2 commits ahead of and 1 commit behind origin/main'],
    [upstream({ gone: true }), 'Its upstream origin/main no longer exists']
  ])('describes %j', (value, text) => expect(describeUpstream(value)).toBe(text));

  it('shows counts on the branch label only when there is something to say', () => {
    const badge = (value?: BranchUpstream) => {
      cleanup();
      render(<RefBadge commit={{} as never} gitRef={{ type: 'head', name: 'main', upstream: value }} onOpenMenu={vi.fn()} onCheckoutBranch={vi.fn()} />);
      return screen.queryByTestId('gg-ref-upstream')?.textContent;
    };
    expect(badge()).toBeUndefined();
    expect(badge(upstream())).toBeUndefined();
    expect(badge(upstream({ ahead: 2, behind: 1 }))).toBe('↑2↓1');
    expect(badge(upstream({ gone: true }))).toBe('upstream gone');
  });

  it('finds the remote only when the upstream has the same branch name', () => {
    expect(remoteOfSameBranch(upstream(), 'main')).toBe('origin');
    expect(remoteOfSameBranch(upstream({ name: 'my/fork/fix/a' }), 'fix/a')).toBe('my/fork');
    expect(remoteOfSameBranch(upstream(), 'feature')).toBeNull();
    expect(remoteOfSameBranch(upstream({ name: 'origin/feature-main' }), 'main')).toBeNull();
    expect(remoteOfSameBranch(upstream({ gone: true }), 'main')).toBeNull();
    expect(remoteOfSameBranch(null, 'main')).toBeNull();
    expect(remoteOfSameBranch(upstream(), null)).toBeNull();
  });

  it('offers to pull only when there is something to pull', () => {
    const onPull = vi.fn();
    const props = {
      repos: [], branches: [], remoteBranches: [], canPush: true, pushCount: 3, upstream: upstream({ ahead: 3, behind: 1 }),
      repoSettings: DEFAULT_REPO_SETTINGS, globalSettings: DEFAULT_GLOBAL_SETTINGS, loading: false
    } as never as React.ComponentProps<typeof ControlBar>;
    const { rerender } = render(<ControlBar {...props} onPull={onPull} />);
    fireEvent.click(screen.getByText('⇣ Pull 1'));
    expect(onPull).toHaveBeenCalledTimes(1);
    expect(screen.getByText('⬆ Push 3')).toBeTruthy();
    rerender(<ControlBar {...props} onPull={undefined} pushCount={0} />);
    expect(screen.queryByTestId('gg-pull-btn')).toBeNull();
    expect(screen.getByText('⬆ Push')).toBeTruthy();
  });

  it.each([
    [upstream(), /already in origin\/main.*force-push/],
    [upstream({ ahead: 1 }), /not in origin\/main yet/],
    [upstream({ gone: true }), /Avoid this if you have already pushed/],
    [null, /Avoid this if you have already pushed/]
  ])('warns about amending with upstream %j', (value, hint) => {
    const draft = { message: 'm', amend: true, committing: false } as never;
    render(<CommitBox files={[]} operation={null} canAmend upstream={value} draft={draft} />);
    expect(screen.getByTestId('gg-commit-box').textContent).toMatch(hint);
  });
});
