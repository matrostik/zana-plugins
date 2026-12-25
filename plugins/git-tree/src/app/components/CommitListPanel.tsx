import { useEffect, useState } from 'react';
import type { CommitSearchField, GitGraphGlobalSettings } from '../../server/types.js';
import { UNCOMMITTED_COMMIT_HASH } from '../../server/types.js';
import { formatCommitTimestamp } from '../graph-layout.js';
import type { CommitList, CommitListItem, CommitListRequest } from '../hooks/useCommitList.js';

type DateFormat = GitGraphGlobalSettings['dateFormat'];

export interface CommitListPanelProps {
  list: CommitList;
  selectedHash: string | null;
  dateFormat: DateFormat;
  onOpen: (item: CommitListItem) => void;
}

/** Search results or a file's history, kept beside the graph while its commits are looked at. */
export function CommitListPanel({ list, selectedHash, dateFormat, onOpen }: CommitListPanelProps) {
  const { request, items, loading, error } = list;
  if (!request) return null;
  const title = request.kind === 'search' ? 'Search All Commits' : 'File History';
  return (
    <aside className="gg-commit-list" aria-label={title} data-testid="gg-commit-list">
      <div className="gg-commit-list-header">
        <strong>{title}</strong>
        <button type="button" className="gg-btn gg-btn-icon" aria-label={`Close ${title}`} onClick={list.close}>
          ✕
        </button>
      </div>
      {request.kind === 'search' ? (
        <SearchForm request={request} onSearch={list.open} onClose={list.close} />
      ) : (
        <HistoryHeading filePath={request.filePath} commitHash={request.commitHash} />
      )}
      <div className="gg-commit-list-items">
        {items.map((item) => (
          <CommitListRow
            key={item.commit.hash}
            item={item}
            isSelected={item.commit.hash === selectedHash}
            dateFormat={dateFormat}
            onOpen={onOpen}
          />
        ))}
        {error && <div className="gg-commit-list-note gg-commit-list-error" role="alert">{error}</div>}
        {!error && (loading || items.length === 0) && (
          <div className="gg-commit-list-note">{noteFor(request, loading)}</div>
        )}
        {list.hasMore && !loading && (
          <button type="button" className="gg-btn" onClick={list.loadMore}>
            Show more
          </button>
        )}
      </div>
    </aside>
  );
}

function noteFor(request: CommitListRequest, loading: boolean): string {
  if (loading) return 'Loading…';
  if (request.kind === 'history') return 'No commits have changed this file yet.';
  return request.query.trim()
    ? 'No commits found.'
    : 'Searches every branch and tag, including commits the graph has not loaded.';
}

function HistoryHeading({ filePath, commitHash }: { filePath: string; commitHash: string }) {
  return (
    <div className="gg-commit-list-note gg-ellipsis" title={filePath}>
      {filePath}
      {commitHash !== UNCOMMITTED_COMMIT_HASH && ` up to ${commitHash.slice(0, 7)}`}
    </div>
  );
}

function SearchForm({
  request,
  onSearch,
  onClose
}: {
  request: Extract<CommitListRequest, { kind: 'search' }>;
  onSearch: (request: CommitListRequest) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState(request.query);
  // The find widget can start another search while this one is open.
  useEffect(() => setQuery(request.query), [request]);
  const search = (field: CommitSearchField) => onSearch({ kind: 'search', query, field });
  return (
    <form
      className="gg-commit-list-search"
      onSubmit={(e) => {
        e.preventDefault();
        search(request.field);
      }}
      // Keep typing apart from the tab's shortcuts, such as the arrow keys.
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === 'Escape') onClose();
      }}
    >
      <input
        type="search"
        className="gg-input"
        aria-label="Search all commits"
        placeholder="Type and press Enter"
        value={query}
        autoFocus
        onChange={(e) => setQuery(e.target.value)}
      />
      <select
        className="gg-select"
        aria-label="Search in"
        value={request.field}
        onChange={(e) => search(e.target.value as CommitSearchField)}
      >
        <option value="message">Message, author, hash</option>
        <option value="code">Code added or removed (exact)</option>
      </select>
    </form>
  );
}

function CommitListRow({
  item,
  isSelected,
  dateFormat,
  onOpen
}: {
  item: CommitListItem;
  isSelected: boolean;
  dateFormat: DateFormat;
  onOpen: (item: CommitListItem) => void;
}) {
  const { commit, filePath, renamedFrom } = item;
  return (
    <button
      type="button"
      className={`gg-commit-list-row ${isSelected ? 'selected' : ''}`}
      aria-current={isSelected}
      title={commit.subject}
      onClick={() => onOpen(item)}
    >
      <span className="gg-ellipsis">{commit.subject}</span>
      <span className="gg-commit-list-meta gg-ellipsis">
        {commit.abbreviatedHash} · {commit.authorName} ·{' '}
        {formatCommitTimestamp(commit.authorDate, dateFormat)}
      </span>
      {renamedFrom && (
        <span className="gg-commit-list-meta gg-ellipsis">
          {renamedFrom} → {filePath}
        </span>
      )}
    </button>
  );
}
