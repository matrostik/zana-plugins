import type { GitCommitNode, GitRefBadge } from '../../server/types.js';
import type { ContextMenuTarget } from './ContextMenu.js';

export interface RefBadgeProps {
  commit: GitCommitNode;
  gitRef: GitRefBadge;
  onOpenMenu: (target: ContextMenuTarget) => void;
  onCheckoutBranch: (branchName: string) => void;
}

function describeRef(ref: GitRefBadge): {
  className: string;
  icon: string;
  name: string;
  title: string;
} {
  switch (ref.type) {
    case 'head':
      return {
        className: `gg-ref-head ${ref.isHead ? 'is-current' : ''}`,
        icon: ref.isHead ? '●' : '⑂',
        name: ref.name,
        title: ref.isHead
          ? `Current branch: ${ref.name}`
          : `Branch: ${ref.name} (Double-click to checkout)`
      };
    case 'remote': {
      const name = ref.remote ? `${ref.remote}/${ref.name}` : ref.name;
      return { className: 'gg-ref-remote', icon: '☁', name, title: `Remote branch: ${name}` };
    }
    case 'tag':
      return { className: 'gg-ref-tag', icon: '🏷', name: ref.name, title: `Tag: ${ref.name}` };
    case 'stash':
      return { className: 'gg-ref-stash', icon: '📦', name: ref.name, title: `Stash: ${ref.name}` };
  }
}

function menuTarget(
  commit: GitCommitNode,
  ref: GitRefBadge,
  position: { x: number; y: number }
): ContextMenuTarget {
  switch (ref.type) {
    case 'head':
      return { kind: 'branch', commit, ref, ...position };
    case 'remote':
      return { kind: 'remote-branch', commit, ref, ...position };
    case 'tag':
      return { kind: 'tag', commit, ref, ...position };
    case 'stash':
      return { kind: 'stash', commit, selector: ref.selector || ref.name, ...position };
  }
}

/** A branch, remote branch, tag, or stash label on a commit row. */
export function RefBadge({ commit, gitRef, onOpenMenu, onCheckoutBranch }: RefBadgeProps) {
  const { className, icon, name, title } = describeRef(gitRef);
  return (
    <span
      className={`gg-ref-badge ${className}`}
      title={title}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onOpenMenu(menuTarget(commit, gitRef, { x: e.clientX, y: e.clientY }));
      }}
      onDoubleClick={(e) => {
        e.stopPropagation();
        if (gitRef.type === 'head' && !gitRef.isHead) onCheckoutBranch(gitRef.name);
      }}
    >
      <span className="gg-ref-icon">{icon}</span>
      <span className="gg-ref-name">{name}</span>
    </span>
  );
}
