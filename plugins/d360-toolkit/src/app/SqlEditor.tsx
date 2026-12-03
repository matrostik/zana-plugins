import { useEffect, useRef, type MutableRefObject } from 'react';
import { acceptCompletion, autocompletion, type CompletionSource } from '@codemirror/autocomplete';
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { StandardSQL, sql } from '@codemirror/lang-sql';
import { HighlightStyle, bracketMatching, syntaxHighlighting } from '@codemirror/language';
import { Compartment, EditorState, type Extension } from '@codemirror/state';
import {
  EditorView,
  drawSelection,
  highlightActiveLine,
  keymap,
  lineNumbers,
  placeholder,
  tooltips
} from '@codemirror/view';
import { tags } from '@lezer/highlight';
import type { SchemaCatalog } from '../shared/types.ts';
import { createD360SqlCompletionSource, type DescribeObjectFn } from './sql-autocomplete.ts';
import {
  editorCacheKey,
  loadCachedEditorState,
  saveCachedEditorState,
  type CachedEditorTabState
} from './sqlWorkbenchStateStore.ts';
import { D360_OBJECT_DRAG_MIME } from './ui-utils.ts';

export interface SqlEditorProps {
  /** Optional workbench scope key; when set, per-tab CodeMirror undo/cursor state survives unmounts. */
  contextKey?: string;
  tabId?: string;
  value: string;
  onChange: (next: string) => void;
  onRun: () => void;
  catalog: SchemaCatalog | null;
  onDescribeObject?: DescribeObjectFn;
  insertRequest?: { seq: number; text: string } | null;
}

const d360HighlightStyle = HighlightStyle.define([
  { tag: tags.keyword, color: 'var(--d360-sql-kw, #0b57d0)', fontWeight: '600' },
  { tag: tags.string, color: 'var(--d360-sql-str, #0f766e)' },
  { tag: tags.number, color: 'var(--d360-sql-num, #9a3412)' },
  { tag: tags.comment, color: 'var(--d360-sql-cmt, #64748b)', fontStyle: 'italic' },
  { tag: tags.operator, color: 'var(--d360-sql-op, #475569)' },
  { tag: tags.variableName, color: 'var(--d360-sql-var, #111827)' }
]);

const d360EditorTheme = EditorView.theme({
  '&': {
    height: '100%',
    backgroundColor: 'var(--d360-bg-code, #fafbfd)',
    color: 'var(--d360-text, #111827)',
    fontFamily: 'var(--d360-mono)',
    fontSize: '12.5px'
  },
  '.cm-scroller': {
    cursor: 'text',
    fontFamily: 'var(--d360-mono)',
    overflow: 'auto'
  },
  '.cm-content': {
    cursor: 'text',
    caretColor: 'var(--d360-accent, #0b57d0)',
    padding: '10px 0'
  },
  '.cm-cursor, .cm-dropCursor': {
    borderLeftColor: 'var(--d360-accent, #0b57d0)',
    borderLeftWidth: '2px'
  },
  '&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection': {
    backgroundColor: 'var(--d360-cm-selection, rgba(11, 87, 208, 0.18))'
  },
  '.cm-gutters': {
    backgroundColor: 'var(--d360-bg-panel, #ffffff)',
    borderRight: '1px solid var(--d360-border, #e0e5ee)',
    color: 'var(--d360-text-muted, #5b6779)'
  },
  '.cm-activeLine': {
    backgroundColor: 'var(--d360-cm-active-line, rgba(11, 87, 208, 0.05))'
  },
  '.cm-activeLineGutter': {
    backgroundColor: 'var(--d360-cm-active-gutter, rgba(11, 87, 208, 0.08))',
    color: 'var(--d360-text, #111827)'
  },
  '.cm-tooltip': {
    backgroundColor: 'var(--d360-bg-panel, #ffffff)',
    border: '1px solid var(--d360-border-strong, #c2cddd)',
    borderRadius: '7px',
    boxShadow: 'var(--d360-shadow-float, 0 8px 24px rgba(15, 23, 42, 0.1))',
    color: 'var(--d360-text, #111827)',
    zIndex: '50'
  },
  '.cm-tooltip.cm-tooltip-autocomplete > ul': {
    fontFamily: 'var(--d360-mono)',
    fontSize: '12px',
    maxHeight: '260px',
    minWidth: '240px',
    maxWidth: '520px',
    padding: '4px 0'
  },
  '.cm-tooltip.cm-tooltip-autocomplete > ul > li': {
    padding: '4px 10px',
    display: 'flex',
    alignItems: 'center',
    gap: '8px'
  },
  '.cm-tooltip-autocomplete ul li[aria-selected]': {
    backgroundColor: 'var(--d360-bg-active, #e4ecfb)',
    color: 'var(--d360-text, #111827)'
  },
  '.cm-completionMatchedText': {
    color: 'var(--d360-ds, #0b57d0)',
    fontWeight: '700',
    textDecoration: 'none'
  },
  '.cm-completionDetail': {
    marginLeft: 'auto',
    paddingLeft: '12px',
    fontSize: '11px',
    fontStyle: 'normal',
    color: 'var(--d360-text-muted, #5b6779)'
  },
  '.cm-completionInfo': {
    padding: '6px 10px',
    fontSize: '11.5px',
    color: 'var(--d360-text-sec, #475569)',
    borderColor: 'var(--d360-border-strong, #c2cddd)'
  }
});

function createDynamicSqlExtensions(params: {
  completionSource: CompletionSource;
  onRunRef: MutableRefObject<() => void>;
  onChangeRef: MutableRefObject<(next: string) => void>;
}): Extension[] {
  const editorKeymap = keymap.of([
    {
      key: 'Mod-Enter',
      run: () => {
        params.onRunRef.current();
        return true;
      }
    },
    {
      key: 'Tab',
      run: acceptCompletion
    }
  ]);

  return [
    autocompletion({
      override: [params.completionSource],
      activateOnTyping: true,
      maxRenderedOptions: 60,
      icons: true
    }),
    editorKeymap,
    EditorView.updateListener.of((update) => {
      if (update.docChanged) {
        params.onChangeRef.current(update.state.doc.toString());
      }
    })
  ];
}

function createStaticSqlExtensions(): Extension[] {
  return [
    d360EditorTheme,
    tooltips({ position: 'fixed' }),
    lineNumbers(),
    drawSelection(),
    history(),
    bracketMatching(),
    highlightActiveLine(),
    sql({ dialect: StandardSQL, upperCaseKeywords: true }),
    syntaxHighlighting(d360HighlightStyle),
    placeholder('SELECT * FROM ssot__Individual__dlm LIMIT 50'),
    keymap.of([...defaultKeymap, ...historyKeymap]),
    EditorView.domEventHandlers({
      dragover: (event) => {
        const types = Array.from(event.dataTransfer?.types ?? []);
        if (types.includes(D360_OBJECT_DRAG_MIME)) {
          event.preventDefault();
          return true;
        }
        return false;
      },
      drop: (event) => {
        const types = Array.from(event.dataTransfer?.types ?? []);
        if (types.includes(D360_OBJECT_DRAG_MIME)) {
          event.preventDefault();
          return true;
        }
        return false;
      }
    })
  ];
}

interface EditorSessionRefs {
  viewRef: MutableRefObject<EditorView | null>;
  localStore: Map<string, CachedEditorTabState>;
  activeKeyRef: MutableRefObject<string>;
  activePersistentRef: MutableRefObject<boolean>;
  activeCompartmentRef: MutableRefObject<Compartment | null>;
}

function writeCachedTabEntry(
  cacheKey: string,
  entry: CachedEditorTabState,
  persistent: boolean,
  localStore: Map<string, CachedEditorTabState>
): void {
  if (persistent) {
    saveCachedEditorState(cacheKey, entry);
  } else {
    localStore.set(cacheKey, entry);
  }
}

function resolveCachedTabEntry(params: {
  cacheKey: string;
  doc: string;
  persistent: boolean;
  localStore: Map<string, CachedEditorTabState>;
  dynamicExtensions: Extension[];
}): CachedEditorTabState {
  const { cacheKey, doc, persistent, localStore, dynamicExtensions } = params;
  const saved = persistent ? loadCachedEditorState(cacheKey) : localStore.get(cacheKey);
  if (saved && saved.state.doc.toString() === doc) {
    const reconfigured = saved.state.update({
      effects: saved.compartment.reconfigure(dynamicExtensions)
    }).state;
    const updated = { state: reconfigured, compartment: saved.compartment };
    writeCachedTabEntry(cacheKey, updated, persistent, localStore);
    return updated;
  }
  const compartment = new Compartment();
  const created: CachedEditorTabState = {
    compartment,
    state: EditorState.create({
      doc,
      extensions: [...createStaticSqlExtensions(), compartment.of(dynamicExtensions)]
    })
  };
  writeCachedTabEntry(cacheKey, created, persistent, localStore);
  return created;
}

function mountEditorView(
  host: HTMLDivElement,
  refs: EditorSessionRefs,
  initialDoc: string,
  dynamicExtensions: Extension[]
): () => void {
  const entry = resolveCachedTabEntry({
    cacheKey: refs.activeKeyRef.current,
    doc: initialDoc,
    persistent: refs.activePersistentRef.current,
    localStore: refs.localStore,
    dynamicExtensions
  });
  refs.activeCompartmentRef.current = entry.compartment;
  const view = new EditorView({ state: entry.state, parent: host });
  refs.viewRef.current = view;
  return () => {
    if (refs.activeCompartmentRef.current && refs.activePersistentRef.current) {
      saveCachedEditorState(refs.activeKeyRef.current, {
        state: view.state,
        compartment: refs.activeCompartmentRef.current
      });
    }
    view.destroy();
    refs.viewRef.current = null;
    refs.localStore.clear();
  };
}

function syncEditorViewToTarget(
  refs: EditorSessionRefs,
  nextCacheKey: string,
  persistent: boolean,
  value: string,
  dynamicExtensions: Extension[]
): void {
  const view = refs.viewRef.current;
  if (!view) return;
  if (refs.activeKeyRef.current !== nextCacheKey) {
    if (refs.activeCompartmentRef.current) {
      writeCachedTabEntry(
        refs.activeKeyRef.current,
        { state: view.state, compartment: refs.activeCompartmentRef.current },
        refs.activePersistentRef.current,
        refs.localStore
      );
    }
    refs.activeKeyRef.current = nextCacheKey;
    refs.activePersistentRef.current = persistent;
    const nextEntry = resolveCachedTabEntry({
      cacheKey: nextCacheKey,
      doc: value,
      persistent,
      localStore: refs.localStore,
      dynamicExtensions
    });
    refs.activeCompartmentRef.current = nextEntry.compartment;
    view.setState(nextEntry.state);
  } else if (view.state.doc.toString() !== value) {
    const current = view.state.doc.toString();
    view.dispatch({ changes: { from: 0, to: current.length, insert: value } });
  }
}

function applyInsertRequest(view: EditorView | null, insertRequest?: { seq: number; text: string } | null): void {
  if (!view || !insertRequest?.text) return;
  const sel = view.state.selection.main;
  view.dispatch({
    changes: { from: sel.from, to: sel.to, insert: insertRequest.text },
    selection: { anchor: sel.from + insertRequest.text.length }
  });
  view.focus();
}

/**
 * Manages CodeMirror 6 view lifecycle, per-tab/context EditorState caching,
 * dynamic callback compartment rebinding, and identifier insertion.
 */
function useCachedSqlEditor({
  contextKey,
  tabId = 'default',
  value,
  onChange,
  onRun,
  catalog,
  onDescribeObject,
  insertRequest
}: SqlEditorProps): MutableRefObject<HTMLDivElement | null> {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const refs: EditorSessionRefs = {
    viewRef: useRef<EditorView | null>(null),
    localStore: useRef(new Map<string, CachedEditorTabState>()).current,
    activeKeyRef: useRef(editorCacheKey(contextKey, tabId)),
    activePersistentRef: useRef(Boolean(contextKey)),
    activeCompartmentRef: useRef<Compartment | null>(null)
  };

  const catalogRef = useRef<SchemaCatalog | null>(catalog);
  const onDescribeObjectRef = useRef<DescribeObjectFn | undefined>(onDescribeObject);
  const onChangeRef = useRef(onChange);
  const onRunRef = useRef(onRun);
  catalogRef.current = catalog;
  onDescribeObjectRef.current = onDescribeObject;
  onChangeRef.current = onChange;
  onRunRef.current = onRun;

  const completionSourceRef = useRef<CompletionSource | null>(null);
  if (!completionSourceRef.current) {
    completionSourceRef.current = createD360SqlCompletionSource({
      getCatalog: () => catalogRef.current,
      describeObject: (name) =>
        onDescribeObjectRef.current ? onDescribeObjectRef.current(name) : Promise.resolve(null)
    });
  }

  const getDynamicExtensions = () =>
    createDynamicSqlExtensions({ completionSource: completionSourceRef.current!, onRunRef, onChangeRef });

  useEffect(() => {
    if (!hostRef.current) return;
    return mountEditorView(hostRef.current, refs, value, getDynamicExtensions());
  }, []);

  useEffect(() => {
    syncEditorViewToTarget(refs, editorCacheKey(contextKey, tabId), Boolean(contextKey), value, getDynamicExtensions());
  }, [contextKey, tabId, value]);

  useEffect(() => {
    applyInsertRequest(refs.viewRef.current, insertRequest);
  }, [insertRequest]);

  return hostRef;
}

/**
 * Deep UI module wrapping CodeMirror 6 with Data 360 SQL syntax highlighting,
 * context-aware object/field autocomplete, per-tab isolated undo history (persisted
 * across unmounts when `contextKey` is provided), and Ctrl/Cmd+Enter run shortcut.
 */
export function SqlEditor(props: SqlEditorProps) {
  const hostRef = useCachedSqlEditor(props);
  return <div className="d360-cm-host" ref={hostRef} data-testid="d360-sql-editor" />;
}
