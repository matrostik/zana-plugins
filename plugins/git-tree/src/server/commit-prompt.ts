import type { RepoSession } from './repo-session.js';
import type { GitFileChange, OperationState } from './types.js';
import { UNCOMMITTED_COMMIT_HASH } from './types.js';

const MAX_DIFF_CHARS = 12_000;
const MAX_LISTED_FILES = 60;

export interface CommitPromptRequest {
  commitHash: string;
  fromHash?: string;
  filePath?: string;
  /** What the user asked; a suitable question is chosen when empty. */
  question?: string;
}

const short = (hash: string): string => hash.slice(0, 8);

function defaultQuestion({ commitHash, fromHash, filePath }: CommitPromptRequest): string {
  if (commitHash === UNCOMMITTED_COMMIT_HASH) {
    return 'Review the working tree changes and highlight any potential regressions or issues.';
  }
  if (fromHash) {
    return `Compare the changes between ${short(fromHash)} and ${short(commitHash)} and highlight any potential regressions or issues.`;
  }
  if (filePath) {
    return `Review the changes in ${filePath} and explain potential regressions or issues.`;
  }
  return `Explain commit ${short(commitHash)} and highlight any potential issues.`;
}

function listFiles(files: GitFileChange[]): string[] {
  return [
    `Changed files (${files.length}):`,
    ...files
      .slice(0, MAX_LISTED_FILES)
      .map((f) => {
        // A partly staged file is listed once for each side.
        const side = f.staged === undefined ? '' : f.staged ? ' staged' : ' unstaged';
        return `- [${f.status}] ${f.newPath} (+${f.additions ?? 0}/-${f.deletions ?? 0})${side}`;
      })
  ];
}

async function describeChange(
  session: RepoSession,
  { commitHash, fromHash, filePath }: CommitPromptRequest
): Promise<string[]> {
  if (filePath) {
    const diff = await session.diff({ commitHash, fromHash, filePath });
    return [
      fromHash ? `Comparison: ${fromHash} .. ${commitHash}` : `Commit: ${commitHash}`,
      `File: ${filePath}`,
      '```diff',
      diff.rawDiff.slice(0, MAX_DIFF_CHARS),
      '```'
    ];
  }
  if (fromHash) {
    const comparison = await session.compare(fromHash, commitHash);
    return [`Comparison: ${fromHash} .. ${commitHash}`, ...listFiles(comparison.fileChanges)];
  }
  const details = await session.details(commitHash);
  return [
    `Commit: ${details.hash} (${details.subject})`,
    `Author: ${details.authorName} <${details.authorEmail}>`,
    details.body ? `\n${details.body}\n` : '',
    ...listFiles(details.fileChanges)
  ];
}

/** Builds the message and thread title for asking an agent about a commit, comparison, or file. */
export async function buildCommitPrompt(
  session: RepoSession,
  request: CommitPromptRequest
): Promise<{ prompt: string; title: string }> {
  const { commitHash, filePath } = request;
  const context = [
    `Repository: ${session.location.subRepoRelPath || '.'}`,
    ...(await describeChange(session, request))
  ].join('\n');
  const subject =
    filePath || (commitHash === UNCOMMITTED_COMMIT_HASH ? 'Working Tree' : short(commitHash));
  return {
    prompt: `${request.question || defaultQuestion(request)}\n\n---\n${context}`,
    title: `Git Tree: ${subject}`
  };
}

/** Builds the message for asking an agent to resolve the current conflicts. */
export function buildConflictPrompt(
  location: RepoSession['location'],
  state: OperationState | null
): { prompt: string; title: string } {
  if (!state || state.conflictedFiles.length === 0) {
    throw new Error('There are no conflicts left to resolve.');
  }
  const { kind, conflictedFiles } = state;
  return {
    title: 'Git Tree: Resolve conflicts',
    prompt: [
      'Resolve the merge conflicts in the files below. Keep the intent of both sides, and explain any choice that was not obvious.',
      `Edit the files only. Do not commit, and do not continue, skip or abort the ${kind ?? 'operation'}: I will review the result and do that myself.`,
      '',
      '---',
      `Repository: ${location.subRepoRelPath || '.'}`,
      `Operation in progress: ${kind ?? 'none'}`,
      `Conflicted files (${conflictedFiles.length}):`,
      ...conflictedFiles.map((file) => `- ${file}`)
    ].join('\n')
  };
}
