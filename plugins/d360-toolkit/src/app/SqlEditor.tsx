import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { autocompletion } from '@codemirror/autocomplete';
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { StandardSQL, sql } from '@codemirror/lang-sql';
import { HighlightStyle, bracketMatching, syntaxHighlighting } from '@codemirror/language';
import { Compartment, EditorState, type Extension } from '@codemirror/state';
import { EditorView, highlightActiveLine, keymap, lineNumbers, placeholder } from '@codemirror/view';
import { tags } from '@lezer/highlight';
import type { SchemaCatalog } from '../shared/types.ts';

export interface SqlEditorProps {
  tabId?: string;
  value: string;
  onChange: (next: string) => void;
  onRun: () => void;
  catalog: SchemaCatalog | null;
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

function buildSqlSchemaMap(catalog: SchemaCatalog | null): Record<string, string[]> {
  if (!catalog) return {};
  const map: Record<string, string[]> = {};
  for (const obj of catalog.objects) {
    map[obj.name] = obj.fields.map((f) => f.name);
  }
  return map;
}

function createSqlEditorExtensions(params: {
  sqlCompartment: Compartment;
  schemaMap: Record<string, string[]>;
  onRunRef: MutableRefObject<() => void>;
  onChangeRef: MutableRefObject<(next: string) => void>;
}): Extension[] {
  const runKeymap = keymap.of([
    {
      key: 'Mod-Enter',
      run: () => {
        params.onRunRef.current();
        return true;
      }
    }
  ]);

  return [
    lineNumbers(),
    history(),
    bracketMatching(),
    highlightActiveLine(),
    autocompletion(),
    syntaxHighlighting(d360HighlightStyle),
    placeholder('SELECT * FROM ssot__Individual__dlm LIMIT 50'),
    params.sqlCompartment.of(
      sql({ dialect: StandardSQL, schema: params.schemaMap, upperCaseKeywords: true })
    ),
    runKeymap,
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
 * cached schema autocomplete, per-tab isolated undo history, and Ctrl/Cmd+Enter run shortcut.
 */
export function SqlEditor({ tabId = 'default', value, onChange, onRun, catalog, insertRequest }: SqlEditorProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorView | null>(null);
  const sqlCompartmentRef = useRef(new Compartment());
  const tabStatesRef = useRef(new Map<string, EditorState>());
  const activeTabIdRef = useRef(tabId);
  const onChangeRef = useRef(onChange);
  const onRunRef = useRef(onRun);
  onChangeRef.current = onChange;
  onRunRef.current = onRun;

  const schemaMap = useMemo(() => buildSqlSchemaMap(catalog), [catalog]);

  const createTabState = (doc: string) =>
    EditorState.create({
      doc,
      extensions: createSqlEditorExtensions({
        sqlCompartment: sqlCompartmentRef.current,
        schemaMap,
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

  // Reconfigure SQL schema completions when org/dataspace metadata updates.
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: sqlCompartmentRef.current.reconfigure(
        sql({ dialect: StandardSQL, schema: schemaMap, upperCaseKeywords: true })
      )
    });
  }, [schemaMap]);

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
