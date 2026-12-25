// @vitest-environment jsdom
import { loadPluginApp, renderSlot } from '@zana-ai/zcc-plugin-sdk/testing/app';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BlameView } from '../app/components/BlameView.js';
import type { FileBlame, GitFileChange } from '../server/types.js';
import { DEFAULT_GLOBAL_SETTINGS, DEFAULT_REPO_SETTINGS } from '../shared/settings.js';

afterEach(() => cleanup());

const node = (hash: string, subject: string) => ({
  hash, abbreviatedHash: hash, parents: [], subject, refs: [], isUncommitted: hash === '*',
  authorName: 'Ann', authorEmail: '', authorDate: 1, committerName: '', committerEmail: '', commitDate: 1
});
const change = (newPath: string, extra: Partial<GitFileChange> = {}): GitFileChange => ({
  oldPath: newPath, newPath, status: 'M', additions: 1, deletions: 0, ...extra
});
const FILES: Record<string, GitFileChange[]> = {
  '*': [change('new.ts', { oldPath: 'old.ts', status: 'R', staged: true })],
  aaa: [change('first.ts'), change('b.ts')],
  far: [change('z.ts'), change('lib/b.ts')]
};

async function openTab(options: { inline?: boolean; hasMore?: boolean; fail?: boolean } = {}) {
  const calls: Array<{ method: string } & Record<string, unknown>> = [];
  const repo = { relPath: '', label: 'P', currentBranch: 'main', headHash: 'aaa', isWorktree: false };
  const record = <T,>(method: string, reply: (args: Record<string, unknown>) => T) => (args: Record<string, unknown>) => {
    calls.push({ method, ...args });
    if (options.fail) throw new Error('git is broken');
    return reply(args);
  };
  const app = await loadPluginApp(() => import('../../app.tsx'), 'git-tree');
  const view = renderSlot(app.projectTabs[0], { pluginId: 'git-tree', projectId: 'p' }, {
    context: { projectId: 'p' },
    rpc: {
      discoverRepos: () => ({ repos: [repo] }),
      loadGraph: () => ({
        repo, commits: [node('*', 'Uncommitted Changes'), node('aaa', 'Loaded commit')], hasMore: false, branches: ['main'],
        remoteBranches: [], tags: [], stashes: [], headHash: 'aaa', currentBranch: 'main', uncommittedCount: 1, remotes: [],
        repoSettings: DEFAULT_REPO_SETTINGS, operation: null,
        globalSettings: { ...DEFAULT_GLOBAL_SETTINGS, fileViewType: 'list', commitDetailsLocation: options.inline ? 'inline' : 'docked' }
      }),
      getCommitDetails: ({ commitHash }: { commitHash: string }) => ({
        codeReview: null, details: { ...node(commitHash, 'x'), body: '', fileChanges: FILES[commitHash] }
      }),
      getFileDiff: ({ filePath }: { filePath: string }) => ({ filePath, commitHash: '', isBinary: false, hunks: [], rawDiff: '' }),
      getFileContent: () => ({ filePath: '', commitHash: '', content: '', isBinary: false }),
      getFileHistory: record('getFileHistory', () => ({
        hasMore: Boolean(options.hasMore),
        entries: [
          { commit: node('aaa', 'Rename commit'), filePath: 'b.ts', oldPath: 'lib/b.ts', status: 'R' },
          { commit: node('far', 'Old commit'), filePath: 'lib/b.ts', oldPath: 'lib/b.ts', status: 'A' }
        ]
      })),
      searchCommits: record('searchCommits', ({ query }) => ({
        hasMore: false, commits: query === 'none' ? [] : [node('far', 'Found commit')]
      })),
      getBlame: record('getBlame', () => ({
        isBinary: false,
        ranges: [{ commit: { hash: 'far', abbreviatedHash: 'far', authorName: 'Ann', authorDate: 1, subject: 's' }, filePath: 'lib/b.ts', startLine: 1, lines: ['x'] }]
      }))
    }
  } as never);
  await view.findByText('Loaded commit');
  const list = () => within(view.getByTestId('gg-commit-list'));
  const openFile = () => view.getByTestId('gg-diff-viewer').querySelector('.gg-diff-toolbar span')?.textContent;
  return { view, calls, list, openFile };
}

describe('file history', () => {
  it('stays open while its commits are shown with the file, even ones the graph has not loaded', async () => {
    const { view, calls, list, openFile } = await openTab({ hasMore: true });
    fireEvent.click(view.getByText('Loaded commit'));
    fireEvent.click(await view.findByTestId('gg-file-row-b.ts'));
    fireEvent.click(view.getByTestId('gg-file-history-btn'));
    fireEvent.click(await list().findByText('Old commit'));
    await waitFor(() => expect(openFile()).toBe('lib/b.ts'));
    expect(view.getByText('Commit far')).toBeTruthy();
    expect(list().getByText('lib/b.ts → b.ts')).toBeTruthy();
    expect(list().getByText('Old commit').closest('button')?.className).toContain('selected');

    fireEvent.click(list().getByText('Rename commit'));
    await waitFor(() => expect(openFile()).toBe('b.ts'));
    // The same commit again, with another file open.
    fireEvent.click(view.getByTestId('gg-file-row-first.ts'));
    await waitFor(() => expect(openFile()).toBe('first.ts'));
    fireEvent.click(list().getByText('Rename commit'));
    await waitFor(() => expect(openFile()).toBe('b.ts'));

    fireEvent.click(list().getByText('Show more'));
    await waitFor(() => expect(calls).toHaveLength(2));
    expect(calls).toMatchObject([
      { commitHash: 'aaa', filePath: 'b.ts', maxCommits: 100 },
      { commitHash: 'aaa', filePath: 'b.ts', maxCommits: 102 }
    ]);
  });

  it('uses the old name of a rename that is not committed, and shows a failure in the panel', async () => {
    const { view, calls, list } = await openTab({ fail: true });
    fireEvent.click(view.getByText('Uncommitted Changes'));
    await waitFor(() => expect(view.getByTestId('gg-file-history-btn')).toBeTruthy());
    fireEvent.click(view.getByTestId('gg-file-history-btn'));
    expect((await list().findByRole('alert')).textContent).toBe('git is broken');
    expect(calls[0]).toMatchObject({ commitHash: '*', filePath: 'old.ts' });
    fireEvent.click(list().getByLabelText('Close File History'));
    expect(view.queryByTestId('gg-commit-list')).toBeNull();
  });
});

describe('search in all commits', () => {
  it('continues a search from the find widget and opens a commit that is not loaded', async () => {
    const { view, calls, list } = await openTab({ inline: true });
    fireEvent.click(view.getByTestId('gg-find-btn'));
    fireEvent.change(view.getByTestId('gg-find-input'), { target: { value: 'timeout' } });
    fireEvent.click(view.getByTestId('gg-search-all-btn'));
    fireEvent.click(await list().findByText('Found commit'));
    // Inline details need a row in the graph, so these are docked.
    await view.findByText('Commit far');

    const input = list().getByLabelText('Search all commits') as HTMLInputElement;
    expect(input.value).toBe('timeout');
    fireEvent.change(list().getByLabelText('Search in'), { target: { value: 'code' } });
    fireEvent.change(input, { target: { value: 'none' } });
    fireEvent.submit(input);
    await list().findByText('No commits found.');
    expect(calls.map((c) => [c.query, c.field])).toEqual([['timeout', 'message'], ['timeout', 'code'], ['none', 'code']]);

    fireEvent.keyDown(input, { key: 'Escape' });
    expect(view.queryByTestId('gg-commit-list')).toBeNull();
    expect(view.getByText('Commit far')).toBeTruthy();
  });

  it('explains itself before the first search', async () => {
    const { view, calls, list } = await openTab();
    fireEvent.click(view.getByTestId('gg-find-btn'));
    fireEvent.click(view.getByTestId('gg-search-all-btn'));
    await list().findByText(/Searches every branch and tag/);
    expect(calls).toEqual([]);
  });
});

describe('blame', () => {
  it('opens the commit behind a line, with the file under its old name', async () => {
    const { view, calls, openFile } = await openTab();
    fireEvent.click(view.getByText('Loaded commit'));
    fireEvent.click(await view.findByTestId('gg-file-row-b.ts'));
    fireEvent.click(view.getByTestId('gg-view-blame-btn'));
    fireEvent.click(await view.findByText(/^far Ann/));
    await waitFor(() => expect(openFile()).toBe('lib/b.ts'));
    expect(calls).toMatchObject([{ method: 'getBlame', commitHash: 'aaa', filePath: 'b.ts' }]);
    expect(view.getByTestId('gg-view-diff-btn').className).toContain('gg-btn-active');
  });

  it('shows uncommitted lines, special cases and errors, and keeps its lines while refreshing', async () => {
    const reply = (blame: FileBlame) => vi.fn(async () => blame);
    const show = (loadBlame: () => Promise<FileBlame>, version = 1) => (
      <BlameView filePath="a" loadBlame={loadBlame} version={version} dateFormat="iso" onOpenCommit={vi.fn()} />
    );
    const lines = reply({ isBinary: false, ranges: [{ commit: null, filePath: 'a', startLine: 4, lines: ['x', ''] }] });
    const { rerender } = render(show(lines));
    expect(await screen.findByText('Not committed yet')).toBeTruthy();
    expect(screen.getByText('5')).toBeTruthy();
    rerender(show(lines, 2));
    expect(screen.queryByText('Loading blame…')).toBeNull();
    await waitFor(() => expect(lines).toHaveBeenCalledTimes(2));

    rerender(show(reply({ isBinary: true, ranges: [] })));
    expect(screen.getByText('Loading blame…')).toBeTruthy();
    await screen.findByText(/Binary file/);
    rerender(show(reply({ isBinary: false, ranges: [] })));
    await screen.findByText('This file is empty.');
    rerender(show(async () => { throw new Error('no such path'); }));
    await screen.findByText('Blame is not available: no such path');
  });
});
