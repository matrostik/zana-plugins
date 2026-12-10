// @vitest-environment jsdom
import { EditorView } from '@codemirror/view';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GraphPayloadViewer } from '../app/GraphPayloadViewer.tsx';
import {
  createMatchCounter,
  findSubstringRanges,
  MAX_SEARCH_HIGHLIGHTS,
  renderRawJsonWithSearch
} from '../app/payload-search.tsx';
import { SqlEditor } from '../app/SqlEditor.tsx';
import { SqlResultsTable } from '../app/SqlResultsTable.tsx';
import {
  RT_PAYLOAD_LIMIT_BYTES,
  type DataGraphQueryResult,
  type SqlExecutionResult
} from '../shared/types.ts';

function makeQueryResult(records: unknown[]): DataGraphQueryResult {
  return {
    graphEntityName: 'Unified_Profile_RT',
    graphType: 'real-time',
    dataspace: 'default',
    requestPath: '/services/data/v66.0/ssot/data-graphs/data/Unified_Profile_RT',
    rawResponse: records,
    records,
    latencyMs: 19,
    byteLength: 256,
    rtLimitBytes: RT_PAYLOAD_LIMIT_BYTES,
    transportMode: 'native-fetch',
    warnings: []
  };
}

function makeSqlResult(): SqlExecutionResult {
  return {
    queryId: 'q-1',
    status: 'FINISHED',
    columns: [
      { name: 'Id__c', type: 'TEXT' },
      { name: 'Email__c', type: 'TEXT' }
    ],
    rows: [
      ['ui_001', 'alice@example.com'],
      ['ui_002', 'bob@example.com']
    ],
    returnedRowCount: 2,
    totalRowCount: 2,
    offset: 0,
    hasMore: false,
    warnings: [],
    latencyMs: 14,
    dataspace: 'default',
    transportMode: 'native-fetch'
  };
}

function mockWindowSelection(text: string, node: Node | null) {
  const selection = {
    isCollapsed: text.length === 0,
    anchorNode: node,
    focusNode: node,
    toString: () => text,
    removeAllRanges: vi.fn(),
    addRange: vi.fn()
  };
  vi.spyOn(window, 'getSelection').mockReturnValue(selection as unknown as Selection);
  return selection;
}

describe('payload-search helpers', () => {
  it('caps matches at MAX_SEARCH_HIGHLIGHTS and reports truncated=true', () => {
    const repeated = 'a '.repeat(MAX_SEARCH_HIGHLIGHTS + 25);
    const counter = createMatchCounter();
    const ranges = findSubstringRanges(repeated, 'a', counter);
    expect(ranges).toHaveLength(MAX_SEARCH_HIGHLIGHTS);
    expect(counter.count).toBe(MAX_SEARCH_HIGHLIGHTS);
    expect(counter.truncated).toBe(true);
  });

  it('preserves exact original offsets when preceding Unicode characters expand under toLowerCase', () => {
    const text = 'İVIP member';
    const counter = createMatchCounter();
    const ranges = findSubstringRanges(text, 'vip', counter);
    expect(ranges).toHaveLength(1);
    expect(text.slice(ranges[0].start, ranges[0].end)).toBe('VIP');
  });

  it('highlights matches in both syntax-highlighted Beautify and large plain-text JSON', () => {
    const json = '{\n  "segment": "VIP",\n  "note": "vip customer"\n}';
    const beautified = renderRawJsonWithSearch(json, {
      syntaxHighlight: true,
      query: '"segment": "vip"',
      maxSyntaxChars: 1000
    });
    expect(beautified.summary).toEqual({ totalMatches: 1, truncated: false });

    const plainLarge = renderRawJsonWithSearch(json, {
      syntaxHighlight: true,
      query: 'vip',
      maxSyntaxChars: 10
    });
    expect(plainLarge.summary).toEqual({ totalMatches: 2, truncated: false });
  });
});

describe('Data Graph payload search & navigation', () => {
  let scrollIntoViewMock: ReturnType<typeof vi.fn>;
  let originalScrollIntoViewDescriptor: PropertyDescriptor | undefined;

  beforeEach(() => {
    originalScrollIntoViewDescriptor = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollIntoView');
    scrollIntoViewMock = vi.fn();
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
      configurable: true,
      writable: true,
      value: scrollIntoViewMock
    });
  });

  afterEach(() => {
    cleanup();
    if (originalScrollIntoViewDescriptor) {
      Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', originalScrollIntoViewDescriptor);
    } else {
      delete (HTMLElement.prototype as { scrollIntoView?: unknown }).scrollIntoView;
    }
    vi.restoreAllMocks();
  });

  it('highlights matches in place across JSON Tree, Raw JSON, Beautify, and Compact, scrolls to active match, and navigates with wrap-around', async () => {
    const queryResult = makeQueryResult([
      {
        id: 'ui_vip_1',
        profile: {
          tier: 'VIP',
          notes: 'Repeat vip shopper'
        },
        json_blob__c: '{"badge":"VIP"}'
      }
    ]);

    const { container } = render(<GraphPayloadViewer result={queryResult} statusNotice={null} />);
    const searchInput = screen.getByLabelText('Search Data Graph payload') as HTMLInputElement;

    // 1. JSON Tree: highlights all 4 case-insensitive matches ("ui_vip_1", "VIP", "vip", "{\"badge\":\"VIP\"}")
    fireEvent.change(searchInput, { target: { value: 'vip' } });
    await waitFor(() => expect(screen.getByTestId('d360-payload-search-count').textContent).toBe('1 / 4'));

    const marks = container.querySelectorAll('mark.d360-search-mark');
    expect(marks).toHaveLength(4);
    expect(marks[0].classList.contains('d360-search-mark-active')).toBe(true);
    expect(scrollIntoViewMock).toHaveBeenCalled();

    // 2. Next via Enter and Prev via Shift+Enter with wrap-around
    scrollIntoViewMock.mockClear();
    fireEvent.keyDown(searchInput, { key: 'Enter' });
    expect(screen.getByTestId('d360-payload-search-count').textContent).toBe('2 / 4');
    expect(container.querySelectorAll('mark.d360-search-mark')[1].classList.contains('d360-search-mark-active')).toBe(
      true
    );
    expect(scrollIntoViewMock).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(searchInput, { key: 'Enter', shiftKey: true });
    expect(screen.getByTestId('d360-payload-search-count').textContent).toBe('1 / 4');

    // Wrap around backwards from 1 / 4 -> 4 / 4
    fireEvent.click(screen.getByRole('button', { name: 'Previous match' }));
    expect(screen.getByTestId('d360-payload-search-count').textContent).toBe('4 / 4');

    // Wrap around forwards from 4 / 4 -> 1 / 4
    fireEvent.click(screen.getByRole('button', { name: 'Next match' }));
    expect(screen.getByTestId('d360-payload-search-count').textContent).toBe('1 / 4');

    // 3. Switch to Beautify (auto-enables Decode) -> still highlights and scrolls
    scrollIntoViewMock.mockClear();
    fireEvent.click(screen.getByRole('button', { name: 'Beautify' }));
    await waitFor(() => expect(screen.getByTestId('d360-payload-search-count').textContent).toBe('1 / 4'));
    expect(screen.getByTestId('d360-raw-json').querySelectorAll('mark.d360-search-mark')).toHaveLength(4);
    expect(scrollIntoViewMock).toHaveBeenCalled();

    // 4. Switch to Compact -> search still works
    fireEvent.click(screen.getByRole('button', { name: 'Compact' }));
    await waitFor(() => expect(screen.getByTestId('d360-payload-search-count').textContent).toBe('1 / 4'));
    expect(screen.getByTestId('d360-raw-json').querySelectorAll('mark.d360-search-mark')).toHaveLength(4);

    // 5. Switch to Raw JSON -> search still works
    fireEvent.click(screen.getByRole('button', { name: 'Raw JSON' }));
    await waitFor(() => expect(screen.getByTestId('d360-payload-search-count').textContent).toBe('1 / 4'));
    expect(screen.getByTestId('d360-raw-json').querySelectorAll('mark.d360-search-mark')).toHaveLength(4);

    // 6. No matches -> displays 0 / 0 and disables Prev/Next buttons
    fireEvent.change(searchInput, { target: { value: 'does_not_exist_xyz' } });
    await waitFor(() => expect(screen.getByTestId('d360-payload-search-count').textContent).toBe('0 / 0'));
    expect((screen.getByRole('button', { name: 'Previous match' }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: 'Next match' }) as HTMLButtonElement).disabled).toBe(true);

    // 7. Cmd/Ctrl+F inside payload focuses search input
    const payloadContainer = container.querySelector('.d360-payload') as HTMLElement;
    payloadContainer.focus();
    fireEvent.keyDown(payloadContainer, { key: 'f', ctrlKey: true });
    expect(document.activeElement).toBe(searchInput);
  });

  it('retains full-path search matching in JSON Tree and auto-expands collapsed ancestors', async () => {
    const queryResult = makeQueryResult([
      {
        profile: {
          items: [{ score: 42 }]
        }
      }
    ]);

    render(<GraphPayloadViewer result={queryResult} statusNotice={null} />);
    fireEvent.click(screen.getByRole('button', { name: 'Collapse all' }));
    expect(screen.queryByText('score')).toBeNull();

    const searchInput = screen.getByLabelText('Search Data Graph payload');
    fireEvent.change(searchInput, { target: { value: 'profile.items[0].score' } });

    await waitFor(() => {
      expect(screen.getByText('score')).toBeTruthy();
      expect(screen.getByTestId('d360-payload-search-count').textContent).toBe('1 / 1');
    });
    expect(scrollIntoViewMock).toHaveBeenCalled();
  });
});

describe('Right-click context menu in Data Graph output & SQL Results table', () => {
  let writeText: ReturnType<typeof vi.fn>;
  let originalClipboardDescriptor: PropertyDescriptor | undefined;
  let originalExecCommandDescriptor: PropertyDescriptor | undefined;

  beforeEach(() => {
    originalClipboardDescriptor = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
    originalExecCommandDescriptor = Object.getOwnPropertyDescriptor(document, 'execCommand');
    writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText }
    });
  });

  afterEach(() => {
    cleanup();
    if (originalClipboardDescriptor) {
      Object.defineProperty(navigator, 'clipboard', originalClipboardDescriptor);
    } else {
      delete (navigator as { clipboard?: unknown }).clipboard;
    }
    if (originalExecCommandDescriptor) {
      Object.defineProperty(document, 'execCommand', originalExecCommandDescriptor);
    } else {
      delete (document as { execCommand?: unknown }).execCommand;
    }
    vi.restoreAllMocks();
  });

  it('offers Copy on highlighted text, canonical Copy Path for colliding dot keys, keyboard navigation, and dismisses on result update', async () => {
    const initialResult = makeQueryResult([
      {
        'a.b': { literalLeaf: 'from_literal' },
        a: { b: { nestedLeaf: 'from_nested' } },
        profile: {
          items: [{ score: 42, label: 'Platinum Member' }]
        }
      }
    ]);

    const { container, rerender } = render(<GraphPayloadViewer result={initialResult} statusNotice={null} />);
    const labelValueNode = screen.getByText('"Platinum Member"');

    // 1. Highlighted text -> right-click shows Copy + Copy Full JSON
    mockWindowSelection('Platinum', labelValueNode.firstChild);
    fireEvent.contextMenu(labelValueNode, { clientX: 120, clientY: 160 });

    const menu = screen.getByRole('menu', { name: 'Data Graph output actions' });
    const copyItem = screen.getByRole('menuitem', { name: 'Copy' });
    expect(document.activeElement).toBe(copyItem);

    // Keyboard navigation moves focus via ArrowDown and invokes focused item via Enter
    fireEvent.keyDown(menu, { key: 'ArrowDown' });
    const copyFullItem = screen.getByRole('menuitem', { name: 'Copy Full JSON' });
    expect(document.activeElement).toBe(copyFullItem);

    // Move back up to Copy and press Enter
    fireEvent.keyDown(menu, { key: 'ArrowUp' });
    expect(document.activeElement).toBe(copyItem);
    fireEvent.keyDown(menu, { key: 'Enter' });
    await waitFor(() => expect(writeText).toHaveBeenCalledWith('Platinum'));
    expect(screen.getByText('Copied selection')).toBeTruthy();

    // 2. Canonical Copy Path disambiguates literal "a.b" vs nested a -> b
    mockWindowSelection('', null);
    const literalRow = container.querySelector('[data-json-copy-path=\'["a.b"].literalLeaf\']') as HTMLElement;
    fireEvent.contextMenu(literalRow, { clientX: 140, clientY: 180 });
    fireEvent.click(screen.getByRole('menuitem', { name: 'Copy Path' }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith('["a.b"].literalLeaf'));

    const nestedRow = container.querySelector('[data-json-copy-path="a.b.nestedLeaf"]') as HTMLElement;
    fireEvent.contextMenu(nestedRow, { clientX: 140, clientY: 190 });
    fireEvent.click(screen.getByRole('menuitem', { name: 'Copy Path' }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith('a.b.nestedLeaf'));

    // 3. Copy Value copies unquoted string for string primitives, and Shift+F10 opens the menu from keyboard focus
    const labelRow = container.querySelector('[data-json-path="profile.items[0].label"]') as HTMLElement;
    labelRow.focus();
    fireEvent.keyDown(labelRow, { key: 'F10', shiftKey: true });
    expect(screen.getByRole('menu', { name: 'Data Graph output actions' })).toBeTruthy();
    fireEvent.click(screen.getByRole('menuitem', { name: 'Copy Value' }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith('Platinum Member'));

    // 4. Menu auto-dismisses if a new result arrives while open
    fireEvent.contextMenu(labelRow, { clientX: 140, clientY: 200 });
    expect(screen.getByRole('menu')).toBeTruthy();
    rerender(<GraphPayloadViewer result={makeQueryResult([{ fresh: true }])} statusNotice={null} />);
    expect(screen.queryByRole('menu')).toBeNull();

    // 5. Raw JSON view with no selection -> shows Select All + Copy Full JSON and restores focus on Escape
    const payloadContainer = container.querySelector('.d360-payload') as HTMLElement;
    payloadContainer.focus();
    fireEvent.click(screen.getByRole('button', { name: 'Raw JSON' }));
    const rawPre = screen.getByTestId('d360-raw-json');
    payloadContainer.focus();
    fireEvent.contextMenu(rawPre, { clientX: 100, clientY: 120 });
    expect(screen.getByRole('menuitem', { name: 'Select All' })).toBeTruthy();
    expect(screen.getByRole('menuitem', { name: 'Copy Full JSON' })).toBeTruthy();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('menu')).toBeNull();
    expect(document.activeElement).toBe(payloadContainer);
  });

  it('keeps the JSON tree to one Tab stop with arrow/Home/End row navigation and Enter to toggle a branch', () => {
    const { container } = render(
      <GraphPayloadViewer
        result={makeQueryResult([{ id: 'ui_1', profile: { tier: 'VIP' }, score: 7 }])}
        statusNotice={null}
      />
    );
    const rows = () => Array.from(container.querySelectorAll<HTMLElement>('.d360-json-line'));
    const tabStops = () => rows().filter((r) => r.tabIndex === 0);

    expect(rows().length).toBe(4);
    expect(tabStops()).toEqual([rows()[0]]);
    container.querySelectorAll<HTMLButtonElement>('.d360-json-caret').forEach((btn) => {
      if (btn.tagName === 'BUTTON') expect(btn.tabIndex).toBe(-1);
    });

    rows()[0].focus();
    fireEvent.keyDown(rows()[0], { key: 'ArrowDown' });
    const profileRow = container.querySelector('[data-json-path="profile"]') as HTMLElement;
    expect(document.activeElement).toBe(profileRow);
    expect(tabStops()).toEqual([profileRow]);

    fireEvent.keyDown(profileRow, { key: 'Enter' });
    expect(container.querySelector('[data-json-path="profile.tier"]')).toBeNull();
    expect(screen.getByRole('button', { name: 'Expand profile' }).getAttribute('aria-expanded')).toBe('false');
    fireEvent.keyDown(profileRow, { key: ' ' });
    expect(container.querySelector('[data-json-path="profile.tier"]')).toBeTruthy();

    fireEvent.keyDown(profileRow, { key: 'End' });
    expect(document.activeElement).toBe(container.querySelector('[data-json-path="score"]'));
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'Home' });
    expect(document.activeElement).toBe(rows()[0]);
  });

  it('opens the raw JSON menu from the keyboard, supports Home/End, and closes on Tab with focus restored', async () => {
    const { container } = render(
      <GraphPayloadViewer result={makeQueryResult([{ id: 'ui_1' }])} statusNotice="Fetched 1 record" />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Raw JSON' }));
    const payloadContainer = container.querySelector('.d360-payload') as HTMLElement;
    expect(payloadContainer.tabIndex).toBe(0);

    payloadContainer.focus();
    fireEvent.keyDown(payloadContainer, { key: 'F10', shiftKey: true });
    const menu = screen.getByRole('menu', { name: 'Data Graph output actions' });
    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Select All' }));

    fireEvent.keyDown(menu, { key: 'End' });
    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Copy Full JSON' }));
    fireEvent.keyDown(menu, { key: 'Home' });
    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Select All' }));

    fireEvent.keyDown(menu, { key: 'Tab' });
    expect(screen.queryByRole('menu')).toBeNull();
    expect(document.activeElement).toBe(payloadContainer);

    // Copy feedback goes to its own live region and leaves the viewer status text visible
    fireEvent.keyDown(payloadContainer, { key: 'ContextMenu' });
    fireEvent.click(screen.getByRole('menuitem', { name: 'Copy Full JSON' }));
    await waitFor(() =>
      expect(screen.getByTestId('d360-payload-copy-feedback').textContent).toBe('Copied JSON')
    );
    expect(screen.getByTestId('d360-payload-copy-feedback').getAttribute('role')).toBe('status');
    expect(screen.getByText('Fetched 1 record')).toBeTruthy();
  });

  it('shows only a single Copy item on right-click in SqlResultsTable and copies selection or cell value', async () => {
    render(<SqlResultsTable result={makeSqlResult()} />);
    const emailCellText = screen.getByText('alice@example.com');
    const emailCell = emailCellText.closest('td') as HTMLTableCellElement;

    // 1. With highlighted text -> single "Copy" menuitem copying selected text only
    mockWindowSelection('alice', emailCellText.firstChild);
    fireEvent.contextMenu(emailCell, { clientX: 80, clientY: 90 });
    expect(screen.getByRole('menu', { name: 'SQL result cell actions' })).toBeTruthy();
    const itemsWithSel = screen.getAllByRole('menuitem');
    expect(itemsWithSel).toHaveLength(1);
    expect(itemsWithSel[0].textContent).toBe('Copy');

    fireEvent.click(itemsWithSel[0]);
    await waitFor(() => expect(writeText).toHaveBeenCalledWith('alice'));
    expect(screen.getByTestId('d360-sql-copy-feedback').textContent).toBe('Copied selection');

    // 2. Selection copy failure shows Copy failed feedback
    writeText.mockRejectedValueOnce(new Error('Clipboard blocked'));
    Object.defineProperty(document, 'execCommand', {
      configurable: true,
      value: vi.fn(() => false)
    });
    fireEvent.contextMenu(emailCell, { clientX: 80, clientY: 90 });
    fireEvent.click(screen.getByRole('menuitem', { name: 'Copy' }));
    await waitFor(() => expect(screen.getByTestId('d360-sql-copy-feedback').textContent).toBe('Copy failed'));

    // 3. Without selection -> still single "Copy" menuitem copying the clicked cell value
    mockWindowSelection('', null);
    fireEvent.contextMenu(emailCell, { clientX: 80, clientY: 90 });
    const itemsNoSel = screen.getAllByRole('menuitem');
    expect(itemsNoSel).toHaveLength(1);
    expect(itemsNoSel[0].textContent).toBe('Copy');
    fireEvent.click(itemsNoSel[0]);
    await waitFor(() => expect(writeText).toHaveBeenCalledWith('alice@example.com'));
    expect(screen.getByTestId('d360-sql-copy-feedback').textContent).toBe('Copied cell value');
  });

  it('highlights SQL result matches and scrolls to the active instance in SqlResultsTable', async () => {
    const scrollIntoViewMock = vi.fn();
    const originalDesc = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollIntoView');
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
      configurable: true,
      writable: true,
      value: scrollIntoViewMock
    });
    try {
      const onSummary = vi.fn();
      const { container, rerender } = render(
        <SqlResultsTable
          result={makeSqlResult()}
          searchQuery="EXAMPLE"
          activeMatchIndex={0}
          onMatchSummaryChange={onSummary}
        />
      );

      const marks = container.querySelectorAll<HTMLElement>('mark.d360-search-mark');
      expect(marks).toHaveLength(2);
      expect(marks[0].classList.contains('d360-search-mark-active')).toBe(true);
      expect(marks[1].classList.contains('d360-search-mark-active')).toBe(false);
      expect(scrollIntoViewMock).toHaveBeenCalledWith({ block: 'center', inline: 'center' });
      await waitFor(() => expect(onSummary).toHaveBeenCalledWith({ totalMatches: 2, truncated: false }));

      scrollIntoViewMock.mockClear();
      rerender(
        <SqlResultsTable
          result={makeSqlResult()}
          searchQuery="EXAMPLE"
          activeMatchIndex={1}
          onMatchSummaryChange={onSummary}
        />
      );
      const updatedMarks = container.querySelectorAll<HTMLElement>('mark.d360-search-mark');
      expect(updatedMarks[0].classList.contains('d360-search-mark-active')).toBe(false);
      expect(updatedMarks[1].classList.contains('d360-search-mark-active')).toBe(true);
      expect(scrollIntoViewMock).toHaveBeenCalledWith({ block: 'center', inline: 'center' });
    } finally {
      if (originalDesc) {
        Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', originalDesc);
      } else {
        delete (HTMLElement.prototype as { scrollIntoView?: unknown }).scrollIntoView;
      }
    }
  });

  it('shows only a single Copy item on right-click in SqlEditor and copies selection or full query', async () => {
    const sqlText = 'SELECT Id__c FROM ssot__Individual__dlm LIMIT 10';
    const { rerender } = render(
      <SqlEditor value={sqlText} onChange={vi.fn()} onRun={vi.fn()} catalog={null} />
    );
    const editorHost = screen.getByTestId('d360-sql-editor');

    // 1. Without selection -> single "Copy" item copies full SQL query
    fireEvent.contextMenu(editorHost, { clientX: 60, clientY: 60 });
    expect(screen.getByRole('menu', { name: 'SQL editor actions' })).toBeTruthy();
    const items = screen.getAllByRole('menuitem');
    expect(items).toHaveLength(1);
    expect(items[0].textContent).toBe('Copy');

    fireEvent.click(items[0]);
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(sqlText));
    expect(screen.getByTestId('d360-sql-editor-copy-feedback').textContent).toBe('Copied query');

    // 2. With active CodeMirror selection -> single "Copy" item copies only selected text
    const cmDom = editorHost.querySelector('.cm-editor') as HTMLElement;
    const cmView = EditorView.findFromDOM(cmDom);
    expect(cmView).toBeTruthy();
    cmView!.dispatch({ selection: { anchor: 7, head: 12 } }); // "Id__c"

    fireEvent.contextMenu(editorHost, { clientX: 60, clientY: 60 });
    const selItems = screen.getAllByRole('menuitem');
    expect(selItems).toHaveLength(1);
    expect(selItems[0].textContent).toBe('Copy');
    fireEvent.click(selItems[0]);
    await waitFor(() => expect(writeText).toHaveBeenCalledWith('Id__c'));
    expect(screen.getByTestId('d360-sql-editor-copy-feedback').textContent).toBe('Copied selection');

    // 3. Shift+right-click falls through to the browser native context menu
    fireEvent.contextMenu(editorHost, { clientX: 60, clientY: 60, shiftKey: true });
    expect(screen.queryByRole('menu', { name: 'SQL editor actions' })).toBeNull();

    // 4. Empty editor -> right-click does not open menu
    rerender(<SqlEditor value="" onChange={vi.fn()} onRun={vi.fn()} catalog={null} />);
    fireEvent.contextMenu(editorHost, { clientX: 60, clientY: 60 });
    expect(screen.queryByRole('menu', { name: 'SQL editor actions' })).toBeNull();
  });
});
