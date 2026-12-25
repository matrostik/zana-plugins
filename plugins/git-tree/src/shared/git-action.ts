/**
 * Every repository change Git Tree can make. The UI builds these, and the server parses and runs
 * them, so both sides are checked against the same field names. Must stay free of Node imports.
 */
export type GitAction =
  | { kind: 'init'; initialBranch?: string }
  // Branches
  | { kind: 'checkout-branch'; branchName: string; createAndTrackFrom?: string }
  | { kind: 'create-branch'; branchName: string; startPoint?: string; checkout?: boolean }
  | { kind: 'rename-branch'; oldName: string; newName: string }
  | {
      kind: 'delete-branch';
      branchName: string;
      force?: boolean;
      deleteRemote?: boolean;
      remote?: string;
    }
  | { kind: 'delete-remote-branch'; remote: string; branchName: string }
  | {
      kind: 'merge';
      target: string;
      noFastForward?: boolean;
      squash?: boolean;
      noCommit?: boolean;
    }
  | { kind: 'rebase'; onto: string; autostash?: boolean }
  // Remotes
  | {
      kind: 'push-branch';
      branchName: string;
      remote?: string;
      setUpstream?: boolean;
      forceMode?: PushForceMode;
    }
  | {
      kind: 'pull-branch';
      branchName?: string;
      remote?: string;
      noFastForward?: boolean;
      squash?: boolean;
      /** Leave unset to use the repository's own `pull.rebase` setting. */
      rebase?: boolean;
    }
  | {
      kind: 'fetch';
      /** Leave unset to fetch every remote. */
      remote?: string;
      branch?: string;
      prune?: boolean;
      pruneTags?: boolean;
      force?: boolean;
    }
  | {
      kind: 'fetch-into-local-branch';
      remote: string;
      remoteBranch: string;
      localBranch: string;
      prune?: boolean;
      pruneTags?: boolean;
      force?: boolean;
    }
  | { kind: 'remote-add'; name: string; url: string; fetch?: boolean }
  | { kind: 'remote-edit'; oldName: string; newName?: string; url: string }
  | { kind: 'remote-delete'; name: string }
  | { kind: 'remote-prune'; name: string }
  // Commits
  | { kind: 'checkout-commit'; commitHash: string }
  | {
      kind: 'cherry-pick';
      commitHash: string;
      parentIndex?: number;
      recordOrigin?: boolean;
      noCommit?: boolean;
    }
  | { kind: 'revert-commit'; commitHash: string; parentIndex?: number; noCommit?: boolean }
  | { kind: 'reset-to-commit'; commitHash: string; mode?: ResetMode }
  | { kind: 'drop-commit'; commitHash: string; branch?: string }
  // Tags
  | {
      kind: 'create-tag';
      tagName: string;
      commitHash?: string;
      annotated?: boolean;
      message?: string;
      force?: boolean;
      pushToRemote?: string | null;
    }
  | { kind: 'delete-tag'; tagName: string; deleteFromRemote?: string | null }
  | { kind: 'push-tag'; tagName: string; remote?: string }
  // Choosing what to commit
  | { kind: 'stage-files'; filePaths: string[] }
  | { kind: 'unstage-files'; filePaths: string[] }
  /** Discards unstaged changes only, and deletes the files that are untracked. */
  | { kind: 'discard-files'; filePaths: string[] }
  | { kind: 'commit-staged'; message: string; amend?: boolean }
  // Working tree and stashes
  /** Stages everything, including untracked files, and commits it. */
  | { kind: 'commit-uncommitted'; message: string }
  | { kind: 'reset-uncommitted'; mode?: 'mixed' | 'hard' }
  | { kind: 'clean-untracked'; includeDirectories?: boolean }
  | { kind: 'discard-all' }
  | { kind: 'stash-push'; message?: string; includeUntracked?: boolean }
  | { kind: 'stash-pop'; selector?: string; reinstateIndex?: boolean }
  | { kind: 'stash-apply'; selector?: string; reinstateIndex?: boolean }
  | { kind: 'stash-drop'; selector?: string }
  | { kind: 'stash-branch'; branchName: string; selector?: string }
  // Stopped operations and conflicts
  | { kind: 'operation-continue'; operation: GitOperation }
  | { kind: 'operation-skip'; operation: GitOperation }
  | { kind: 'operation-abort'; operation: GitOperation }
  | { kind: 'mark-resolved'; filePath: string };

/** Operations that can stop half-way, named as their git command. */
export type GitOperation = 'merge' | 'rebase' | 'cherry-pick' | 'revert';

export type ResetMode = 'soft' | 'mixed' | 'hard';
export type PushForceMode = 'none' | 'force-with-lease' | 'force';

export type GitActionKind = GitAction['kind'];
export type GitActionOf<K extends GitActionKind> = Extract<GitAction, { kind: K }>;

/**
 * How to read one field. `text` is required and becomes '' when missing, so the handler that runs
 * the action reports it by name. `paths` is a list of file names, kept exactly as they are because
 * spaces at the ends are part of a name. Everything else is left out when missing or of the wrong type.
 */
type FieldReader = 'text' | 'optional-text' | 'flag' | 'number' | 'paths' | readonly string[];

type FieldReaders = {
  [K in GitActionKind]: Record<Exclude<keyof GitActionOf<K>, 'kind'>, FieldReader>;
};

const OPERATIONS: readonly GitOperation[] = ['merge', 'rebase', 'cherry-pick', 'revert'];

const FIELDS: FieldReaders = {
  init: { initialBranch: 'optional-text' },
  'checkout-branch': { branchName: 'text', createAndTrackFrom: 'optional-text' },
  'create-branch': { branchName: 'text', startPoint: 'optional-text', checkout: 'flag' },
  'rename-branch': { oldName: 'text', newName: 'text' },
  'delete-branch': {
    branchName: 'text',
    force: 'flag',
    deleteRemote: 'flag',
    remote: 'optional-text'
  },
  'delete-remote-branch': { remote: 'text', branchName: 'text' },
  merge: { target: 'text', noFastForward: 'flag', squash: 'flag', noCommit: 'flag' },
  rebase: { onto: 'text', autostash: 'flag' },
  'push-branch': {
    branchName: 'text',
    remote: 'optional-text',
    setUpstream: 'flag',
    forceMode: ['none', 'force-with-lease', 'force']
  },
  'pull-branch': {
    branchName: 'optional-text',
    remote: 'optional-text',
    noFastForward: 'flag',
    squash: 'flag',
    rebase: 'flag'
  },
  fetch: {
    remote: 'optional-text',
    branch: 'optional-text',
    prune: 'flag',
    pruneTags: 'flag',
    force: 'flag'
  },
  'fetch-into-local-branch': {
    remote: 'text',
    remoteBranch: 'text',
    localBranch: 'text',
    prune: 'flag',
    pruneTags: 'flag',
    force: 'flag'
  },
  'remote-add': { name: 'text', url: 'text', fetch: 'flag' },
  'remote-edit': { oldName: 'text', newName: 'optional-text', url: 'text' },
  'remote-delete': { name: 'text' },
  'remote-prune': { name: 'text' },
  'checkout-commit': { commitHash: 'text' },
  'cherry-pick': {
    commitHash: 'text',
    parentIndex: 'number',
    recordOrigin: 'flag',
    noCommit: 'flag'
  },
  'revert-commit': { commitHash: 'text', parentIndex: 'number', noCommit: 'flag' },
  'reset-to-commit': { commitHash: 'text', mode: ['soft', 'mixed', 'hard'] },
  'drop-commit': { commitHash: 'text', branch: 'optional-text' },
  'create-tag': {
    tagName: 'text',
    commitHash: 'optional-text',
    annotated: 'flag',
    message: 'optional-text',
    force: 'flag',
    pushToRemote: 'optional-text'
  },
  'delete-tag': { tagName: 'text', deleteFromRemote: 'optional-text' },
  'push-tag': { tagName: 'text', remote: 'optional-text' },
  'stage-files': { filePaths: 'paths' },
  'unstage-files': { filePaths: 'paths' },
  'discard-files': { filePaths: 'paths' },
  'commit-staged': { message: 'text', amend: 'flag' },
  'commit-uncommitted': { message: 'text' },
  'reset-uncommitted': { mode: ['mixed', 'hard'] },
  'clean-untracked': { includeDirectories: 'flag' },
  'discard-all': {},
  'stash-push': { message: 'optional-text', includeUntracked: 'flag' },
  'stash-pop': { selector: 'optional-text', reinstateIndex: 'flag' },
  'stash-apply': { selector: 'optional-text', reinstateIndex: 'flag' },
  'stash-drop': { selector: 'optional-text' },
  'stash-branch': { branchName: 'text', selector: 'optional-text' },
  'operation-continue': { operation: OPERATIONS },
  'operation-skip': { operation: OPERATIONS },
  'operation-abort': { operation: OPERATIONS },
  'mark-resolved': { filePath: 'text' }
};

function readField(value: unknown, reader: FieldReader): unknown {
  if (reader === 'flag') return value === undefined ? undefined : Boolean(value);
  if (reader === 'number') {
    return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
  }
  if (reader === 'paths') {
    return Array.isArray(value)
      ? value.filter((path) => typeof path === 'string' && path !== '')
      : undefined;
  }
  const text = typeof value === 'string' ? value.trim() : '';
  if (reader === 'text') return text;
  if (reader === 'optional-text') return text || undefined;
  return reader.includes(text) ? text : undefined;
}

/**
 * Reads an action from an untrusted RPC argument: an object with a known `kind`, or the string
 * 'init'. Unknown fields are dropped. Throws when the action is not supported.
 */
export function parseGitAction(input: unknown): GitAction {
  if (input === 'init') return { kind: 'init' };
  if (typeof input === 'string') {
    throw new Error(
      `Unsupported Git action: ${input}. Pass an object such as { kind: 'checkout-branch', branchName }.`
    );
  }
  const raw = input && typeof input === 'object' ? (input as Record<string, unknown>) : {};
  const kind = typeof raw.kind === 'string' ? raw.kind.trim() : '';
  if (!Object.hasOwn(FIELDS, kind)) {
    throw new Error(`Unsupported Git action: ${kind || '(missing kind)'}`);
  }

  const action: Record<string, unknown> = { kind };
  for (const [name, reader] of Object.entries(FIELDS[kind as GitActionKind])) {
    const value = readField(raw[name], reader);
    if (value !== undefined) action[name] = value;
  }
  return action as GitAction;
}
