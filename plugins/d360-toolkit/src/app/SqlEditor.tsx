import { useEffect, useMemo, useRef } from 'react';
import { autocompletion } from '@codemirror/autocomplete';
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { StandardSQL, sql } from '@codemirror/lang-sql';
import { HighlightStyle, bracketMatching, syntaxHighlighting } from '@codemirror/language';
import { Compartment, EditorState } from '@codemirror/state';
import { EditorView, highlightActiveLine, keymap, lineNumbers, placeholder } from '@codemirror/view';
import { tags } from '@lezer/highlight';
import type { SchemaCatalog } from '../shared/types.ts';

export interface SqlEditorProps {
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

/**
 * Deep UI module wrapping CodeMirror 6 with Data 360 SQL syntax highlighting,
 * cached schema autocomplete, and Ctrl/Cmd+Enter run shortcut.
 */
export function SqlEditor({ value, onChange, onRun, catalog, insertRequest }: SqlEditorProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorView | null>(null);
  const sqlCompartmentRef = useRef(new Compartment());
  const onChangeRef = useRef(onChange);
  const onRunRef = useRef(onRun);
  onChangeRef.current = onChange;
  onRunRef.current = onRun;

  const schemaMap = useMemo(() => buildSqlSchemaMap(catalog), [catalog]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const runKeymap = keymap.of([
      {
        key: 'Mod-Enter',
        run: () => {
          onRunRef.current();
          return true;
        }
      }
    ]);

    const state = EditorState.create({
      doc: value,
      extensions: [
        lineNumbers(),
        history(),
        bracketMatching(),
        highlightActiveLine(),
        autocompletion(),
        syntaxHighlighting(d360HighlightStyle),
        placeholder('SELECT * FROM ssot__Individual__dlm LIMIT 50'),
        sqlCompartmentRef.current.of(
          sql({ dialect: StandardSQL, schema: schemaMap, upperCaseKeywords: true })
        ),
        runKeymap,
        keymap.of([...defaultKeymap, ...historyKeymap]),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            onChangeRef.current(update.state.doc.toString());
          }
        })
      ]
    });

    const view = new EditorView({ state, parent: host });
    viewRef.current = view;

    return () => {
      view.destroy();
      viewRef.current = null;
    };
  }, []);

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

  // Sync external tab switches into the editor without breaking cursor state on normal typing.
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (current !== value) {
      view.dispatch({
        changes: { from: 0, to: current.length, insert: value }
      });
    }
  }, [value]);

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
