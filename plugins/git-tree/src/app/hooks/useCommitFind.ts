import { useMemo, useState } from 'react';
import type { GitCommitNode } from '../../server/types.js';

/** Rows whose hash, subject, author, or refs contain the query, ignoring case. */
export function findMatchingRows(commits: readonly GitCommitNode[], query: string): number[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return [];
  return commits.flatMap((commit, row) => {
    const text = [
      commit.hash,
      commit.abbreviatedHash,
      commit.subject,
      commit.authorName,
      commit.authorEmail,
      ...commit.refs.map((ref) => (ref.remote ? `${ref.remote}/${ref.name}` : ref.name))
    ]
      .join(' ')
      .toLowerCase();
    return text.includes(needle) ? [row] : [];
  });
}

/** State of the find widget. `goToRow` is called when the user steps to a match. */
export function useCommitFind(
  commits: readonly GitCommitNode[],
  goToRow: (row: number) => void
) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const matches = useMemo(() => findMatchingRows(commits, query), [commits, query]);
  const matchingRows = useMemo(() => new Set(matches), [matches]);

  const step = (offset: number) => {
    if (matches.length === 0) return;
    const next = (activeIndex + offset + matches.length) % matches.length;
    setActiveIndex(next);
    goToRow(matches[next]);
  };

  return {
    open,
    setOpen,
    query,
    matchCount: matches.length,
    activeIndex,
    matchingRows,
    changeQuery: (next: string) => {
      setQuery(next);
      setActiveIndex(0);
    },
    next: () => step(1),
    previous: () => step(-1)
  };
}
