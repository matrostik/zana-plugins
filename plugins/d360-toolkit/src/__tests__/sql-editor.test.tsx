// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { undo } from '@codemirror/commands';
import { EditorView } from '@codemirror/view';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SqlEditor } from '../app/SqlEditor.tsx';
import { resetSqlWorkbenchStateStore } from '../app/sqlWorkbenchStateStore.ts';

describe('SqlEditor', () => {
  afterEach(() => {
    cleanup();
    resetSqlWorkbenchStateStore();
  });

  it('isolates EditorState and undo history per SQL tab', () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <SqlEditor tabId="tab-1" value="SELECT 1" onChange={onChange} onRun={vi.fn()} catalog={null} />
    );

    const host = screen.getByTestId('d360-sql-editor');
    const cmContent = host.querySelector('.cm-content');
    expect(cmContent).toBeTruthy();
    const view = EditorView.findFromDOM(cmContent as HTMLElement);
    expect(view).toBeTruthy();

    // Edit tab-1 so it has an undoable entry in its own history.
    view!.dispatch({ changes: { from: 0, to: view!.state.doc.length, insert: 'SELECT 111' } });
    expect(view!.state.doc.toString()).toBe('SELECT 111');

    // Switch to tab-2 with different initial SQL; undo must NOT restore tab-1 SQL.
    rerender(
      <SqlEditor tabId="tab-2" value="SELECT 2" onChange={onChange} onRun={vi.fn()} catalog={null} />
    );
    expect(view!.state.doc.toString()).toBe('SELECT 2');

    const didUndo = undo(view!);
    expect(didUndo).toBe(false);
    expect(view!.state.doc.toString()).toBe('SELECT 2');

    // Switch back to tab-1 and verify its own undo history is still intact.
    rerender(
      <SqlEditor tabId="tab-1" value="SELECT 111" onChange={onChange} onRun={vi.fn()} catalog={null} />
    );
    expect(view!.state.doc.toString()).toBe('SELECT 111');
    expect(undo(view!)).toBe(true);
    expect(view!.state.doc.toString()).toBe('SELECT 1');
  });

  it('preserves per-tab undo history across unmounts and rebinds callbacks when contextKey is provided', () => {
    const firstOnChange = vi.fn();
    const firstRender = render(
      <SqlEditor
        contextKey="proj-1::d360-prod::default"
        tabId="tab-1"
        value="SELECT 1"
        onChange={firstOnChange}
        onRun={vi.fn()}
        catalog={null}
      />
    );

    // Simulate external SQL replacement (e.g., drag-and-drop Preview 50).
    firstRender.rerender(
      <SqlEditor
        contextKey="proj-1::d360-prod::default"
        tabId="tab-1"
        value={'SELECT *\nFROM ssot__Individual__dlm\nLIMIT 50'}
        onChange={firstOnChange}
        onRun={vi.fn()}
        catalog={null}
      />
    );

    firstRender.unmount();

    // Remount with fresh callbacks — undo history must survive and trigger the NEW onChange callback.
    const secondOnChange = vi.fn();
    render(
      <SqlEditor
        contextKey="proj-1::d360-prod::default"
        tabId="tab-1"
        value={'SELECT *\nFROM ssot__Individual__dlm\nLIMIT 50'}
        onChange={secondOnChange}
        onRun={vi.fn()}
        catalog={null}
      />
    );

    const host = screen.getByTestId('d360-sql-editor');
    const view = EditorView.findFromDOM(host.querySelector('.cm-content') as HTMLElement);
    expect(view).toBeTruthy();
    expect(undo(view!)).toBe(true);
    expect(view!.state.doc.toString()).toBe('SELECT 1');
    expect(secondOnChange).toHaveBeenCalledWith('SELECT 1');
  });
});
