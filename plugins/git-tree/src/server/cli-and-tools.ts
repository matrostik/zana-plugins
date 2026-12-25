import type { ZccPluginApi } from '@zana-ai/zcc-plugin-sdk/server';
import { findProjectContaining, type ProjectFsDeps } from './project-repos.js';
import type { OpenRepoSession, RepoSession } from './repo-session.js';
import { asRecord, asString, readPageSize } from './rpc-args.js';
import type { CommitSearchField } from './types.js';

const DEFAULT_CLI_COMMITS = 25;
const DEFAULT_TOOL_COMMITS = 30;
const MAX_TOOL_COMMITS = 200;

const COMMANDS = [
  {
    name: 'repos',
    summary: 'List discovered Git repositories in a project',
    usage: 'zcc git-tree repos [--project <id>]'
  },
  {
    name: 'log',
    summary: 'Show commit graph log',
    usage: 'zcc git-tree log [--project <id>] [--max-count 30] [--branches a,b]'
  },
  {
    name: 'details',
    summary: 'Show commit details and changed files',
    usage: 'zcc git-tree details [--project <id>] --commit <sha>'
  },
  {
    name: 'compare',
    summary: 'Compare two commits',
    usage: 'zcc git-tree compare [--project <id>] --from <sha> --to <sha>'
  },
  {
    name: 'diff',
    summary: 'Show file diff',
    usage: 'zcc git-tree diff [--project <id>] --commit <sha> --file <path>'
  },
  {
    name: 'history',
    summary: 'List the commits that changed a file, following renames',
    usage: 'zcc git-tree history [--project <id>] --file <path> [--commit <sha>] [--max-count 100]'
  },
  {
    name: 'blame',
    summary: 'Show which commit last changed each line of a file',
    usage: 'zcc git-tree blame [--project <id>] --file <path> [--commit <sha>] [--lines 10,40]'
  },
  {
    name: 'search',
    summary: 'Search the commits of every branch and tag by message, author and hash, or by changed code',
    usage: 'zcc git-tree search [--project <id>] <text> [--in message|code] [--max-count 100]'
  },
  {
    name: 'remotes',
    summary: 'List repository remotes',
    usage: 'zcc git-tree remotes [--project <id>]'
  }
];

interface CliArgs {
  flag(name: string): string | undefined;
  /** Takes the next argument that is neither a flag nor a flag's value. */
  nextPositional(): string | undefined;
}

/** Reads arguments after the subcommand; every flag takes a value. */
function parseCliArgs(argv: string[]): CliArgs {
  const flagValues = new Map<string, string>();
  const positionals: string[] = [];
  for (let i = 1; i < argv.length; i++) {
    if (!argv[i].startsWith('-')) {
      positionals.push(argv[i]);
      continue;
    }
    const value = argv[i + 1];
    if (value !== undefined && !flagValues.has(argv[i])) flagValues.set(argv[i], value);
    i += 1;
  }
  return {
    flag: (name) => flagValues.get(name),
    nextPositional: () => positionals.shift()
  };
}

/** Each command returns the value to print as JSON, or throws with the message to show. */
const CLI_HANDLERS: Record<string, (session: RepoSession, args: CliArgs) => Promise<unknown>> = {
  async repos(session) {
    return { projectId: session.location.projectId, repos: await session.siblingRepos() };
  },

  async remotes(session) {
    return { projectId: session.location.projectId, remotes: await session.remotes() };
  },

  async details(session, args) {
    return session.details(args.flag('--commit') ?? args.nextPositional() ?? 'HEAD');
  },

  async compare(session, args) {
    const fromHash = args.flag('--from') ?? args.nextPositional();
    const toHash = args.flag('--to') ?? args.nextPositional() ?? 'HEAD';
    if (!fromHash) throw new Error('Missing --from <commitHash> for compare.');
    return session.compare(fromHash, toHash);
  },

  async diff(session, args) {
    const commitHash = args.flag('--commit') ?? args.nextPositional() ?? 'HEAD';
    const filePath = args.flag('--file') ?? args.nextPositional();
    if (!filePath) throw new Error('Missing --file <relativePath> for diff.');
    return session.diff({ commitHash, fromHash: args.flag('--from'), filePath });
  },

  async history(session, args) {
    const filePath = args.flag('--file') ?? args.nextPositional();
    if (!filePath) throw new Error('Missing --file <relativePath> for history.');
    return session.fileHistory({
      filePath,
      commitHash: args.flag('--commit') ?? args.nextPositional() ?? 'HEAD',
      maxCommits: readPageSize(args.flag('--max-count'))
    });
  },

  async blame(session, args) {
    const filePath = args.flag('--file') ?? args.nextPositional();
    if (!filePath) throw new Error('Missing --file <relativePath> for blame.');
    return session.blame({
      filePath,
      commitHash: args.flag('--commit') ?? args.nextPositional() ?? 'HEAD',
      lines: args.flag('--lines')
    });
  },

  async search(session, args) {
    return session.search({
      query: args.flag('--query') ?? args.nextPositional() ?? '',
      field: readSearchField(args.flag('--in')),
      maxCommits: readPageSize(args.flag('--max-count'))
    });
  },

  async log(session, args) {
    const branchList = args.flag('--branches') || undefined;
    const branches = branchList
      ?.split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const graph = await session.graph({
      maxCommits: Number.parseInt(args.flag('--max-count') ?? '', 10) || DEFAULT_CLI_COMMITS,
      selectedBranches: branches
    });
    // Missing branches from saved settings are ignored; ones typed here are a mistake to report.
    if (branches && graph.missingBranches.length > 0) {
      throw new Error(`Unknown branch: ${graph.missingBranches.join(', ')}`);
    }
    return graph;
  }
};

function readSearchField(value: string | undefined): CommitSearchField {
  if (!value || value === 'message') return 'message';
  if (value === 'code') return 'code';
  throw new Error(`Cannot search in ${value}. Expected message or code.`);
}

async function runCli(
  deps: { zcc: ZccPluginApi; fs: ProjectFsDeps; openRepoSession: OpenRepoSession },
  argv: string[],
  ctx: { projectId?: string | null; cwd?: string }
): Promise<{ exitCode: number; stdout?: string; stderr?: string }> {
  const sub = argv[0] ?? 'log';
  if (sub === '--help' || sub === '-h' || sub === 'help') {
    return {
      exitCode: 0,
      stdout: `Usage: zcc git-tree <${Object.keys(CLI_HANDLERS).join('|')}> [--project <id>]\n`
    };
  }

  const args = parseCliArgs(argv);
  const projectId =
    args.flag('--project') ??
    (ctx.projectId ||
      (await findProjectContaining(ctx.cwd, () => deps.zcc.sdk.projects.list(), deps.fs)));
  if (!projectId) {
    return {
      exitCode: 1,
      stderr:
        'Missing --project <projectId>. Pass --project <id> or run inside a project directory.\n'
    };
  }

  try {
    const session = await deps.openRepoSession({ projectId, subRepoRelPath: args.flag('--repo') });
    if (!Object.hasOwn(CLI_HANDLERS, sub)) {
      throw new Error(
        `Unknown subcommand: ${sub}. Expected one of: ${Object.keys(CLI_HANDLERS).join(', ')}.`
      );
    }
    const result = await CLI_HANDLERS[sub](session, args);
    return { exitCode: 0, stdout: `${JSON.stringify(result, null, 2)}\n` };
  } catch (err) {
    return { exitCode: 1, stderr: `${err instanceof Error ? err.message : String(err)}\n` };
  }
}

const TOOL_PARAMETERS = {
  type: 'object',
  properties: {
    action: {
      type: 'string',
      enum: ['log', 'details', 'compare', 'diff', 'history', 'blame', 'search'],
      description: 'Inspection action to perform'
    },
    projectId: {
      type: 'string',
      description: 'Optional projectId (defaults to the current thread projectId)'
    },
    subRepoRelPath: {
      type: 'string',
      description: 'Optional sub-repository relative path inside the project'
    },
    maxCommits: {
      type: 'number',
      description: 'Maximum commits to return for log, history and search (default 30, at most 200)'
    },
    commit: {
      type: 'string',
      description: 'Commit SHA, or "*" for uncommitted changes (used by details, diff, history and blame; default HEAD)'
    },
    fromCommit: {
      type: 'string',
      description: 'Base commit SHA for compare or diff'
    },
    toCommit: {
      type: 'string',
      description: 'Target commit SHA for compare'
    },
    filePath: {
      type: 'string',
      description: 'Repository-relative file path for diff, history and blame'
    },
    lines: {
      type: 'string',
      description: 'Line range for action="blame", such as "10,40" (default: the whole file)'
    },
    query: {
      type: 'string',
      description: 'Text to find for action="search"'
    },
    searchIn: {
      type: 'string',
      enum: ['message', 'code'],
      description:
        'For action="search": commit message, author and hash (default), or code that a commit added or removed'
    }
  },
  required: ['action']
};

async function inspect(session: RepoSession, input: Record<string, unknown>): Promise<unknown> {
  const action = asString(input, 'action');
  const commitHash = asString(input, 'commit') || 'HEAD';
  const fromHash = asString(input, 'fromCommit');

  if (action === 'details') return session.details(commitHash);

  if (action === 'compare') {
    if (!fromHash) throw new Error('fromCommit is required for action="compare".');
    return session.compare(fromHash, asString(input, 'toCommit') || 'HEAD');
  }

  if (action === 'diff') {
    const filePath = asString(input, 'filePath');
    if (!filePath) throw new Error('filePath is required for action="diff".');
    return session.diff({ commitHash, fromHash: fromHash || undefined, filePath });
  }

  const maxCommits = Math.min(MAX_TOOL_COMMITS, readPageSize(input.maxCommits, DEFAULT_TOOL_COMMITS));

  if (action === 'history' || action === 'blame') {
    const filePath = asString(input, 'filePath');
    if (!filePath) throw new Error(`filePath is required for action="${action}".`);
    return action === 'history'
      ? session.fileHistory({ commitHash, filePath, maxCommits })
      : session.blame({ commitHash, filePath, lines: asString(input, 'lines') || undefined });
  }

  if (action === 'search') {
    return session.search({
      query: asString(input, 'query'),
      field: readSearchField(asString(input, 'searchIn')),
      maxCommits
    });
  }

  return session.graph({ maxCommits });
}

/** Registers the `zcc git-tree` command and the agent inspection tool. */
export function registerGitTreeCliAndTools(deps: {
  zcc: ZccPluginApi;
  fs: ProjectFsDeps;
  openRepoSession: OpenRepoSession;
}): void {
  const { zcc, openRepoSession } = deps;

  zcc.cli.register({
    name: 'git-tree',
    summary: 'Inspect project Git Tree commits, branches, comparisons, diffs, file history, blame, and remotes',
    commands: COMMANDS,
    run: (argv, ctx) => runCli(deps, argv, ctx)
  });

  const tool = {
    name: 'git_tree_inspect',
    description:
      'Inspect the Git commit tree/graph, commit details, two-commit comparisons, file diffs, file history, or blame, or search all commits, for a registered Zana project.',
    parameters: TOOL_PARAMETERS,
    async execute(rawInput: unknown, ctx: { projectId: string }) {
      const input = asRecord(rawInput);
      const session = await openRepoSession({
        projectId: asString(input, 'projectId') || ctx.projectId || '',
        subRepoRelPath: asString(input, 'subRepoRelPath')
      });
      return inspect(session, input);
    }
  };
  zcc.agents.registerTool(tool);
  // Name from before the plugin was renamed; kept for existing prompts and skills.
  zcc.agents.registerTool({ ...tool, name: 'git_graph_inspect' });
}
