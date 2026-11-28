// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { undo } from '@codemirror/commands';
import { EditorView } from '@codemirror/view';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SqlEditor } from '../app/SqlEditor.tsx';

describe('SqlEditor', () => {
  afterEach(() => {
    cleanup();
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
});
