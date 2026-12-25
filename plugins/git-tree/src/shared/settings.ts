import { MAX_GRAPH_COMMITS } from '../server/types.js';
import type {
  GitGraphColumnWidths,
  GitGraphGlobalSettings,
  RepoSettings
} from '../server/types.js';

/**
 * The only definition of Git Tree's settings: defaults, limits, and normalization of stored or
 * user-supplied values. Shared by the server and the UI, so it must stay free of Node imports.
 */

export const DEFAULT_COLUMN_WIDTHS: GitGraphColumnWidths = {
  date: 125,
  author: 130,
  commit: 74
};

export type ColumnName = 'description' | 'date' | 'author' | 'commit';

/** Smallest and largest width each column can be dragged or saved to. */
export const COLUMN_WIDTH_LIMITS: Record<ColumnName, { min: number; max: number }> = {
  description: { min: 150, max: 1200 },
  date: { min: 60, max: 500 },
  author: { min: 60, max: 500 },
  commit: { min: 50, max: 500 }
};

export const SETTING_LIMITS = {
  initialLoadCommits: { min: 25, max: MAX_GRAPH_COMMITS },
  loadMoreCommits: { min: 25, max: 1000 },
  /** Commits in one page of a file's history or of search results. */
  listedCommits: { min: 1, max: 1000 },
  maxDepthOfRepoSearch: { min: 0, max: 5 }
};

export const DEFAULT_GRAPH_COLORS = [
  '#0085d9',
  '#d9008f',
  '#00d90a',
  '#d98500',
  '#a300d9',
  '#ff0000',
  '#00d9cc',
  '#e138e8',
  '#85d900',
  '#dc5b23',
  '#6f24d6',
  '#ffcc00'
];

export const DEFAULT_GLOBAL_SETTINGS: GitGraphGlobalSettings = {
  graphStyle: 'rounded',
  initialLoadCommits: 300,
  loadMoreCommits: 100,
  muteNonAncestors: false,
  muteMergeCommits: true,
  commitDetailsLocation: 'docked',
  fileViewType: 'tree',
  compactFolders: true,
  diffViewMode: 'unified',
  maxDepthOfRepoSearch: 2,
  dateType: 'author',
  dateFormat: 'relative',
  fetchAndPrune: false,
  fetchAndPruneTags: false,
  signCommits: false,
  signTags: false,
  useMailmap: true,
  autoRefresh: true,
  graphColors: DEFAULT_GRAPH_COLORS,
  columnWidths: DEFAULT_COLUMN_WIDTHS
};

export const DEFAULT_REPO_SETTINGS: RepoSettings = {
  selectedBranches: [],
  showRemoteBranches: true,
  showStashes: true,
  showTags: true,
  showUncommittedChanges: true,
  showUntrackedFiles: true,
  onlyFollowFirstParent: false,
  commitOrdering: 'date',
  issueLinkingRules: [],
  pullRequestConfig: {
    provider: 'github',
    remoteName: 'origin',
    targetBranch: 'main'
  }
};

export function clamp(value: number, limits: { min: number; max: number }): number {
  return Math.max(limits.min, Math.min(limits.max, value));
}

/** Validates stored column widths; an absent `description` means that column auto-fits. */
export function normalizeColumnWidths(value: unknown): GitGraphColumnWidths {
  const raw = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  const read = (column: ColumnName): number | undefined => {
    const width = raw[column];
    return typeof width === 'number' && Number.isFinite(width)
      ? clamp(Math.round(width), COLUMN_WIDTH_LIMITS[column])
      : undefined;
  };
  const description = read('description');
  return {
    ...(description !== undefined ? { description } : {}),
    date: read('date') ?? DEFAULT_COLUMN_WIDTHS.date,
    author: read('author') ?? DEFAULT_COLUMN_WIDTHS.author,
    commit: read('commit') ?? DEFAULT_COLUMN_WIDTHS.commit
  };
}

/** Returns complete, valid settings: wrong types become defaults, out-of-range numbers are clamped. */
export function normalizeGlobalSettings(raw: Record<string, unknown>): GitGraphGlobalSettings {
  const defaults = DEFAULT_GLOBAL_SETTINGS;
  const flag = <K extends keyof GitGraphGlobalSettings>(key: K): boolean =>
    typeof raw[key] === 'boolean' ? (raw[key] as boolean) : (defaults[key] as boolean);
  const count = (key: Exclude<keyof typeof SETTING_LIMITS, 'listedCommits'>): number => {
    const value = raw[key];
    return typeof value === 'number' && Number.isFinite(value)
      ? clamp(value, SETTING_LIMITS[key])
      : defaults[key];
  };
  const choice = <T extends string>(key: keyof GitGraphGlobalSettings, options: readonly T[]): T =>
    options.includes(raw[key] as T) ? (raw[key] as T) : (defaults[key] as T);

  return {
    graphStyle: choice('graphStyle', ['rounded', 'angular']),
    initialLoadCommits: count('initialLoadCommits'),
    loadMoreCommits: count('loadMoreCommits'),
    muteNonAncestors: flag('muteNonAncestors'),
    muteMergeCommits: flag('muteMergeCommits'),
    commitDetailsLocation: choice('commitDetailsLocation', ['docked', 'inline']),
    fileViewType: choice('fileViewType', ['tree', 'list']),
    compactFolders: flag('compactFolders'),
    diffViewMode: choice('diffViewMode', ['unified', 'split']),
    maxDepthOfRepoSearch: count('maxDepthOfRepoSearch'),
    dateType: choice('dateType', ['author', 'commit']),
    dateFormat: choice('dateFormat', ['relative', 'iso', 'datetime']),
    fetchAndPrune: flag('fetchAndPrune'),
    fetchAndPruneTags: flag('fetchAndPruneTags'),
    signCommits: flag('signCommits'),
    signTags: flag('signTags'),
    useMailmap: flag('useMailmap'),
    autoRefresh: flag('autoRefresh'),
    graphColors:
      Array.isArray(raw.graphColors) && raw.graphColors.length > 0
        ? (raw.graphColors as string[])
        : defaults.graphColors,
    columnWidths: normalizeColumnWidths(raw.columnWidths)
  };
}

/** Fills gaps in stored repository settings with defaults. */
export function normalizeRepoSettings(
  stored: Partial<RepoSettings> | null | undefined
): RepoSettings {
  const raw = stored && typeof stored === 'object' ? stored : {};
  return {
    ...DEFAULT_REPO_SETTINGS,
    ...raw,
    selectedBranches: Array.isArray(raw.selectedBranches) ? raw.selectedBranches : [],
    issueLinkingRules: Array.isArray(raw.issueLinkingRules) ? raw.issueLinkingRules : [],
    pullRequestConfig: {
      ...DEFAULT_REPO_SETTINGS.pullRequestConfig,
      ...(raw.pullRequestConfig ?? {})
    }
  };
}
