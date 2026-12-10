import type { ReactNode } from 'react';

export const MAX_SEARCH_HIGHLIGHTS = 1000;
export const SEARCH_DEBOUNCE_MS = 120;

export interface SearchMatchSummary {
  totalMatches: number;
  truncated: boolean;
}

export interface MatchCounterRef {
  count: number;
  truncated: boolean;
}

export interface SearchMatcher {
  testRegex: RegExp;
  globalRegex: RegExp;
}

interface MatchRange {
  start: number;
  end: number;
  matchIndex: number;
}

const JSON_TOKEN_RE =
  /("(?:\\u[0-9a-fA-F]{4}|\\[^u]|[^\\"])*"(?:\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?)/g;

export function createMatchCounter(): MatchCounterRef {
  return { count: 0, truncated: false };
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Compiles a query string once into reusable case-insensitive RegExp instances.
 */
export function compileSearchMatcher(query: string): SearchMatcher | null {
  const trimmed = query.trim();
  if (!trimmed) return null;
  const escaped = escapeRegExp(trimmed);
  return {
    testRegex: new RegExp(escaped, 'i'),
    globalRegex: new RegExp(escaped, 'gi')
  };
}

function resolveMatcher(queryOrMatcher: string | SearchMatcher | null): SearchMatcher | null {
  if (!queryOrMatcher) return null;
  return typeof queryOrMatcher === 'string' ? compileSearchMatcher(queryOrMatcher) : queryOrMatcher;
}

export function hasCaseInsensitiveMatch(text: string, queryOrMatcher: string | SearchMatcher | null): boolean {
  if (!text) return false;
  const matcher = resolveMatcher(queryOrMatcher);
  return matcher ? matcher.testRegex.test(text) : false;
}

/**
 * Finds case-insensitive match ranges directly in the original string so Unicode
 * case-folding expansions (such as U+0130) never shift highlight offsets.
 */
export function findSubstringRanges(
  text: string,
  queryOrMatcher: string | SearchMatcher | null,
  counter: MatchCounterRef,
  maxMatches: number = MAX_SEARCH_HIGHLIGHTS
): MatchRange[] {
  if (!text || counter.truncated) return [];
  const matcher = resolveMatcher(queryOrMatcher);
  if (!matcher) return [];

  const re = matcher.globalRegex;
  re.lastIndex = 0;
  const ranges: MatchRange[] = [];
  let match: RegExpExecArray | null;
  while ((match = re.exec(text)) !== null) {
    if (match[0].length === 0) break;
    if (counter.count >= maxMatches) {
      counter.truncated = true;
      break;
    }
    ranges.push({
      start: match.index,
      end: match.index + match[0].length,
      matchIndex: counter.count
    });
    counter.count += 1;
  }

  return ranges;
}

export function renderTextWithSearchMarks(
  text: string,
  queryOrMatcher: string | SearchMatcher | null,
  counter: MatchCounterRef,
  keyPrefix: string
): ReactNode {
  if (!text || !queryOrMatcher) return text;
  const ranges = findSubstringRanges(text, queryOrMatcher, counter);
  if (ranges.length === 0) return text;

  const nodes: ReactNode[] = [];
  let cursor = 0;
  for (const r of ranges) {
    if (r.start > cursor) nodes.push(text.slice(cursor, r.start));
    nodes.push(
      <mark key={`${keyPrefix}-m-${r.matchIndex}`} className="d360-search-mark" data-search-match-index={r.matchIndex}>
        {text.slice(r.start, r.end)}
      </mark>
    );
    cursor = r.end;
  }
  if (cursor < text.length) nodes.push(text.slice(cursor));
  return nodes;
}

function getTokenClass(token: string): string {
  if (token.startsWith('"')) {
    return token.endsWith(':') ? 'd360-json-key' : 'd360-json-str';
  }
  if (token === 'true' || token === 'false') return 'd360-json-bool';
  if (token === 'null') return 'd360-json-null';
  return 'd360-json-num';
}

function renderSegmentWithRanges(
  text: string,
  segStart: number,
  segEnd: number,
  ranges: readonly MatchRange[],
  rangeCursorRef: { idx: number },
  keyPrefix: string
): ReactNode {
  while (rangeCursorRef.idx < ranges.length && ranges[rangeCursorRef.idx].end <= segStart) {
    rangeCursorRef.idx += 1;
  }
  if (rangeCursorRef.idx >= ranges.length || ranges[rangeCursorRef.idx].start >= segEnd) {
    return text.slice(segStart, segEnd);
  }

  const parts: ReactNode[] = [];
  let cursor = segStart;
  let i = rangeCursorRef.idx;

  while (i < ranges.length && ranges[i].start < segEnd) {
    const r = ranges[i];
    const markStart = Math.max(segStart, r.start);
    const markEnd = Math.min(segEnd, r.end);
    if (markStart > cursor) parts.push(text.slice(cursor, markStart));
    if (markEnd > markStart) {
      parts.push(
        <mark
          key={`${keyPrefix}-m-${r.matchIndex}-${markStart}`}
          className="d360-search-mark"
          data-search-match-index={r.matchIndex}
        >
          {text.slice(markStart, markEnd)}
        </mark>
      );
    }
    cursor = markEnd;
    if (r.end <= segEnd) {
      i += 1;
    } else {
      break;
    }
  }

  rangeCursorRef.idx = i;
  if (cursor < segEnd) parts.push(text.slice(cursor, segEnd));
  return parts;
}

function renderTokenizedJsonWithRanges(formatted: string, ranges: readonly MatchRange[]): ReactNode[] {
  const nodes: ReactNode[] = [];
  const rangeCursorRef = { idx: 0 };
  let lastIndex = 0;
  let keyIdx = 0;
  let match: RegExpExecArray | null;
  JSON_TOKEN_RE.lastIndex = 0;

  while ((match = JSON_TOKEN_RE.exec(formatted)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(renderSegmentWithRanges(formatted, lastIndex, match.index, ranges, rangeCursorRef, `gap-${keyIdx++}`));
    }
    const token = match[0];
    const tokenEnd = match.index + token.length;
    nodes.push(
      <span key={keyIdx++} className={getTokenClass(token)}>
        {renderSegmentWithRanges(formatted, match.index, tokenEnd, ranges, rangeCursorRef, `tok-${keyIdx}`)}
      </span>
    );
    lastIndex = tokenEnd;
  }

  if (lastIndex < formatted.length) {
    nodes.push(renderSegmentWithRanges(formatted, lastIndex, formatted.length, ranges, rangeCursorRef, `tail-${keyIdx}`));
  }
  return nodes;
}

export function renderRawJsonWithSearch(
  formatted: string,
  options: {
    syntaxHighlight: boolean;
    query: string;
    maxSyntaxChars: number;
  }
): { content: ReactNode; summary: SearchMatchSummary } {
  const matcher = compileSearchMatcher(options.query);
  const counter = createMatchCounter();
  const ranges = findSubstringRanges(formatted, matcher, counter);
  const summary: SearchMatchSummary = {
    totalMatches: counter.count,
    truncated: counter.truncated
  };

  const applySyntax = options.syntaxHighlight && formatted.length <= options.maxSyntaxChars;
  if (!applySyntax) {
    if (ranges.length === 0) return { content: formatted, summary };
    return {
      content: renderSegmentWithRanges(formatted, 0, formatted.length, ranges, { idx: 0 }, 'raw'),
      summary
    };
  }

  return {
    content: renderTokenizedJsonWithRanges(formatted, ranges),
    summary
  };
}
