// @vitest-environment jsdom
import { loadPluginApp, renderSlot } from '@zana-ai/zcc-plugin-sdk/testing/app';
import { act, cleanup, fireEvent, renderHook, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useCommitDraft } from '../app/hooks/useCommitDraft.js';
import type { Notifier } from '../app/hooks/useNotifier.js';
import type { RepoCall } from '../app/hooks/useRepoGraph.js';
import type { GitFileChange, OperationState } from '../server/types.js';
import { DEFAULT_GLOBAL_SETTINGS, DEFAULT_REPO_SETTINGS } from '../shared/settings.js';

afterEach(() => cleanup());

const change = (path: string, extra: Partial<GitFileChange>): GitFileChange => ({
  oldPath: path, newPath: path, status: 'M', additions: 1, deletions: 0, ...extra
});
const PARTLY = [change('a.ts', { staged: true }), change('a.ts', { staged: false })];
const UNTRACKED = change('new.ts', { status: 'U', staged: false, untracked: true });

/** Opens the tab on the uncommitted changes, over a repository that `onAction` can change. */
async function openTab(state: {
  files: GitFileChange[];
  operation?: OperationState;
  fileViewType?: 'tree' | 'list';
  onAction?: (action: { kind: string; filePaths?: string[] }) => void;
}) {
  const actions: Array<Record<string, unknown>> = [];
  const requests: Array<Record<string, unknown>> = [];
  const node = (hash: string, subject: string) => ({
    hash, abbreviatedHash: hash, parents: [], subject, refs: [], isUncommitted: hash === '*',
    authorName: '', authorEmail: '', authorDate: 1, committerName: '', committerEmail: '', commitDate: 1
  });
  const repo = { relPath: '', label: 'P', currentBranch: 'main', headHash: 'h1', isWorktree: false };
  const app = await loadPluginApp(() => import('../../app.tsx'), 'git-tree');
  const rpc = {
    discoverRepos: () => ({ repos: [repo] }),
    loadGraph: () => ({
      repo, commits: [...(state.files.length ? [node('*', 'Uncommitted Changes')] : []), node('h1', 'Last subject')],
      hasMore: false, branches: ['main'], remoteBranches: [], tags: [], stashes: [], headHash: 'h1', currentBranch: 'main',
      uncommittedCount: 1, remotes: [], repoSettings: DEFAULT_REPO_SETTINGS,
      globalSettings: { ...DEFAULT_GLOBAL_SETTINGS, fileViewType: state.fileViewType ?? 'list' },
      operation: state.operation ?? null
    }),
    getCommitDetails: ({ commitHash }: { commitHash: string }) => ({
      codeReview: null,
      details: {
        ...node(commitHash, 'Last subject'), body: 'Last body',
        fileChanges: commitHash === '*' ? state.files : [change('old.ts', {})]
      }
    }),
    getFileDiff: (args: Record<string, unknown>) => {
      requests.push(args);
      return { filePath: args.filePath, commitHash: '*', isBinary: false, hunks: [], rawDiff: '' };
    },
    getFileContent: () => ({ filePath: '', commitHash: '*', content: '', isBinary: false }),
    runGitAction: ({ action }: { action: { kind: string } }) => {
      actions.push(action);
      state.onAction?.(action);
      return { ok: true };
    }
  };
  const view = renderSlot(app.projectTabs[0], { pluginId: 'git-tree', projectId: 'p' }, {
    context: { projectId: 'p' }, rpc
  } as never);
  fireEvent.click(await view.findByText('Uncommitted Changes'));
  await view.findByTestId('gg-commit-box');
  const section = (id: string) => within(view.getByTestId(`gg-files-${id}`));
  const message = () => view.getByLabelText('Commit message') as HTMLTextAreaElement;
  const commitButton = () => view.getByTestId('gg-commit-btn') as HTMLButtonElement;
  return { view, actions, requests, section, message, commitButton };
}

describe('staging in the project tab', () => {
  it.each(['list', 'tree'] as const)('opens each side of a partly staged file (%s)', async (fileViewType) => {
    const { view, requests, section } = await openTab({ files: PARTLY, fileViewType });
    expect(view.getByText('Changed Files (1)')).toBeTruthy();
    fireEvent.click(section('unstaged').getByTestId('gg-file-row-a.ts'));
    await waitFor(() => expect(view.getByTestId('gg-diff-side').textContent).toBe('unstaged'));
    expect(requests.map((r) => r.staged)).toEqual([true, false]);
    expect(section('staged').getByTestId('gg-file-row-a.ts').className).not.toContain('selected');
    expect(section('unstaged').getByTestId('gg-file-row-a.ts').className).toContain('selected');
  });

  it('stages and unstages files, and keeps the moved file open', async () => {
    const state: Parameters<typeof openTab>[0] = {
      files: [change('a.ts', { staged: false }), change('b.ts', { staged: false })],
      onAction: ({ kind, filePaths }) => {
        state.files = state.files.map((f) =>
          filePaths?.includes(f.newPath) ? { ...f, staged: kind === 'stage-files' } : f
        );
      }
    };
    const { view, actions, section } = await openTab(state);
    fireEvent.click(section('unstaged').getByTestId('gg-file-row-b.ts'));
    fireEvent.click(within(section('unstaged').getByTestId('gg-file-row-b.ts')).getByText('Stage'));
    await waitFor(() => expect(section('staged').getByTestId('gg-file-row-b.ts').className).toContain('selected'));
    expect(view.getByTestId('gg-diff-side').textContent).toBe('staged');
    fireEvent.click(view.getByText('Stage all'));
    await view.findByText('Staged (2)');
    fireEvent.click(view.getByText('Unstage all'));
    await view.findByText('Changes (2)');
    fireEvent.click(view.getByText('Stage all'));
    await view.findByText('Staged (2)');
    fireEvent.click(within(section('staged').getByTestId('gg-file-row-a.ts')).getByText('Unstage'));
    await view.findByText('Staged (1)');
    expect(actions).toEqual([
      { kind: 'stage-files', filePaths: ['b.ts'] },
      { kind: 'stage-files', filePaths: ['a.ts'] },
      { kind: 'unstage-files', filePaths: ['a.ts', 'b.ts'] },
      { kind: 'stage-files', filePaths: ['a.ts', 'b.ts'] },
      { kind: 'unstage-files', filePaths: ['a.ts'] }
    ]);
  });

  it('asks before discarding, and says when a file will be deleted', async () => {
    const { view, actions, section } = await openTab({ files: [change('a.ts', { staged: false }), UNTRACKED] });
    const discard = (path: string) =>
      fireEvent.click(within(section('unstaged').getByTestId(`gg-file-row-${path}`)).getByText('Discard…'));
    discard('a.ts');
    expect(view.getByText(/Staged changes are kept/)).toBeTruthy();
    fireEvent.click(view.getByText('Cancel'));
    expect(actions).toEqual([]);
    discard('new.ts');
    expect(view.getByText(/This deletes new.ts/)).toBeTruthy();
    fireEvent.click(view.getByTestId('gg-confirm-action'));
    await waitFor(() => expect(actions).toEqual([{ kind: 'discard-files', filePaths: ['new.ts'] }]));
  });

  it('commits what is staged, and keeps the message when that fails', async () => {
    let fails = true;
    const state: Parameters<typeof openTab>[0] = {
      files: PARTLY,
      onAction: () => {
        if (fails) throw new Error('hook declined');
        state.files = [PARTLY[1]];
      }
    };
    const { view, actions, message, commitButton } = await openTab(state);
    expect(commitButton().disabled).toBe(true);
    fireEvent.keyDown(message(), { key: 'Enter', ctrlKey: true });
    expect(actions).toEqual([]);
    fireEvent.change(message(), { target: { value: 'Subject\n\nBody' } });
    expect(commitButton().textContent).toBe('Commit 1 staged');
    fireEvent.click(commitButton());
    await view.findByText('hook declined');
    await waitFor(() => expect(commitButton().disabled).toBe(false));
    expect(message().value).toBe('Subject\n\nBody');
    fails = false;
    fireEvent.keyDown(message(), { key: 'Enter', ctrlKey: true });
    await waitFor(() => expect(message().value).toBe(''));
    expect(actions[1]).toEqual({ kind: 'commit-staged', message: 'Subject\n\nBody', amend: false });
    expect(view.queryByText('hook declined')).toBeNull();
  });

  it('commits everything when nothing is staged, then closes the changes', async () => {
    const state: Parameters<typeof openTab>[0] = {
      files: [change('a.ts', { staged: false }), UNTRACKED],
      onAction: () => { state.files = []; }
    };
    const { view, actions, message, commitButton } = await openTab(state);
    fireEvent.change(message(), { target: { value: 'all' } });
    expect(commitButton().textContent).toBe('Commit all (2)');
    fireEvent.click(commitButton());
    await waitFor(() => expect(view.queryByTestId('gg-commit-box')).toBeNull());
    expect(actions).toEqual([{ kind: 'commit-uncommitted', message: 'all' }]);
  });

  it('amends with the last message and never adds unstaged files', async () => {
    const { view, actions, message, commitButton } = await openTab({ files: [UNTRACKED] });
    const amend = view.getByLabelText('Amend last commit');
    fireEvent.click(amend);
    await waitFor(() => expect(message().value).toBe('Last subject\n\nLast body'));
    fireEvent.click(amend);
    expect(message().value).toBe('');
    fireEvent.click(amend);
    await waitFor(() => expect(message().value).not.toBe(''));
    fireEvent.click(commitButton());
    await waitFor(() => expect(actions).toEqual([
      { kind: 'commit-staged', message: 'Last subject\n\nLast body', amend: true }
    ]));
  });

  it('keeps the draft while another commit is shown, and arrow keys stay in the message', async () => {
    const { view, message } = await openTab({ files: PARTLY });
    fireEvent.change(message(), { target: { value: 'draft' } });
    fireEvent.keyDown(message(), { key: 'ArrowDown' });
    expect(message().value).toBe('draft');
    fireEvent.click(view.getByText('Last subject'));
    await waitFor(() => expect(view.queryByTestId('gg-commit-box')).toBeNull());
    expect(view.queryByTestId('gg-files-staged')).toBeNull();
    fireEvent.click(view.getByText('Uncommitted Changes'));
    await view.findByTestId('gg-commit-box');
    expect(message().value).toBe('draft');
  });

  it.each([
    [{ kind: 'rebase', conflictedFiles: [] }, /A rebase is in progress/],
    [{ kind: null, conflictedFiles: ['a.ts'] }, /Resolve the conflicted files/]
  ] as Array<[OperationState, RegExp]>)('replaces the commit box while %j', async (operation, hint) => {
    const { view, section } = await openTab({ files: [change('a.ts', { conflicted: true })], operation });
    expect(view.getByTestId('gg-commit-box').textContent).toMatch(hint);
    expect(view.queryByLabelText('Commit message')).toBeNull();
    const row = within(section('conflicts').getByTestId('gg-file-row-a.ts'));
    expect(row.getByText('Mark resolved')).toBeTruthy();
    expect(row.queryByText('Stage')).toBeNull();
  });
});

describe('useCommitDraft', () => {
  const notifier = { attempt: (task: () => Promise<void>) => task() } as Notifier;
  const lastCommit = () => Promise.resolve({ details: { subject: 'old', body: '' } });

  it('does not replace a message the user has written', async () => {
    const callRepo = vi.fn(lastCommit) as unknown as RepoCall;
    const { result } = renderHook(() => useCommitDraft(callRepo, async () => true, notifier));
    act(() => result.current.setMessage('mine'));
    await act(() => result.current.changeAmend(true));
    await act(() => result.current.changeAmend(false));
    expect(result.current.message).toBe('mine');
    expect(callRepo).not.toHaveBeenCalled();
  });

  it('starts empty in another repository, ignoring answers for the previous one', async () => {
    let answer!: (value: unknown) => void;
    const slow = (() => new Promise((resolve) => { answer = resolve; })) as RepoCall;
    const other = lastCommit as unknown as RepoCall;
    const { result, rerender } = renderHook(({ callRepo }) => useCommitDraft(callRepo, async () => true, notifier), {
      initialProps: { callRepo: slow }
    });
    let pending!: Promise<void>;
    act(() => { pending = result.current.changeAmend(true); });
    rerender({ callRepo: other });
    act(() => result.current.setMessage('new repo'));
    await act(async () => { answer({ details: { subject: 'old', body: '' } }); await pending; });
    expect(result.current).toMatchObject({ message: 'new repo', amend: false });
  });
});
