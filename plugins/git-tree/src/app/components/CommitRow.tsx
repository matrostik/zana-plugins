import React from 'react';
import type {
  GitGraphColumnWidths,
  GitGraphGlobalSettings,
  IssueLinkingRule
} from '../../server/types.js';
import {
  formatCommitTimestamp,
  tokenizeCommitMessage,
  type PositionedCommit
} from '../graph-layout.js';
import type { ContextMenuTarget } from './ContextMenu.js';
import { RefBadge } from './RefBadge.js';

/** Fixes a column to a width, or lets it fill the free space when there is none. */
export function columnStyle(width: number | undefined, padding: string): React.CSSProperties {
  const size: React.CSSProperties =
    width === undefined
      ? { flex: '1 1 0px', minWidth: '150px' }
      : {
          width: `${width}px`,
          minWidth: `${width}px`,
          maxWidth: `${width}px`,
          flex: `0 0 ${width}px`
        };
  return { ...size, padding, boxSizing: 'border-box' };
}

function CommitSubject({ text, rules }: { text: string; rules: readonly IssueLinkingRule[] }) {
  return tokenizeCommitMessage(text, rules).map((token, idx) => {
    if (token.kind === 'code') {
      return (
        <code
          key={idx}
          style={{
            background: 'rgba(255,255,255,0.08)',
            padding: '0 4px',
            borderRadius: '3px',
            fontSize: '11px'
          }}
        >
          {token.text}
        </code>
      );
    }
    if (token.kind === 'link' && token.href) {
      return (
        <a
          key={idx}
          href={token.href}
          target="_blank"
          rel="noreferrer"
          onClick={(e) => e.stopPropagation()}
          style={{ color: 'var(--accent-color, #4da3ff)' }}
        >
          {token.text}
        </a>
      );
    }
    return <React.Fragment key={idx}>{token.text}</React.Fragment>;
  });
}

export interface CommitRowProps {
  node: PositionedCommit;
  graphWidth: number;
  widths: GitGraphColumnWidths;
  settings: GitGraphGlobalSettings;
  issueRules: readonly IssueLinkingRule[];
  isSelected: boolean;
  isCompared: boolean;
  isMatch: boolean;
  onClick: (hash: string, withModifier: boolean) => void;
  onOpenMenu: (target: ContextMenuTarget) => void;
  onCheckoutBranch: (branchName: string) => void;
}

function menuTarget(node: PositionedCommit, x: number, y: number): ContextMenuTarget {
  const { commit } = node;
  if (commit.isUncommitted) return { kind: 'uncommitted', commit, x, y };
  if (commit.isStash && commit.stashSelector) {
    return { kind: 'stash', commit, selector: commit.stashSelector, x, y };
  }
  return { kind: 'commit', commit, x, y };
}

export function CommitRow({
  node,
  graphWidth,
  widths,
  settings,
  issueRules,
  isSelected,
  isCompared,
  isMatch,
  onClick,
  onOpenMenu,
  onCheckoutBranch
}: CommitRowProps) {
  const { commit } = node;
  const isMuted =
    (settings.muteNonAncestors && !node.isAncestorOfHead) ||
    (settings.muteMergeCommits && node.isMerge);
  const date = settings.dateType === 'commit' ? commit.commitDate : commit.authorDate;
  const className = [
    'gg-commit-row',
    isSelected && 'selected',
    isCompared && 'compared',
    isMuted && 'muted',
    isMatch && 'search-match',
    commit.isUncommitted && 'uncommitted'
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className={className}
      onClick={(e) => onClick(commit.hash, e.ctrlKey || e.metaKey)}
      onContextMenu={(e) => {
        e.preventDefault();
        onOpenMenu(menuTarget(node, e.clientX, e.clientY));
      }}
      data-testid={`gg-commit-row-${commit.abbreviatedHash}`}
    >
      <div className="gg-graph-spacer" style={columnStyle(graphWidth, '0')} />
      <div className="gg-commit-desc" style={columnStyle(widths.description, '0 8px')}>
        {commit.refs.map((ref, idx) => (
          <RefBadge
            key={`${ref.type}:${ref.remote ?? ''}:${ref.name}:${idx}`}
            commit={commit}
            gitRef={ref}
            onOpenMenu={onOpenMenu}
            onCheckoutBranch={onCheckoutBranch}
          />
        ))}
        <span className="gg-commit-subject">
          <CommitSubject text={commit.subject} rules={issueRules} />
        </span>
      </div>
      <div className="gg-commit-date" style={columnStyle(widths.date, '0 6px')}>
        {commit.isUncommitted ? 'Working Tree' : formatCommitTimestamp(date, settings.dateFormat)}
      </div>
      <div
        className="gg-commit-author"
        style={columnStyle(widths.author, '0 6px')}
        title={commit.authorEmail}
      >
        {commit.authorName}
      </div>
      <div
        className="gg-commit-hash"
        style={{ ...columnStyle(widths.commit, '0 6px'), textAlign: 'right' }}
      >
        {commit.abbreviatedHash}
      </div>
    </div>
  );
}
