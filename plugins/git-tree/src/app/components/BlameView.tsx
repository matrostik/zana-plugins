import { useEffect, useRef, useState } from 'react';
import type { BlameRange, FileBlame, GitGraphGlobalSettings } from '../../server/types.js';
import { formatCommitTimestamp } from '../graph-layout.js';
import { errorText } from '../hooks/useNotifier.js';

export interface BlameViewProps {
  filePath: string;
  /** Loads the blame; a new function means another commit is shown. */
  loadBlame: (filePath: string) => Promise<FileBlame>;
  /** Loads again when this changes identity, keeping the current lines until then. */
  version: unknown;
  dateFormat: GitGraphGlobalSettings['dateFormat'];
  onOpenCommit: (hash: string, filePath: string) => void;
}

/** Shows which commit last changed each line of the open file. */
export function BlameView({ filePath, loadBlame, version, dateFormat, onOpenCommit }: BlameViewProps) {
  const [blame, setBlame] = useState<FileBlame | null>(null);
  const [error, setError] = useState<string | null>(null);
  const shownRef = useRef<{ filePath: string; loadBlame: unknown } | null>(null);

  useEffect(() => {
    let cancelled = false;
    const isRefresh =
      shownRef.current?.filePath === filePath && shownRef.current.loadBlame === loadBlame;
    shownRef.current = { filePath, loadBlame };
    if (!isRefresh) setBlame(null);
    setError(null);
    loadBlame(filePath).then(
      (next) => {
        if (!cancelled) setBlame(next);
      },
      (err: unknown) => {
        if (!cancelled) setError(errorText(err));
      }
    );
    return () => {
      cancelled = true;
    };
  }, [filePath, loadBlame, version]);

  const message = error
    ? `Blame is not available: ${error}`
    : !blame
      ? 'Loading blame…'
      : blame.isBinary
        ? 'Binary file — blame is not available.'
        : blame.ranges.length === 0
          ? 'This file is empty.'
          : null;
  if (message || !blame) return <div className="gg-empty gg-pad-16">{message}</div>;

  return (
    <table className="gg-source-table" data-testid="gg-blame-table">
      <tbody>
        {blame.ranges.map((range) => (
          <BlameRows key={range.startLine} range={range} dateFormat={dateFormat} onOpenCommit={onOpenCommit} />
        ))}
      </tbody>
    </table>
  );
}

function BlameRows({
  range,
  dateFormat,
  onOpenCommit
}: { range: BlameRange } & Pick<BlameViewProps, 'dateFormat' | 'onOpenCommit'>) {
  const { commit, filePath, startLine, lines } = range;
  return lines.map((line, idx) => (
    <tr key={startLine + idx} className={`gg-source-line ${idx === 0 ? 'gg-blame-start' : ''}`}>
      {idx === 0 && (
        <td className="gg-blame-commit" rowSpan={lines.length}>
          {commit ? (
            <button
              type="button"
              className="gg-blame-link gg-ellipsis"
              title={`${commit.subject}\n${commit.authorName}, ${formatCommitTimestamp(commit.authorDate, 'datetime')}`}
              onClick={() => onOpenCommit(commit.hash, filePath)}
            >
              {commit.abbreviatedHash} {commit.authorName},{' '}
              {formatCommitTimestamp(commit.authorDate, dateFormat)}
            </button>
          ) : (
            'Not committed yet'
          )}
        </td>
      )}
      <td className="gg-diff-gutter">{startLine + idx}</td>
      <td className="gg-diff-code">{line || ' '}</td>
    </tr>
  ));
}
