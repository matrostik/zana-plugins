import type { ZccPluginApi } from '@zana-ai/zcc-plugin-sdk/server';
import {
  DEFAULT_GLOBAL_SETTINGS,
  SETTING_LIMITS,
  normalizeGlobalSettings
} from '../shared/settings.js';
import type { GitGraphGlobalSettings } from './types.js';

type SettingsSchema = Parameters<ZccPluginApi['settings']['define']>[0];

const OVERRIDE_KEY = 'global-settings-override';

/** Fields shown on the host's plugin settings page. */
const SETTINGS_SCHEMA: SettingsSchema = {
  graphStyle: {
    type: 'select',
    label: 'Graph style',
    description: 'Render branch and merge lines with rounded curves or angular segments.',
    options: ['rounded', 'angular'],
    default: DEFAULT_GLOBAL_SETTINGS.graphStyle
  },
  initialLoadCommits: {
    type: 'number',
    label: 'Initial commits to load',
    description: 'Number of commits loaded initially when opening Git Graph.',
    default: DEFAULT_GLOBAL_SETTINGS.initialLoadCommits,
    ...SETTING_LIMITS.initialLoadCommits
  },
  loadMoreCommits: {
    type: 'number',
    label: 'Load more batch size',
    description: 'Additional commits loaded when clicking Load More Commits.',
    default: DEFAULT_GLOBAL_SETTINGS.loadMoreCommits,
    ...SETTING_LIMITS.loadMoreCommits
  },
  commitDetailsLocation: {
    type: 'select',
    label: 'Commit Details view location',
    description: 'Render Commit Details in a docked split inspector or inline below the selected commit row.',
    options: ['docked', 'inline'],
    default: DEFAULT_GLOBAL_SETTINGS.commitDetailsLocation
  },
  fileViewType: {
    type: 'select',
    label: 'Default File View type',
    description: 'Display changed files as a hierarchical File Tree or flat File List.',
    options: ['tree', 'list'],
    default: DEFAULT_GLOBAL_SETTINGS.fileViewType
  },
  compactFolders: {
    type: 'boolean',
    label: 'Compact folders in File Tree',
    description: 'Compress single-child folders into a single combined folder path.',
    default: DEFAULT_GLOBAL_SETTINGS.compactFolders
  },
  diffViewMode: {
    type: 'select',
    label: 'Default Diff viewer layout',
    description: 'Show file diffs in unified or side-by-side split mode.',
    options: ['unified', 'split'],
    default: DEFAULT_GLOBAL_SETTINGS.diffViewMode
  },
  muteNonAncestors: {
    type: 'boolean',
    label: 'Mute commits that are not ancestors of HEAD',
    description: 'Render commits outside the checked-out branch ancestry with muted text.',
    default: DEFAULT_GLOBAL_SETTINGS.muteNonAncestors
  },
  muteMergeCommits: {
    type: 'boolean',
    label: 'Mute merge commits',
    description: 'Display merge commits with a slightly muted text color.',
    default: DEFAULT_GLOBAL_SETTINGS.muteMergeCommits
  },
  dateType: {
    type: 'select',
    label: 'Date column type',
    description: 'Display either author date or commit date in the Date column.',
    options: ['author', 'commit'],
    default: DEFAULT_GLOBAL_SETTINGS.dateType
  },
  dateFormat: {
    type: 'select',
    label: 'Date column format',
    description: 'Format timestamps as relative age, ISO date, or full date & time.',
    options: ['relative', 'iso', 'datetime'],
    default: DEFAULT_GLOBAL_SETTINGS.dateFormat
  },
  maxDepthOfRepoSearch: {
    type: 'number',
    label: 'Max depth of repository search',
    description: 'Maximum depth of subfolders to scan when discovering nested repositories in a project.',
    default: DEFAULT_GLOBAL_SETTINGS.maxDepthOfRepoSearch,
    ...SETTING_LIMITS.maxDepthOfRepoSearch
  },
  fetchAndPrune: {
    type: 'boolean',
    label: 'Fetch and prune remotes by default',
    description: 'Automatically pass --prune when fetching from remotes.',
    default: DEFAULT_GLOBAL_SETTINGS.fetchAndPrune
  },
  fetchAndPruneTags: {
    type: 'boolean',
    label: 'Fetch and prune tags by default',
    description: 'Automatically pass --prune-tags when fetching from remotes.',
    default: DEFAULT_GLOBAL_SETTINGS.fetchAndPruneTags
  },
  signCommits: {
    type: 'boolean',
    label: 'Sign commits (GPG / X.509)',
    description: 'Pass -S when creating commits, including cherry-picks and reverts.',
    default: DEFAULT_GLOBAL_SETTINGS.signCommits
  },
  signTags: {
    type: 'boolean',
    label: 'Sign tags (GPG / X.509)',
    description: 'Pass -s when creating tags.',
    default: DEFAULT_GLOBAL_SETTINGS.signTags
  },
  useMailmap: {
    type: 'boolean',
    label: 'Respect .mailmap',
    description: 'Use .mailmap when resolving author and committer names and emails.',
    default: DEFAULT_GLOBAL_SETTINGS.useMailmap
  },
  autoRefresh: {
    type: 'boolean',
    label: 'Refresh automatically',
    description: 'Check for changes made outside Git Tree every few seconds while it is visible.',
    default: DEFAULT_GLOBAL_SETTINGS.autoRefresh
  }
};

export interface GlobalSettingsStore {
  read(): Promise<GitGraphGlobalSettings>;
  update(patch: Partial<GitGraphGlobalSettings>): Promise<GitGraphGlobalSettings>;
}

/**
 * Combines the host's settings page with changes made inside Git Tree itself.
 * A value changed inside Git Tree takes precedence over the settings page.
 */
export function createGlobalSettingsStore(zcc: ZccPluginApi): GlobalSettingsStore {
  const hostSettings = zcc.settings.define(SETTINGS_SCHEMA);
  const readOverride = async () =>
    (await zcc.storage.kv.get<Partial<GitGraphGlobalSettings>>(OVERRIDE_KEY)) ?? {};

  const read = async () =>
    normalizeGlobalSettings({ ...(await hostSettings.get()), ...(await readOverride()) });

  return {
    read,
    async update(patch) {
      await zcc.storage.kv.set(OVERRIDE_KEY, { ...(await readOverride()), ...patch });
      return read();
    }
  };
}
