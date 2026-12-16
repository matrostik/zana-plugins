import type { ModelChoice } from '../types.ts';
import { errorMessage, sleep } from '../util.ts';
import { extractJsonObject } from './parse.ts';

export type SpawnEnvironment =
  | { kind: 'unmanaged' | 'personal' }
  | { kind: 'worktree'; branchSlug?: string; baseBranch?: string };

export interface ThreadsApi {
  spawn(args: {
    projectId: string;
    prompt: string;
    providerId?: string;
    title?: string;
    model?: string;
    reasoningLevel?: string;
    permissionMode?: string;
    visibility?: 'visible' | 'hidden';
    environment?: SpawnEnvironment;
  }): Promise<{ id: string }>;
  get(args: { threadId: string }): Promise<{ status: string; archivedAt?: number | null; archived?: boolean } | null>;
  output(args: { threadId: string }): Promise<{ output: string }>;
  send(args: { threadId: string; prompt: string }): Promise<{ id: string }>;
  stop(args: { threadId: string }): Promise<{ ok: true }>;
  archive(args: { threadId: string }): Promise<{ id: string }>;
}

export interface ThreadEvent {
  name: string;
  threadId: string;
  lastAssistantText?: string;
  error?: unknown;
}

const DONE_STATUSES = new Set(['idle', 'completed', 'done', 'finished']);
const FAILED_STATUSES = new Set(['failed', 'error', 'errored', 'crashed']);
const STOPPED_STATUSES = new Set(['stopped', 'cancelled', 'canceled', 'archived', 'deleted']);

export const DEFAULT_POLL_MS = 10_000;
export const DEFAULT_TIMEOUT_MS = 20 * 60_000;
export const DEFAULT_STARTUP_TIMEOUT_MS = 15_000;

export const USAGE_LIMIT_PATTERNS: readonly RegExp[] = [
  /usage limit (?:has been )?reached/i,
  /(?:you have )?reached your (?:current )?(?:usage |request |token )?limit/i,
  /(?:you have )?reached your (?:current )?quota/i,
  /quota (?:has been )?exceeded/i,
  /exceeded (?:your )?(?:current )?quota/i,
  /insufficient[ _]quota/i,
  /rate limit (?:exceeded|reached)/i,
  /resource(?:_has_been|_is)?_exhausted/i,
  /resource has been exhausted/i,
  /credit balance is too low/i,
  /(?:daily|monthly|current) (?:usage |request |token )?limit reached/i,
  /limit will reset in \d+/i,
  /quota will reset in \d+/i
];

export function looksLikeValidReview(text: string): boolean {
  try {
    const json = extractJsonObject(text);
    if (!json) return false;
    const data = JSON.parse(json) as Record<string, unknown>;
    const hasSummary = typeof data.summary === 'string' && data.summary.trim().length > 0;
    const hasScore =
      (typeof data.riskScore === 'number' && Number.isFinite(data.riskScore))
      || (typeof data.riskScore === 'string' && data.riskScore.trim() !== '' && Number.isFinite(Number(data.riskScore)));
    return typeof data === 'object' && data !== null && hasSummary && hasScore;
  } catch {
    return false;
  }
}

function hasReviewJsonContent(text: string): boolean {
  return /"(?:summary|riskScore|securityIssues|performanceIssues|logicIssues|styleIssues|coverageScore|requirementsScore|simplicityScore|stabilityScore)"/i.test(text);
}

export function detectStructuredProviderError(text: string): string | null {
  try {
    const candidate = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
    const json = extractJsonObject(candidate);
    if (!json || json.trim() !== candidate) return null;
    const data = JSON.parse(json) as Record<string, unknown>;
    if (!data || typeof data !== 'object') return null;

    const hasErrorEnvelope = data.error !== null && typeof data.error === 'object';
    const knownRootErrorCode = [data.code, data.type].some((value) =>
      typeof value === 'string' && /(quota|rate.?limit|resource.?exhausted)/i.test(value)
    );
    const errorObj = hasErrorEnvelope
      ? (data.error as Record<string, unknown>)
      : knownRootErrorCode ? data : null;
    if (!errorObj) return null;

    const code = String(errorObj.code ?? '');
    const type = String(errorObj.type ?? '');
    const status = String(errorObj.status ?? '');
    const message = String(errorObj.message ?? '');

    const combined = `${code} ${type} ${status} ${message}`.trim();
    if (!combined) return null;

    for (const pattern of USAGE_LIMIT_PATTERNS) {
      if (pattern.test(combined)) {
        if (message && code && code !== message) {
          return `${message} (${code})`;
        }
        return message || code || type || status || 'Usage limit reached';
      }
    }
  } catch {
    // Ignore JSON parse errors
  }
  return null;
}

export function detectUsageLimit(text: string, lastAssistantText?: string): string | null {
  if (!text && !lastAssistantText) return null;
  if (looksLikeValidReview(text) || (lastAssistantText && looksLikeValidReview(lastAssistantText))) {
    return null;
  }

  const structured = (lastAssistantText ? detectStructuredProviderError(lastAssistantText) : null) ?? (text ? detectStructuredProviderError(text) : null);
  if (structured) return structured;

  const candidate = (lastAssistantText && lastAssistantText.trim().length > 0 ? lastAssistantText : (text.length > 2000 ? text.slice(-2000) : text)).trim();
  if (!candidate || hasReviewJsonContent(candidate)) return null;
  const standaloneJson = candidate.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  if (extractJsonObject(standaloneJson)?.trim() === standaloneJson) return null;
  const finalParagraph = candidate.split(/\n\s*\n/).at(-1)?.trim() ?? '';
  const lines = finalParagraph
    .split('\n')
    .map((line) => line.trim().replace(/^[*#_`-]+/, '').replace(/[*#_`-]+$/, '').trim())
    .filter(Boolean);
  if (!lines.length) return null;

  for (const pattern of USAGE_LIMIT_PATTERNS) {
    const matchIndex = lines.map((line) => !/[{}\[\]]/.test(line) && pattern.test(line)).lastIndexOf(true);
    if (matchIndex < 0 || lines[matchIndex].length > 350) continue;
    const start = Math.max(0, matchIndex - 1);
    const end = Math.min(lines.length, matchIndex + 2);
    return lines.slice(start, end).reduce((message, line) => {
      if (!message) return line;
      return message.endsWith(':') || message.endsWith('.') ? `${message} ${line}` : `${message}: ${line}`;
    }, '').slice(0, 350);
  }
  return null;
}

export function usageLimitErrorMessage(usage: string): string {
  return `Review thread stopped: usage limit reached (${usage})`;
}

export async function stopForUsageLimit(
  threads: Pick<ThreadsApi, 'stop'>,
  threadId: string,
  text: string,
  lastAssistantText?: string
): Promise<Error | null> {
  const usage = detectUsageLimit(text, lastAssistantText);
  if (!usage) return null;
  await threads.stop({ threadId }).catch(() => undefined);
  return new Error(usageLimitErrorMessage(usage));
}

interface Waiter {
  baseline: string;
  resolve(text: string): void;
  reject(error: Error): void;
}

interface StartWaiter {
  resolve(result: 'started' | 'pending'): void;
  reject(error: Error): void;
}

/**
 * Tracks hidden worker threads. Completion comes from `thread.idle` /
 * `thread.failed` events when available, with status polling as a fallback.
 */
export function createThreadWaiter(threads: ThreadsApi, options: { pollMs?: number } = {}) {
  const waiters = new Map<string, Waiter>();
  const startWaiters = new Map<string, StartWaiter>();
  const pollMs = options.pollMs ?? DEFAULT_POLL_MS;

  async function currentOutput(threadId: string): Promise<string> {
    try {
      return (await threads.output({ threadId })).output ?? '';
    } catch {
      return '';
    }
  }

  function settle(threadId: string, outcome: { text: string } | { error: Error }): void {
    const waiter = waiters.get(threadId);
    if (!waiter) return;
    waiters.delete(threadId);
    if ('error' in outcome) waiter.reject(outcome.error);
    else waiter.resolve(outcome.text);
  }

  async function onEvent(event: ThreadEvent): Promise<void> {
    const startWaiter = startWaiters.get(event.threadId);
    if (startWaiter && event.name === 'thread.failed') {
      startWaiters.delete(event.threadId);
      startWaiter.reject(new Error(`Thread failed to start: ${errorMessage(event.error ?? 'provider startup failed')}`));
    } else if (startWaiter && (event.name === 'thread.active' || event.name === 'thread.idle')) {
      startWaiters.delete(event.threadId);
      startWaiter.resolve('started');
    }

    const waiter = waiters.get(event.threadId);
    if (!waiter) return;
    if (event.name === 'thread.failed') {
      settle(event.threadId, { error: new Error(`Review thread failed: ${errorMessage(event.error ?? 'unknown error')}`) });
      return;
    }
    if (event.name !== 'thread.idle') return;
    // The host truncates lifecycle `lastAssistantText` (4096 chars), so prefer the full thread output.
    // A repair turn can register a new waiter for this thread while the output read is in flight.
    const output = await currentOutput(event.threadId);
    if (waiters.get(event.threadId) !== waiter) return;
    const text = output.trim() ? output : event.lastAssistantText ?? '';
    if (text.trim() && text !== waiter.baseline) {
      if (!looksLikeValidReview(text)) {
        const usageError = await stopForUsageLimit(threads, event.threadId, text, event.lastAssistantText);
        if (usageError) {
          settle(event.threadId, { error: usageError });
          return;
        }
      }
      settle(event.threadId, { text });
    }
  }

  /** Waits for the host to activate a thread, rejecting failures that happen before activation. */
  async function waitForStart(threadId: string, timeoutMs = DEFAULT_STARTUP_TIMEOUT_MS): Promise<'started' | 'pending'> {
    let settled = false;
    const result = new Promise<'started' | 'pending'>((resolve, reject) => {
      startWaiters.set(threadId, {
        resolve: (value) => { settled = true; resolve(value); },
        reject: (error) => { settled = true; reject(error); }
      });
    });
    const observedResult = result.then(
      (value) => ({ kind: 'result' as const, value }),
      (error: unknown) => ({ kind: 'error' as const, error })
    );
    const deadline = Date.now() + timeoutMs;
    let timeoutHandle: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<{ kind: 'timeout' }>((resolve) => {
      timeoutHandle = setTimeout(() => resolve({ kind: 'timeout' }), Math.max(0, timeoutMs));
    });
    const poll = async (): Promise<Awaited<typeof observedResult> | { kind: 'timeout' }> => {
      while (!settled && Date.now() < deadline) {
        const lookup = await Promise.race([
          threads.get({ threadId }).catch(() => null).then((thread) => ({ kind: 'status' as const, thread })),
          observedResult
        ]);
        if (lookup.kind !== 'status') return lookup;
        if (settled) return observedResult;
        const status = lookup.thread?.status?.toLowerCase() ?? '';
        if (FAILED_STATUSES.has(status)) {
          startWaiters.get(threadId)?.reject(new Error(`Thread failed to start with status "${status}"`));
          return observedResult;
        }
        if (STOPPED_STATUSES.has(status)) {
          startWaiters.get(threadId)?.reject(new Error('Thread was stopped before the provider started'));
          return observedResult;
        }
        if (DONE_STATUSES.has(status) || status === 'active' || status === 'running') {
          startWaiters.get(threadId)?.resolve('started');
          return observedResult;
        }
        const remaining = deadline - Date.now();
        const tick = await Promise.race([
          sleep(Math.min(250, Math.max(1, remaining))).then(() => ({ kind: 'tick' as const })),
          observedResult
        ]);
        if (tick.kind !== 'tick') return tick;
      }
      return { kind: 'timeout' };
    };
    try {
      const outcome = await Promise.race([observedResult, timeout, poll()]);
      if (outcome.kind === 'timeout') {
        startWaiters.get(threadId)?.resolve('pending');
        return 'pending';
      }
      if (outcome.kind === 'error') throw outcome.error;
      return outcome.value;
    } finally {
      if (timeoutHandle !== undefined) clearTimeout(timeoutHandle);
      startWaiters.delete(threadId);
    }
  }

  /** Reads the thread status once and settles the waiter when the thread has failed, stopped, or finished. */
  async function checkThread(threadId: string, baseline: string, isFinished: () => boolean): Promise<void> {
    const thread = await threads.get({ threadId }).catch(() => null);
    const status = thread?.status?.toLowerCase() ?? '';
    if (FAILED_STATUSES.has(status)) {
      settle(threadId, { error: new Error(`Review thread ended with status "${status}"`) });
    } else if (STOPPED_STATUSES.has(status)) {
      settle(threadId, { error: new Error('Review thread was stopped') });
    } else if (DONE_STATUSES.has(status)) {
      const waiter = waiters.get(threadId);
      const text = await currentOutput(threadId);
      if (isFinished() || waiters.get(threadId) !== waiter) return;
      if (text.trim() && text !== baseline) {
        if (!looksLikeValidReview(text)) {
          const usageError = await stopForUsageLimit(threads, threadId, text);
          if (usageError) {
            settle(threadId, { error: usageError });
            return;
          }
        }
        settle(threadId, { text });
      }
    }
  }

  /** Resolves with the thread's next new final output; rejects on failure, stop, timeout, or abort. */
  async function waitForOutput(threadId: string, args: { baseline?: string; timeoutMs?: number; signal?: AbortSignal } = {}): Promise<string> {
    const baseline = args.baseline ?? '';
    const deadline = Date.now() + (args.timeoutMs ?? DEFAULT_TIMEOUT_MS);
    let finished = false;
    const done = new Promise<string>((resolve, reject) => {
      waiters.set(threadId, {
        baseline,
        resolve: (text) => {
          finished = true;
          resolve(text);
        },
        reject: (error) => {
          finished = true;
          reject(error);
        }
      });
    });
    const stopPolling = new AbortController();
    const forwardAbort = () => stopPolling.abort();
    if (args.signal?.aborted) stopPolling.abort();
    else args.signal?.addEventListener('abort', forwardAbort, { once: true });

    const poll = (async () => {
      while (!finished) {
        try {
          await sleep(pollMs, stopPolling.signal);
        } catch {
          if (args.signal?.aborted) settle(threadId, { error: new Error('Review cancelled') });
          return;
        }
        if (finished) return;
        if (Date.now() > deadline) {
          settle(threadId, { error: new Error('Review thread timed out') });
          return;
        }
        await checkThread(threadId, baseline, () => finished);
      }
    })();

    try {
      return await done;
    } finally {
      finished = true;
      args.signal?.removeEventListener('abort', forwardAbort);
      stopPolling.abort();
      await poll.catch(() => undefined);
    }
  }

  return { onEvent, waitForOutput, waitForStart, pending: () => waiters.size };
}

export type ThreadWaiter = ReturnType<typeof createThreadWaiter>;

export interface VisibleThreadSpawnArgs {
  projectId: string;
  prompt: string;
  title: string;
  permissionMode?: string;
  visibility: 'visible';
  environment?: SpawnEnvironment;
}

export async function spawnVisibleWithPriorityFallback(
  threads: ThreadsApi,
  waiter: ThreadWaiter,
  models: ModelChoice[],
  args: VisibleThreadSpawnArgs
): Promise<{ id: string; model: ModelChoice; priority: number; usedFallback: boolean }> {
  const failures: string[] = [];
  for (const [index, model] of models.entries()) {
    let threadId: string;
    try {
      const environment = args.environment?.kind === 'worktree' && index > 0
        ? { ...args.environment, branchSlug: `${args.environment.branchSlug ?? 'codewink-review'}-p${index + 1}` }
        : args.environment;
      const failedPriorities = index === 1 ? 'priority 1' : `priorities 1–${index}`;
      const fallbackContext = index === 0 ? '' : `CodeWink could not start ${failedPriorities}; this thread is using priority ${index + 1} (${model.providerId}/${model.model}).\n\n`;
      const spawned = await threads.spawn({
        ...args,
        title: index === 0 ? args.title : `${args.title} (priority ${index + 1})`,
        prompt: `${fallbackContext}${args.prompt}`,
        environment,
        providerId: model.providerId,
        model: model.model,
        reasoningLevel: model.reasoningLevel
      });
      threadId = spawned.id;
    } catch (error) {
      failures.push(`Priority ${index + 1} (${model.providerId}/${model.model}): ${errorMessage(error)}`);
      continue;
    }

    try {
      const startStatus = await waiter.waitForStart(threadId);
      if (startStatus === 'pending') throw new Error('Provider startup timed out');
      return { id: threadId, model, priority: index + 1, usedFallback: index > 0 };
    } catch (error) {
      failures.push(`Priority ${index + 1} (${model.providerId}/${model.model}): ${errorMessage(error)}`);
      await threads.stop({ threadId }).catch(() => undefined);
      await threads.archive({ threadId }).catch(() => undefined);
    }
  }

  throw new Error(`Could not start a thread with any selected model. ${failures.join(' | ')}`);
}

export interface RunModelInput {
  projectId: string;
  environment?: SpawnEnvironment;
  model: ModelChoice;
  permissionMode?: string;
  title: string;
  prompt: string;
  validate(text: string): { ok: true } | { ok: false; problem: string };
  repairPrompt(problem: string): string;
  timeoutMs?: number;
  signal?: AbortSignal;
  onThread?(threadId: string): void;
  archiveWhenDone?: boolean;
}

/** Rejects as soon as `signal` aborts so a stalled host call cannot outlive a cancellation. */
function untilAborted<T>(promise: Promise<T>, signal: AbortSignal | undefined): Promise<T> {
  if (!signal) return promise;
  if (signal.aborted) return Promise.reject(new Error('Review cancelled'));
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => reject(new Error('Review cancelled'));
    signal.addEventListener('abort', onAbort, { once: true });
    promise.then(resolve, reject).finally(() => signal.removeEventListener('abort', onAbort));
  });
}

/**
 * Stops (and, unless the user keeps review threads, archives) a worker thread in the background.
 * Used after cancellation so a stalled host call cannot keep the run active.
 */
function cleanUpInBackground(threads: ThreadsApi, threadId: string, archive: boolean): void {
  void (async () => {
    await threads.stop({ threadId }).catch(() => undefined);
    if (archive) await threads.archive({ threadId }).catch(() => undefined);
  })();
}

/**
 * Spawns the hidden worker thread. If the run is cancelled while the spawn is pending, the call
 * returns at once and the thread is cleaned up when the spawn eventually completes.
 */
async function spawnWorker(threads: ThreadsApi, input: RunModelInput): Promise<string> {
  const spawning = threads.spawn({
    projectId: input.projectId,
    prompt: input.prompt,
    providerId: input.model.providerId,
    model: input.model.model,
    reasoningLevel: input.model.reasoningLevel,
    permissionMode: input.permissionMode,
    title: input.title,
    visibility: 'hidden',
    environment: input.environment
  });
  try {
    return (await untilAborted(spawning, input.signal)).id;
  } catch (error) {
    if (input.signal?.aborted) {
      void spawning
        .then(({ id }) => cleanUpInBackground(threads, id, input.archiveWhenDone !== false))
        .catch(() => undefined);
    }
    throw error;
  }
}

/** Spawns one hidden worker thread, waits for its answer, and asks once for a repair if it is unusable. */
export async function runModelInThread(threads: ThreadsApi, waiter: ThreadWaiter, input: RunModelInput): Promise<{ threadId: string; text: string }> {
  const threadId = await spawnWorker(threads, input);
  input.onThread?.(threadId);
  const onAbort = () => void threads.stop({ threadId }).catch(() => undefined);
  input.signal?.addEventListener('abort', onAbort, { once: true });
  let cleanedUp = false;
  try {
    let text = await waiter.waitForOutput(threadId, { timeoutMs: input.timeoutMs, signal: input.signal });
    if (!input.validate(text).ok) {
      const usageError = await stopForUsageLimit(threads, threadId, text);
      if (usageError) throw usageError;
    }
    const first = input.validate(text);
    if (!first.ok) {
      await untilAborted(threads.send({ threadId, prompt: input.repairPrompt(first.problem) }), input.signal);
      text = await waiter.waitForOutput(threadId, { baseline: text, timeoutMs: input.timeoutMs, signal: input.signal });
      if (!input.validate(text).ok) {
        const repairUsageError = await stopForUsageLimit(threads, threadId, text);
        if (repairUsageError) throw repairUsageError;
      }
    }
    return { threadId, text };
  } catch (error) {
    if (input.signal?.aborted) {
      // The abort listener already asked the thread to stop; finish cleanup without waiting on it.
      input.signal.removeEventListener('abort', onAbort);
      cleanUpInBackground(threads, threadId, input.archiveWhenDone !== false);
      cleanedUp = true;
    } else {
      await threads.stop({ threadId }).catch(() => undefined);
    }
    throw error;
  } finally {
    input.signal?.removeEventListener('abort', onAbort);
    if (!cleanedUp && input.archiveWhenDone !== false) await threads.archive({ threadId }).catch(() => undefined);
  }
}

export const FULL_ACCESS_PERMISSION_MODE = 'full';

/**
 * Returns the provider's full-access permission mode so automated reviews never stop on an approval prompt.
 * Undefined means the provider cannot run unattended; callers must not fall back to a default.
 */
export function pickReviewPermissionMode(modes: readonly string[] | undefined): string | undefined {
  return modes?.find((mode) => mode.toLowerCase() === FULL_ACCESS_PERMISSION_MODE);
}
