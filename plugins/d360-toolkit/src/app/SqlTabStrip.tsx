import { useEffect, useRef, useState, type DragEvent, type KeyboardEvent, type RefObject } from 'react';
import type { SqlTabRecord } from '../shared/types.ts';
import { D360_TAB_DRAG_MIME, moveTabIdByOffset, reorderTabIds } from './ui-utils.ts';

export interface SqlTabStripProps {
  tabs: SqlTabRecord[];
  activeTabId: string;
  runningTabIds: ReadonlySet<string>;
  drawer: 'none' | 'saved' | 'history';
  savedCount: number;
  historyCount: number;
  onSelectTab: (id: string) => void;
  onNewTab: () => void;
  onRenameTab: (tab: SqlTabRecord, nextTitle: string) => void;
  onCloseTab: (id: string) => void;
  onReorderTabs: (nextTabIds: string[]) => void;
  onToggleDrawer: (target: 'saved' | 'history') => void;
}

interface DropIndicator {
  tabId: string;
  placement: 'before' | 'after';
}

interface TabRenameBinding {
  active: boolean;
  draft: string;
  inputRef: RefObject<HTMLInputElement | null>;
  onStart: () => void;
  onDraftChange: (value: string) => void;
  onCommit: () => void;
  onCancel: () => void;
}

function computeDropPlacement(e: DragEvent<HTMLDivElement>): 'before' | 'after' {
  const rect = e.currentTarget.getBoundingClientRect();
  return rect.width > 0 && e.clientX >= rect.left + rect.width / 2 ? 'after' : 'before';
}

function useTabDragReorder(tabs: SqlTabRecord[], onReorderTabs: (nextTabIds: string[]) => void) {
  const draggingIdRef = useRef<string | null>(null);
  const [draggingTabId, setDraggingTabId] = useState<string | null>(null);
  const [dropIndicator, setDropIndicator] = useState<DropIndicator | null>(null);

  const clearDragState = () => {
    draggingIdRef.current = null;
    setDraggingTabId(null);
    setDropIndicator(null);
  };

  const isTabDrag = (e: DragEvent): boolean =>
    Boolean(draggingIdRef.current) || Array.from(e.dataTransfer?.types ?? []).includes(D360_TAB_DRAG_MIME);

  const handleDragStart = (e: DragEvent<HTMLDivElement>, tab: SqlTabRecord, disabled: boolean) => {
    if (disabled || tabs.length <= 1) {
      e.preventDefault();
      return;
    }
    draggingIdRef.current = tab.id;
    setDraggingTabId(tab.id);
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData(D360_TAB_DRAG_MIME, tab.id);
    }
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>, targetTabId: string) => {
    if (!isTabDrag(e)) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
    if (draggingIdRef.current && draggingIdRef.current === targetTabId) {
      setDropIndicator(null);
      return;
    }
    const placement = computeDropPlacement(e);
    setDropIndicator((prev) =>
      prev && prev.tabId === targetTabId && prev.placement === placement ? prev : { tabId: targetTabId, placement }
    );
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>, targetTabId: string) => {
    if (!isTabDrag(e)) return;
    e.preventDefault();
    e.stopPropagation();
    const draggedId = e.dataTransfer?.getData(D360_TAB_DRAG_MIME)?.trim() || draggingIdRef.current || '';
    const placement = dropIndicator?.tabId === targetTabId ? dropIndicator.placement : computeDropPlacement(e);
    clearDragState();
    const nextOrder = reorderTabIds(tabs.map((t) => t.id), draggedId, targetTabId, placement);
    if (nextOrder) onReorderTabs(nextOrder);
  };

  return { draggingTabId, dropIndicator, clearDragState, handleDragStart, handleDragOver, handleDrop };
}

function handleTabKeyboardAction(
  e: KeyboardEvent<HTMLDivElement>,
  tabs: SqlTabRecord[],
  tab: SqlTabRecord,
  isRenaming: boolean,
  onSelectTab: (id: string) => void,
  onReorderTabs: (nextTabIds: string[]) => void
): void {
  if (isRenaming) return;
  if (e.altKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
    e.preventDefault();
    const nextOrder = moveTabIdByOffset(tabs.map((t) => t.id), tab.id, e.key === 'ArrowLeft' ? -1 : 1);
    if (nextOrder) onReorderTabs(nextOrder);
    return;
  }
  if ((e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) {
    e.preventDefault();
    onSelectTab(tab.id);
  }
}

function SqlTabRenameInput({ rename }: { rename: TabRenameBinding }) {
  return (
    <input
      ref={rename.inputRef}
      className="d360-doc-tab-input"
      aria-label="Rename query tab"
      value={rename.draft}
      onClick={(e) => e.stopPropagation()}
      onChange={(e) => rename.onDraftChange(e.target.value)}
      onBlur={rename.onCommit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          rename.onCommit();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          rename.onCancel();
        }
      }}
    />
  );
}

function SqlTabActions({
  title,
  canClose,
  canMoveLeft,
  canMoveRight,
  onMoveLeft,
  onMoveRight,
  onStartRename,
  onClose
}: {
  title: string;
  canClose: boolean;
  canMoveLeft: boolean;
  canMoveRight: boolean;
  onMoveLeft: () => void;
  onMoveRight: () => void;
  onStartRename: () => void;
  onClose: () => void;
}) {
  return (
    <span className="d360-doc-tab-actions">
      {canClose && (
        <>
          <button
            type="button"
            className="d360-doc-tab-btn"
            disabled={!canMoveLeft}
            aria-label={`Move ${title} left`}
            title={`Move ${title} left`}
            onClick={(e) => {
              e.stopPropagation();
              onMoveLeft();
            }}
          >
            <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M10 3.5L5.5 8L10 12.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <button
            type="button"
            className="d360-doc-tab-btn"
            disabled={!canMoveRight}
            aria-label={`Move ${title} right`}
            title={`Move ${title} right`}
            onClick={(e) => {
              e.stopPropagation();
              onMoveRight();
            }}
          >
            <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M6 3.5L10.5 8L6 12.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </>
      )}
      <button
        type="button"
        className="d360-doc-tab-btn"
        aria-label={`Rename ${title}`}
        title={`Rename ${title}`}
        onClick={(e) => {
          e.stopPropagation();
          onStartRename();
        }}
      >
        <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path
            d="M11.5 2.5L13.5 4.5L5.5 12.5L2.5 13.5L3.5 10.5L11.5 2.5Z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </svg>
      </button>
      <button
        type="button"
        className="d360-doc-tab-btn d360-doc-tab-close"
        disabled={!canClose}
        aria-label={`Close ${title}`}
        title={canClose ? `Close ${title}` : 'At least one query tab must remain open'}
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
      >
        <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M4 4L12 12M12 4L4 12" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
        </svg>
      </button>
    </span>
  );
}

function SqlTabItem({
  tab,
  isActive,
  isDragging,
  isRunning,
  dropPlacement,
  canModifyOrder,
  canMoveLeft,
  canMoveRight,
  rename,
  onSelect,
  onMoveLeft,
  onMoveRight,
  onClose,
  onKeyDown,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd
}: {
  tab: SqlTabRecord;
  isActive: boolean;
  isDragging: boolean;
  isRunning: boolean;
  dropPlacement: 'before' | 'after' | null;
  canModifyOrder: boolean;
  canMoveLeft: boolean;
  canMoveRight: boolean;
  rename: TabRenameBinding;
  onSelect: () => void;
  onMoveLeft: () => void;
  onMoveRight: () => void;
  onClose: () => void;
  onKeyDown: (e: KeyboardEvent<HTMLDivElement>) => void;
  onDragStart: (e: DragEvent<HTMLDivElement>) => void;
  onDragOver: (e: DragEvent<HTMLDivElement>) => void;
  onDrop: (e: DragEvent<HTMLDivElement>) => void;
  onDragEnd: () => void;
}) {
  const dropClass = dropPlacement === 'before' ? ' drop-before' : dropPlacement === 'after' ? ' drop-after' : '';
  return (
    <div
      role="tab"
      aria-selected={isActive}
      tabIndex={rename.active ? -1 : 0}
      draggable={!rename.active && canModifyOrder}
      data-tab-id={tab.id}
      className={`d360-doc-tab ${isActive ? 'active' : ''}${isDragging ? ' dragging' : ''}${dropClass}`}
      onClick={onSelect}
      onKeyDown={onKeyDown}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      onDragEnd={onDragEnd}
    >
      {isRunning && (
        <span className="d360-tab-running-dot" aria-label={`Query running in ${tab.title}`} title="Query running…" />
      )}
      {rename.active ? (
        <SqlTabRenameInput rename={rename} />
      ) : (
        <span
          className="d360-doc-tab-title"
          title={
            canModifyOrder
              ? `${tab.title} (double-click to rename · drag or Alt+←/→ to reorder)`
              : `${tab.title} (double-click to rename)`
          }
          onDoubleClick={(e) => {
            e.stopPropagation();
            rename.onStart();
          }}
        >
          {tab.title}
        </span>
      )}
      {!rename.active && (
        <SqlTabActions
          title={tab.title}
          canClose={canModifyOrder}
          canMoveLeft={canMoveLeft}
          canMoveRight={canMoveRight}
          onMoveLeft={onMoveLeft}
          onMoveRight={onMoveRight}
          onStartRename={rename.onStart}
          onClose={onClose}
        />
      )}
    </div>
  );
}

function SqlDrawerButtons({
  drawer,
  savedCount,
  historyCount,
  onToggleDrawer
}: {
  drawer: 'none' | 'saved' | 'history';
  savedCount: number;
  historyCount: number;
  onToggleDrawer: (target: 'saved' | 'history') => void;
}) {
  return (
    <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
      <button
        type="button"
        className={`d360-btn d360-btn-sm ${drawer === 'saved' ? 'd360-btn-primary' : ''}`}
        onClick={() => onToggleDrawer('saved')}
      >
        ★ Saved ({savedCount})
      </button>
      <button
        type="button"
        className={`d360-btn d360-btn-sm ${drawer === 'history' ? 'd360-btn-primary' : ''}`}
        onClick={() => onToggleDrawer('history')}
      >
        ◷ History ({historyCount})
      </button>
    </div>
  );
}

function useTabRename(onRenameTab: (tab: SqlTabRecord, nextTitle: string) => void) {
  const [renamingTabId, setRenamingTabId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const renameInputRef = useRef<HTMLInputElement | null>(null);
  const cancelledRenameRef = useRef(false);

  useEffect(() => {
    if (renamingTabId && renameInputRef.current) {
      renameInputRef.current.focus();
      renameInputRef.current.select();
    }
  }, [renamingTabId]);

  const startRename = (tab: SqlTabRecord) => {
    cancelledRenameRef.current = false;
    setRenamingTabId(tab.id);
    setRenameDraft(tab.title);
  };

  const commitRename = (tab: SqlTabRecord) => {
    if (cancelledRenameRef.current) {
      cancelledRenameRef.current = false;
      setRenamingTabId(null);
      return;
    }
    const next = renameDraft.trim();
    setRenamingTabId(null);
    if (next && next !== tab.title) onRenameTab(tab, next);
  };

  const cancelRename = () => {
    cancelledRenameRef.current = true;
    setRenamingTabId(null);
  };

  const getRenameBinding = (tab: SqlTabRecord): TabRenameBinding => ({
    active: renamingTabId === tab.id,
    draft: renameDraft,
    inputRef: renameInputRef,
    onStart: () => startRename(tab),
    onDraftChange: setRenameDraft,
    onCommit: () => commitRename(tab),
    onCancel: cancelRename
  });

  return { renamingTabId, getRenameBinding };
}

export function SqlTabStrip({
  tabs,
  activeTabId,
  runningTabIds,
  drawer,
  savedCount,
  historyCount,
  onSelectTab,
  onNewTab,
  onRenameTab,
  onCloseTab,
  onReorderTabs,
  onToggleDrawer
}: SqlTabStripProps) {
  const { renamingTabId, getRenameBinding } = useTabRename(onRenameTab);
  const drag = useTabDragReorder(tabs, onReorderTabs);
  const canModifyOrder = tabs.length > 1;
  const tabIds = tabs.map((t) => t.id);

  const moveTab = (tabId: string, offset: -1 | 1) => {
    const nextOrder = moveTabIdByOffset(tabIds, tabId, offset);
    if (nextOrder) onReorderTabs(nextOrder);
  };

  return (
    <div className="d360-tab-strip">
      <div className="d360-doc-tabs" role="tablist" aria-label="SQL Query Tabs">
        {tabs.map((tab, index) => {
          const isRenaming = renamingTabId === tab.id;
          return (
            <SqlTabItem
              key={tab.id}
              tab={tab}
              isActive={tab.id === activeTabId}
              isDragging={drag.draggingTabId === tab.id}
              isRunning={runningTabIds.has(tab.id)}
              dropPlacement={drag.dropIndicator?.tabId === tab.id ? drag.dropIndicator.placement : null}
              canModifyOrder={canModifyOrder}
              canMoveLeft={index > 0}
              canMoveRight={index < tabs.length - 1}
              rename={getRenameBinding(tab)}
              onSelect={() => onSelectTab(tab.id)}
              onMoveLeft={() => moveTab(tab.id, -1)}
              onMoveRight={() => moveTab(tab.id, 1)}
              onClose={() => onCloseTab(tab.id)}
              onKeyDown={(e) => handleTabKeyboardAction(e, tabs, tab, isRenaming, onSelectTab, onReorderTabs)}
              onDragStart={(e) => drag.handleDragStart(e, tab, isRenaming)}
              onDragOver={(e) => drag.handleDragOver(e, tab.id)}
              onDrop={(e) => drag.handleDrop(e, tab.id)}
              onDragEnd={drag.clearDragState}
            />
          );
        })}
        <button type="button" className="d360-btn d360-btn-sm" onClick={onNewTab}>
          + Tab
        </button>
      </div>
      <SqlDrawerButtons
        drawer={drawer}
        savedCount={savedCount}
        historyCount={historyCount}
        onToggleDrawer={onToggleDrawer}
      />
    </div>
  );
}
