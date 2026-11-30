export type NextPagePathResult =
  | { status: 'none' }
  | { status: 'next'; path: string }
  | { status: 'invalid'; raw: unknown };

export type PaginationStopReason =
  | 'completed'
  | 'cycle'
  | 'invalid-continuation'
  | 'page-limit'
  | 'budget-exceeded'
  | 'aborted';

export interface PaginateSsotPagesOptions {
  initialPath: string;
  maxPages: number;
  budgetMs?: number;
  pageTimeoutMs?: number;
  now: () => number;
  fetchPage: (path: string, timeoutMs?: number) => Promise<unknown>;
  onPage: (data: unknown) => boolean;
}

export interface PaginationOutcome {
  completed: boolean;
  reason: PaginationStopReason;
  pagesFetched: number;
}

const MIN_PAGE_TIMEOUT_MS = 1000;
const SALESFORCE_DATA_PATH_PREFIX = '/services/data/';

function pickRawContinuation(rec: Record<string, unknown>): unknown {
  for (const value of [rec.nextPageUrl, rec.nextRecordsUrl]) {
    if (value === undefined || value === null) continue;
    if (typeof value === 'string' && !value.trim()) continue;
    return value;
  }
  return null;
}

/**
 * Parse a Salesforce SSOT pagination continuation (`nextPageUrl` / `nextRecordsUrl`).
 * Distinguishes absent/empty continuations (end of pagination) from invalid values
 * so callers never mistake malformed pagination metadata for a complete result set.
 */
export function extractNextPagePath(raw: unknown): NextPagePathResult {
  if (!raw || typeof raw !== 'object') return { status: 'none' };
  const rawContinuation = pickRawContinuation(raw as Record<string, unknown>);
  if (rawContinuation === null) return { status: 'none' };
  if (typeof rawContinuation !== 'string') return { status: 'invalid', raw: rawContinuation };

  const candidate = rawContinuation.trim();
  if (candidate.startsWith(SALESFORCE_DATA_PATH_PREFIX)) {
    return { status: 'next', path: candidate };
  }
  try {
    const parsed = new URL(candidate);
    if (parsed.pathname.startsWith(SALESFORCE_DATA_PATH_PREFIX)) {
      return { status: 'next', path: `${parsed.pathname}${parsed.search}` };
    }
  } catch {
    // Malformed continuation URL — fall through to invalid result.
  }
  return { status: 'invalid', raw: candidate };
}

/**
 * Iterate across paginated Salesforce SSOT GET responses with cycle detection,
 * continuation validation, page limits, and optional total-time budgeting.
 */
export async function paginateSsotPages(options: PaginateSsotPagesOptions): Promise<PaginationOutcome> {
  const { initialPath, maxPages, budgetMs, pageTimeoutMs, now, fetchPage, onPage } = options;
  const visitedPaths = new Set<string>();
  const startedAt = now();
  let nextPath: string | null = initialPath;
  let pagesFetched = 0;

  for (let page = 0; page < maxPages && nextPath; page++) {
    if (budgetMs !== undefined && now() - startedAt >= budgetMs) {
      return { completed: false, reason: 'budget-exceeded', pagesFetched };
    }
    visitedPaths.add(nextPath);
    const timeoutMs =
      budgetMs !== undefined && pageTimeoutMs !== undefined
        ? Math.min(pageTimeoutMs, Math.max(MIN_PAGE_TIMEOUT_MS, budgetMs - (now() - startedAt)))
        : pageTimeoutMs;
    const data = await fetchPage(nextPath, timeoutMs);
    if (!onPage(data)) {
      return { completed: false, reason: 'aborted', pagesFetched };
    }
    pagesFetched++;

    const next = extractNextPagePath(data);
    if (next.status === 'invalid') {
      return { completed: false, reason: 'invalid-continuation', pagesFetched };
    }
    if (next.status === 'next' && visitedPaths.has(next.path)) {
      return { completed: false, reason: 'cycle', pagesFetched };
    }
    nextPath = next.status === 'next' ? next.path : null;
  }

  if (nextPath) {
    return { completed: false, reason: 'page-limit', pagesFetched };
  }
  return { completed: true, reason: 'completed', pagesFetched };
}
