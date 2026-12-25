import { describe, expect, it } from 'vitest';
import {
  DEFAULT_GLOBAL_SETTINGS,
  DEFAULT_REPO_SETTINGS,
  normalizeColumnWidths,
  normalizeGlobalSettings,
  normalizeRepoSettings
} from '../shared/settings.js';

describe('normalizeGlobalSettings', () => {
  it('returns the defaults for empty input', () => {
    expect(normalizeGlobalSettings({})).toEqual(DEFAULT_GLOBAL_SETTINGS);
  });

  it('replaces non-finite numbers and clamps the rest', () => {
    const settings = normalizeGlobalSettings({ initialLoadCommits: Number.NaN, loadMoreCommits: 1, maxDepthOfRepoSearch: 99 });
    expect(settings.initialLoadCommits).toBe(300);
    expect(settings.loadMoreCommits).toBe(25);
    expect(settings.maxDepthOfRepoSearch).toBe(5);
  });
});

describe('normalizeColumnWidths', () => {
  it('uses defaults for missing or invalid widths and omits an unset description', () => {
    expect(normalizeColumnWidths(null)).toEqual({ date: 125, author: 130, commit: 74 });
    expect(normalizeColumnWidths({ description: 10, date: 'x', author: 9999 })).toEqual({
      description: 150,
      date: 125,
      author: 500,
      commit: 74
    });
  });
});

describe('normalizeRepoSettings', () => {
  it('fills gaps without sharing the default nested objects', () => {
    const settings = normalizeRepoSettings(undefined);
    expect(settings).toEqual(DEFAULT_REPO_SETTINGS);
    expect(settings.pullRequestConfig).not.toBe(DEFAULT_REPO_SETTINGS.pullRequestConfig);
  });

  it('keeps stored values and repairs malformed lists', () => {
    const settings = normalizeRepoSettings({ showTags: false, selectedBranches: 'main' as never, pullRequestConfig: { targetBranch: 'dev' } as never });
    expect(settings.showTags).toBe(false);
    expect(settings.selectedBranches).toEqual([]);
    expect(settings.pullRequestConfig).toEqual({ provider: 'github', remoteName: 'origin', targetBranch: 'dev' });
  });
});
