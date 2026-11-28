import { useEffect, useRef, type MutableRefObject } from 'react';
import { acceptCompletion, autocompletion, type CompletionSource } from '@codemirror/autocomplete';
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { StandardSQL, sql } from '@codemirror/lang-sql';
import { HighlightStyle, bracketMatching, syntaxHighlighting } from '@codemirror/language';
import { EditorState, type Extension } from '@codemirror/state';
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

export interface SqlEditorProps {
  tabId?: string;
  value: string;
  onChange: (next: string) => void;
  onRun: () => void;
  catalog: SchemaCatalog | null;
  onDescribeObject?: DescribeObjectFn;
  insertRequest?: { seq: number; text: string } | null;
}

const d360HighlightStyle = HighlightStyle.define([
  { tag: tags.keyword, color: '#38bdf8', fontWeight: '600' },
  { tag: tags.string, color: '#86efac' },
  { tag: tags.number, color: '#f9a8d4' },
  { tag: tags.comment, color: '#6e819e', fontStyle: 'italic' },
  { tag: tags.operator, color: '#fbbf24' },
  { tag: tags.variableName, color: '#e6edf7' }
]);

const d360EditorTheme = EditorView.theme(
  {
    '&': {
      height: '100%',
      backgroundColor: 'var(--d360-bg-input, #0e141d)',
      color: 'var(--d360-text, #e6edf7)',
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
      caretColor: 'var(--d360-accent, #38bdf8)',
      padding: '8px 0'
    },
    '.cm-cursor, .cm-dropCursor': {
      borderLeftColor: 'var(--d360-accent, #38bdf8)',
      borderLeftWidth: '2px'
    },
    '&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection': {
      backgroundColor: 'rgba(56, 189, 248, 0.28)'
    },
    '.cm-gutters': {
      backgroundColor: 'var(--d360-bg-panel, #121822)',
      borderRight: '1px solid var(--d360-border, #232f42)',
      color: 'var(--d360-text-muted, #6e819e)'
    },
    '.cm-activeLine': {
      backgroundColor: 'rgba(56, 189, 248, 0.06)'
    },
    '.cm-activeLineGutter': {
      backgroundColor: 'rgba(56, 189, 248, 0.08)',
      color: 'var(--d360-text, #e6edf7)'
    },
    '.cm-tooltip': {
      backgroundColor: 'var(--d360-bg-elevated, #18202e)',
      border: '1px solid var(--d360-border-strong, #32435e)',
      borderRadius: '6px',
      boxShadow: '0 8px 24px rgba(0, 0, 0, 0.45)',
      color: 'var(--d360-text, #e6edf7)',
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
      backgroundColor: 'rgba(56, 189, 248, 0.2)',
      color: 'var(--d360-text, #e6edf7)'
    },
    '.cm-completionMatchedText': {
      color: 'var(--d360-accent, #38bdf8)',
      fontWeight: '700',
      textDecoration: 'none'
    },
    '.cm-completionDetail': {
      marginLeft: 'auto',
      paddingLeft: '12px',
      fontSize: '11px',
      fontStyle: 'normal',
      color: 'var(--d360-text-muted, #6e819e)'
    },
    '.cm-completionInfo': {
      padding: '6px 10px',
      fontSize: '11.5px',
      color: 'var(--d360-text-sec, #9fb0c9)',
      borderColor: 'var(--d360-border-strong, #32435e)'
    }
  },
  { dark: true }
);

function createSqlEditorExtensions(params: {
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
    d360EditorTheme,
    tooltips({ position: 'fixed' }),
    lineNumbers(),
    drawSelection(),
    history(),
    bracketMatching(),
    highlightActiveLine(),
    sql({ dialect: StandardSQL, upperCaseKeywords: true }),
    autocompletion({
      override: [params.completionSource],
      activateOnTyping: true,
      maxRenderedOptions: 60,
      icons: true
    }),
    syntaxHighlighting(d360HighlightStyle),
    placeholder('SELECT * FROM ssot__Individual__dlm LIMIT 50'),
    editorKeymap,
    keymap.of([...defaultKeymap, ...historyKeymap]),
    EditorView.updateListener.of((update) => {
      if (update.docChanged) {
        params.onChangeRef.current(update.state.doc.toString());
      }
    })
  ];
}

/**
 * Deep UI module wrapping CodeMirror 6 with Data 360 SQL syntax highlighting,
 * context-aware object/field autocomplete, per-tab isolated undo history, and Ctrl/Cmd+Enter run shortcut.
 */
export function SqlEditor({
  tabId = 'default',
  value,
  onChange,
  onRun,
  catalog,
  onDescribeObject,
  insertRequest
}: SqlEditorProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorView | null>(null);
  const tabStatesRef = useRef(new Map<string, EditorState>());
  const activeTabIdRef = useRef(tabId);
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
      describeObject: (objectName) =>
        onDescribeObjectRef.current ? onDescribeObjectRef.current(objectName) : Promise.resolve(null)
    });
  }

  const createTabState = (doc: string) =>
    EditorState.create({
      doc,
      extensions: createSqlEditorExtensions({
        completionSource: completionSourceRef.current!,
        onRunRef,
        onChangeRef
      })
    });

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const state = createTabState(value);
    tabStatesRef.current.set(activeTabIdRef.current, state);
    const view = new EditorView({ state, parent: host });
    viewRef.current = view;
    return () => {
      view.destroy();
      viewRef.current = null;
      tabStatesRef.current.clear();
    };
  }, []);

  // Swap per-tab EditorState so undo history never leaks across SQL tabs.
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    if (activeTabIdRef.current !== tabId) {
      tabStatesRef.current.set(activeTabIdRef.current, view.state);
      activeTabIdRef.current = tabId;
      const saved = tabStatesRef.current.get(tabId);
      const nextState = saved && saved.doc.toString() === value ? saved : createTabState(value);
      tabStatesRef.current.set(tabId, nextState);
      view.setState(nextState);
    } else if (view.state.doc.toString() !== value) {
      const current = view.state.doc.toString();
      view.dispatch({ changes: { from: 0, to: current.length, insert: value } });
    }
  }, [tabId, value]);

  // Insert object/field identifier from Schema Explorer at the active cursor position.
  useEffect(() => {
    const view = viewRef.current;
    if (!view || !insertRequest?.text) return;
    const sel = view.state.selection.main;
    view.dispatch({
      changes: { from: sel.from, to: sel.to, insert: insertRequest.text },
      selection: { anchor: sel.from + insertRequest.text.length }
    });
    view.focus();
  }, [insertRequest]);

  return <div className="d360-cm-host" ref={hostRef} data-testid="d360-sql-editor" />;
}
