import { useCallback, useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import type { SqlExecutionResult } from '../shared/types.ts';
import { SEARCH_DEBOUNCE_MS, type SearchMatchSummary } from './payload-search.tsx';

const EMPTY_RESULTS_MATCH_SUMMARY: SearchMatchSummary = { totalMatches: 0, truncated: false };

/**
 * Manages debounced query-output search text, active match index clamping/wrap-around,
 * tab-switch reset, Enter/Shift+Enter stepping, and scoped Ctrl/Cmd+F focus.
 */
export function useSqlResultsSearch(params: {
  activeTabId: string | undefined;
  result: SqlExecutionResult | null;
}) {
  const { activeTabId, result } = params;
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [activeMatchIndex, setActiveMatchIndex] = useState(0);
  const [matchSummary, setMatchSummary] = useState<SearchMatchSummary>(EMPTY_RESULTS_MATCH_SUMMARY);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (query.trim() === '') {
      setDebouncedQuery('');
      return;
    }
    const timer = setTimeout(() => setDebouncedQuery(query), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    setQuery('');
    setDebouncedQuery('');
    setActiveMatchIndex(0);
    setMatchSummary(EMPTY_RESULTS_MATCH_SUMMARY);
  }, [activeTabId]);

  useEffect(() => {
    setActiveMatchIndex(0);
  }, [debouncedQuery, result]);

  useEffect(() => {
    if (matchSummary.totalMatches === 0) {
      setActiveMatchIndex(0);
    } else {
      setActiveMatchIndex((prev) => Math.min(prev, matchSummary.totalMatches - 1));
    }
  }, [matchSummary.totalMatches]);

  const stepMatch = useCallback(
    (delta: 1 | -1) => {
      if (matchSummary.totalMatches === 0) return;
      setActiveMatchIndex((prev) => (prev + delta + matchSummary.totalMatches) % matchSummary.totalMatches);
    },
    [matchSummary.totalMatches]
  );

  const handleSearchKeyDown = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    if (debouncedQuery !== query) {
      setDebouncedQuery(query);
      setActiveMatchIndex(0);
      return;
    }
    stepMatch(e.shiftKey ? -1 : 1);
  };

  const handleResultsPaneKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f' && result && !result.error && result.columns.length > 0) {
      e.preventDefault();
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  };

  return {
    query,
    setQuery,
    debouncedQuery,
    searchActive: debouncedQuery.trim().length > 0,
    activeMatchIndex,
    matchSummary,
    setMatchSummary,
    inputRef,
    stepPrev: () => stepMatch(-1),
    stepNext: () => stepMatch(1),
    handleSearchKeyDown,
    handleResultsPaneKeyDown
  };
}
