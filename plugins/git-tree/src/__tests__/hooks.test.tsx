// @vitest-environment jsdom
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useColumnWidths } from '../app/hooks/useColumnWidths.js';
import { findMatchingRows, useCommitFind } from '../app/hooks/useCommitFind.js';
import { useCommitSelection } from '../app/hooks/useCommitSelection.js';
import { useDragResize } from '../app/hooks/useDragResize.js';
import { useGitActions } from '../app/hooks/useGitActions.js';
import { useNotifier } from '../app/hooks/useNotifier.js';
import { useRepoGraph, type RepoCall } from '../app/hooks/useRepoGraph.js';
import type { GitCommitNode } from '../server/types.js';
import { DEFAULT_COLUMN_WIDTHS } from '../shared/settings.js';

type RpcHandler = (method: string, args: Record<string, unknown>) => unknown;
const host = vi.hoisted(() => ({
  handler: (() => undefined) as RpcHandler,
  emit: (_payload: unknown) => undefined as void
}));

// A new object on every render: the hooks must not rely on the host keeping its identity.
vi.mock('@zana-ai/zcc-plugin-sdk/app', () => ({
  useRpc: () => ({ call: async (method: string, args = {}) => host.handler(method, args) }),
  useRealtime: (_channel: string, listener: (payload: unknown) => void) => {
    host.emit = listener;
  }
}));

afterEach(() => cleanup());

const commit = (hash: string, extra: Partial<GitCommitNode> = {}) =>
  ({ hash, abbreviatedHash: hash.slice(0, 7), subject: '', authorName: '', authorEmail: '', refs: [], ...extra }) as GitCommitNode;
const file = (path: string) => ({ oldPath: path, newPath: path, status: 'M', additions: 1, deletions: 0 }) as never;

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (err: Error) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('useNotifier', () => {
  it('shows the error of a failed task but not of a stale one', async () => {
    const { result } = renderHook(() => useNotifier());
    const fail = () => Promise.reject(new Error('boom'));
    await act(() => result.current.notifier.attempt(fail, () => true));
    expect(result.current.banner).toBeNull();
    await act(() => result.current.notifier.attempt(fail));
    expect(result.current.banner).toEqual({ kind: 'error', text: 'boom' });
  });
});

describe('useCommitFind', () => {
  const commits = [
    commit('aaa', { subject: 'Fix login' }),
    commit('bbb', { authorName: 'Fixer' }),
    commit('ccc', { refs: [{ type: 'remote', remote: 'origin', name: 'dev' }] as never })
  ];

  it('matches text, authors, and full remote branch names, and nothing for a blank query', () => {
    expect(findMatchingRows(commits, 'FIX')).toEqual([0, 1]);
    expect(findMatchingRows(commits, 'origin/dev')).toEqual([2]);
    expect(findMatchingRows(commits, '  ')).toEqual([]);
  });

  it('wraps around in both directions', () => {
    const goToRow = vi.fn();
    const { result } = renderHook(() => useCommitFind(commits, goToRow));
    act(() => result.current.next());
    expect(goToRow).not.toHaveBeenCalled();
    act(() => result.current.changeQuery('fix'));
    act(() => result.current.previous());
    act(() => result.current.next());
    expect(goToRow.mock.calls).toEqual([[1], [0]]);
  });
});

describe('useColumnWidths', () => {
  const mouse = (type: string, clientX: number) => window.dispatchEvent(new MouseEvent(type, { clientX }));
  const startEvent = { clientX: 100, preventDefault: () => undefined, stopPropagation: () => undefined } as never;

  it('follows the pointer within the limits and saves once on release', () => {
    const onSave = vi.fn();
    const { result } = renderHook(() => useColumnWidths(DEFAULT_COLUMN_WIDTHS, onSave));
    act(() => result.current.startResize(startEvent, 'date'));
    expect(result.current.activeColumn).toBe('date');
    act(() => void mouse('mousemove', -5000));
    expect(result.current.widths.date).toBe(60);
    act(() => void mouse('mousemove', 120));
    expect(onSave).not.toHaveBeenCalled();
    act(() => void mouse('mouseup', 120));
    expect(onSave.mock.calls).toEqual([[{ ...DEFAULT_COLUMN_WIDTHS, date: 145 }]]);
    act(() => void mouse('mousemove', 300));
    expect(result.current.widths.date).toBe(145);
    expect(result.current.activeColumn).toBeNull();
  });

  it('resets the description to auto-fit and other columns to their default', () => {
    const onSave = vi.fn();
    const saved = { ...DEFAULT_COLUMN_WIDTHS, description: 400, author: 300 };
    const { result } = renderHook(() => useColumnWidths(saved, onSave));
    act(() => result.current.resetColumn('description'));
    expect(result.current.widths.description).toBeUndefined();
    act(() => result.current.resetColumn('author'));
    expect(onSave).toHaveBeenLastCalledWith(DEFAULT_COLUMN_WIDTHS);
  });
});

describe('useDragResize', () => {
  const down = { clientX: 0, clientY: 100, preventDefault: () => undefined } as never;
  const moveTo = (clientY: number) => window.dispatchEvent(new MouseEvent('mousemove', { clientY }));
  const options = () => ({
    axis: 'y' as const,
    edge: 'start' as const,
    startSize: 300,
    limits: () => ({ min: 200, max: 400 }),
    onResize: vi.fn(),
    onEnd: vi.fn()
  });

  it('grows a start edge when it is dragged backwards, and reports the clamped size', () => {
    const { result } = renderHook(() => useDragResize());
    const drag = options();
    result.current(down, drag);
    expect(document.body.style.cursor).toBe('row-resize');
    moveTo(60);
    moveTo(-900);
    window.dispatchEvent(new MouseEvent('mouseup'));
    expect(drag.onResize.mock.calls).toEqual([[340], [400]]);
    expect(drag.onEnd.mock.calls).toEqual([[400]]);
    expect(document.body.style.cursor).toBe('');
  });

  it('stops listening and restores the cursor when unmounted during a drag', () => {
    const { result, unmount } = renderHook(() => useDragResize());
    const drag = options();
    result.current(down, drag);
    unmount();
    moveTo(60);
    window.dispatchEvent(new MouseEvent('mouseup'));
    expect(drag.onResize).not.toHaveBeenCalled();
    expect(drag.onEnd).not.toHaveBeenCalled();
    expect(document.body.style.cursor).toBe('');
  });
});

describe('useCommitSelection', () => {
  const setup = (call: RpcHandler) => {
    const callRepo = (async (method: string, args = {}) => call(method, args)) as RepoCall;
    return renderHook(({ version }) => {
      const { banner, notifier } = useNotifier();
      return { banner, selection: useCommitSelection(callRepo, notifier, version) };
    }, { initialProps: { version: 1 } });
  };

  it('ignores details and errors that arrive for an earlier selection', async () => {
    const first = deferred<unknown>();
    const { result } = setup((method, args) => {
      if (method !== 'getCommitDetails') return {};
      return args.commitHash === 'one'
        ? first.promise
        : { details: { hash: 'two', fileChanges: [] }, codeReview: null };
    });
    act(() => result.current.selection.select('one'));
    act(() => result.current.selection.select('two'));
    await waitFor(() => expect(result.current.selection.details?.hash).toBe('two'));
    await act(async () => first.reject(new Error('late')));
    expect(result.current.selection.details?.hash).toBe('two');
    expect(result.current.banner).toBeNull();
    expect(result.current.selection.loadingDetails).toBe(false);
  });

  it('compares on a modified click, diffs against the first commit, and reviews that range', async () => {
    const calls: Array<[string, Record<string, unknown>]> = [];
    const { result } = setup((method, args) => {
      calls.push([method, args]);
      if (method === 'getCommitDetails') return { details: { hash: 'one', fileChanges: [] }, codeReview: null };
      if (method === 'compareCommits') return { comparison: { fileChanges: [file('a.ts')] }, codeReview: null };
      return { reviewedFiles: [] };
    });
    act(() => result.current.selection.click('one', false));
    act(() => result.current.selection.click('two', true));
    await waitFor(() => expect(result.current.selection.selectedFilePath).toBe('a.ts'));
    const range = { fromHash: 'one', toHash: 'two' };
    expect(calls).toContainEqual(['compareCommits', range]);
    expect(calls).toContainEqual(['getFileDiff', expect.objectContaining({ fromHash: 'one', commitHash: 'two' })]);
    await act(() => result.current.selection.startReview());
    expect(calls.at(-1)).toEqual(['codeReviewStart', range]);
  });

  it('refreshes uncommitted changes with the graph, keeping the open file, and closes when none are left', async () => {
    let files = [file('a.ts'), file('b.ts')];
    const { result, rerender } = setup((method) =>
      method === 'getCommitDetails' ? { details: { hash: '*', fileChanges: files }, codeReview: null } : {}
    );
    act(() => result.current.selection.select('*'));
    await waitFor(() => expect(result.current.selection.selectedFilePath).toBe('a.ts'));
    await act(() => result.current.selection.selectFile(files[1]));
    files = [file('b.ts')];
    rerender({ version: 2 });
    await waitFor(() => expect(result.current.selection.details?.fileChanges).toHaveLength(1));
    expect(result.current.selection.selectedFilePath).toBe('b.ts');
    files = [];
    rerender({ version: 3 });
    await waitFor(() => expect(result.current.selection.selectedHash).toBeNull());
  });

  it('does not reload an ordinary commit with the graph', async () => {
    const call = vi.fn(() => ({ details: { hash: 'one', fileChanges: [] }, codeReview: null }));
    const { result, rerender } = setup(call);
    act(() => result.current.selection.select('one'));
    await waitFor(() => expect(result.current.selection.details).not.toBeNull());
    rerender({ version: 2 });
    expect(call).toHaveBeenCalledTimes(1);
  });

  it('a second plain click closes the details', async () => {
    const { result } = setup(() => ({ details: { hash: 'one', fileChanges: [] }, codeReview: null }));
    act(() => result.current.selection.click('one', false));
    await waitFor(() => expect(result.current.selection.details).not.toBeNull());
    act(() => result.current.selection.click('one', false));
    expect(result.current.selection.selectedHash).toBeNull();
    expect(result.current.selection.details).toBeNull();
  });
});

describe('useRepoGraph and useGitActions', () => {
  let calls: string[] = [];
  let runResult: () => unknown = () => ({ ok: true });

  beforeEach(() => {
    calls = [];
    runResult = () => ({ ok: true });
    host.handler = (method, args) => {
      calls.push(method === 'loadGraph' ? `loadGraph:${args.subRepoRelPath}` : method);
      if (method === 'discoverRepos') return { repos: [{ relPath: 'api' }, { relPath: 'web' }] };
      if (method === 'loadGraph') return { commits: [commit(String(args.subRepoRelPath))], hasMore: false };
      if (method === 'runGitAction') return runResult();
      return undefined;
    };
  });

  const setup = () =>
    renderHook(() => {
      const { banner, notifier } = useNotifier();
      const repoGraph = useRepoGraph('p1');
      return { banner, repoGraph, actions: useGitActions(repoGraph, notifier) };
    });
  const loads = () => calls.filter((c) => c.startsWith('loadGraph'));

  it('loads the first repository once and keeps callRepo stable until the repository changes', async () => {
    const { result, rerender } = setup();
    await waitFor(() => expect(result.current.repoGraph.commits).toHaveLength(1));
    expect(loads()).toEqual(['loadGraph:api']);
    const { callRepo } = result.current.repoGraph;
    rerender();
    expect(result.current.repoGraph.callRepo).toBe(callRepo);
    await act(() => result.current.repoGraph.selectRepo('web'));
    expect(result.current.repoGraph.commits[0].hash).toBe('web');
    expect(result.current.repoGraph.callRepo).not.toBe(callRepo);
  });

  it('reloads for changes made elsewhere but not for its own or another project\'s', async () => {
    const { result } = setup();
    await waitFor(() => expect(loads()).toHaveLength(1));
    await act(async () => host.emit({ projectId: 'p1', origin: result.current.repoGraph.origin }));
    await act(async () => host.emit({ projectId: 'p2' }));
    expect(loads()).toHaveLength(1);
    await act(async () => host.emit({ projectId: 'p1', origin: 'other-tab' }));
    await waitFor(() => expect(loads()).toHaveLength(2));
  });

  it('runs an action, reloads, and shows its notice', async () => {
    const { result } = setup();
    await waitFor(() => expect(loads()).toHaveLength(1));
    runResult = () => ({ ok: true, notice: 'Nothing to push' });
    await act(() => result.current.actions.run({ kind: 'push-branch', branchName: 'main' }));
    expect(loads()).toHaveLength(2);
    expect(result.current.banner).toEqual({ kind: 'info', text: 'Nothing to push' });
  });

  it('shows the error of a failed action and reloads, because a conflict changes the repository', async () => {
    const { result } = setup();
    await waitFor(() => expect(loads()).toHaveLength(1));
    runResult = () => {
      throw new Error('conflict');
    };
    await act(() => result.current.actions.run({ kind: 'merge', target: 'dev' }));
    expect(loads()).toHaveLength(2);
    expect(result.current.banner).toEqual({ kind: 'error', text: 'conflict' });
  });
});
