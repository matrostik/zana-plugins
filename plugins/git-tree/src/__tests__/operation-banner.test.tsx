// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { loadPluginApp, renderSlot } from '@zana-ai/zcc-plugin-sdk/testing/app';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { OperationBanner } from '../app/components/OperationBanner.js';
import type { OperationState } from '../server/types.js';
import { DEFAULT_GLOBAL_SETTINGS, DEFAULT_REPO_SETTINGS } from '../shared/settings.js';

afterEach(() => cleanup());

function setup(state: OperationState | null) {
  const props = { onRunAction: vi.fn(), onOpenDialog: vi.fn(), onShowFiles: vi.fn(), onAskAgent: vi.fn() };
  render(<OperationBanner state={state} {...props} />);
  return props;
}
const button = (name: string | RegExp) => screen.queryByRole('button', { name }) as HTMLButtonElement | null;

describe('OperationBanner', () => {
  it('is absent when nothing is stopped', () => {
    setup(null);
    expect(screen.queryByTestId('gg-operation-banner')).toBeNull();
  });

  it('blocks Continue while files conflict and offers no Skip for a merge', () => {
    const props = setup({ kind: 'merge', conflictedFiles: ['a', 'b'] });
    expect(button('Continue')!.disabled).toBe(true);
    expect(button(/Skip/)).toBeNull();
    fireEvent.click(button('2 conflicted files')!);
    fireEvent.click(button(/Ask agent/)!);
    expect(props.onShowFiles).toHaveBeenCalledTimes(1);
    expect(props.onAskAgent).toHaveBeenCalledTimes(1);
  });

  it('continues when resolved, and confirms before skipping or aborting', () => {
    const props = setup({ kind: 'rebase', conflictedFiles: [] });
    expect(button(/Ask agent/)).toBeNull();
    fireEvent.click(button('Continue')!);
    expect(props.onRunAction.mock.calls).toEqual([[{ kind: 'operation-continue', operation: 'rebase' }]]);
    fireEvent.click(button(/Skip/)!);
    fireEvent.click(button(/Abort/)!);
    expect(props.onRunAction).toHaveBeenCalledTimes(1);
    expect(props.onOpenDialog.mock.calls.map(([d]) => [d.kind, d.action])).toEqual([
      ['confirm-action', { kind: 'operation-skip', operation: 'rebase' }],
      ['confirm-action', { kind: 'operation-abort', operation: 'rebase' }]
    ]);
  });

  it('offers only the files and the agent when there is no operation', () => {
    setup({ kind: null, conflictedFiles: ['a'] });
    expect(screen.getByText('Unresolved conflicts')).toBeTruthy();
    expect(button('1 conflicted file')).not.toBeNull();
    expect(button('Continue')).toBeNull();
    expect(button(/Abort/)).toBeNull();
  });
});

describe('conflicts in the project tab', () => {
  it('opens the conflicted files, marks one resolved, and then allows Continue', async () => {
    let conflicted = true;
    const actions: unknown[] = [];
    const repo = { relPath: '', label: 'P', currentBranch: 'main', headHash: null, isWorktree: false };
    const app = await loadPluginApp(() => import('../../app.tsx'), 'git-tree');
    const rpc = {
      discoverRepos: () => ({ repos: [repo] }),
      loadGraph: () => ({
        repo, commits: [{
          hash: '*', abbreviatedHash: '*', parents: [], subject: 'Uncommitted Changes (1)', refs: [], isUncommitted: true,
          authorName: '', authorEmail: '', authorDate: 1, committerName: '', committerEmail: '', commitDate: 1
        }],
        hasMore: false, branches: ['main'], remoteBranches: [], tags: [], stashes: [], headHash: null, currentBranch: 'main',
        uncommittedCount: 1, remotes: [], repoSettings: DEFAULT_REPO_SETTINGS, globalSettings: DEFAULT_GLOBAL_SETTINGS,
        operation: { kind: 'merge', conflictedFiles: conflicted ? ['a.ts'] : [] }
      }),
      getCommitDetails: () => ({
        codeReview: null,
        details: {
          hash: '*', abbreviatedHash: '*', parents: [], subject: '', body: '', authorName: '', authorEmail: '', authorDate: 1,
          committerName: '', committerEmail: '', commitDate: 1,
          fileChanges: [{ oldPath: 'a.ts', newPath: 'a.ts', status: 'M', additions: 1, deletions: 1, ...(conflicted ? { conflicted } : { staged: true }) }]
        }
      }),
      getFileDiff: () => ({ filePath: 'a.ts', oldPath: 'a.ts', isBinary: false, hunks: [], rawDiff: '' }),
      getFileContent: () => ({ filePath: 'a.ts', commitHash: '*', content: '', isBinary: false }),
      runGitAction: (args: { action: unknown }) => {
        actions.push(args.action);
        conflicted = false;
        return { ok: true };
      }
    };
    const view = renderSlot(app.projectTabs[0], { pluginId: 'git-tree', projectId: 'p' }, {
      context: { projectId: 'p' },
      rpc
    } as never);
    fireEvent.click(await view.findByText('1 conflicted file'));
    const row = await view.findByTestId('gg-file-row-a.ts');
    expect(row.textContent).toContain('(conflict)');
    fireEvent.click(within(row).getByText('Mark resolved'));
    await waitFor(() => expect((view.getByText('Continue') as HTMLButtonElement).disabled).toBe(false));
    await waitFor(() => expect(view.queryByText('Mark resolved')).toBeNull());
    expect(actions).toEqual([{ kind: 'mark-resolved', filePath: 'a.ts' }]);
  });
});
