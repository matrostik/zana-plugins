import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  type RefObject
} from 'react';
import { decodeEmbeddedJsonPayload, formatJsonPayload } from '../shared/json-payload-utils.ts';
import { RT_PAYLOAD_LIMIT_BYTES, type DataGraphQueryResult } from '../shared/types.ts';
import {
  ContextMenu,
  getSelectedTextInContainer,
  isContextMenuKey,
  runWithSuppressedMenuScroll,
  type ContextMenuItem
} from './ContextMenu.tsx';
import {
  JsonPayloadTree,
  payloadHasBranches,
  type FlatJsonLine,
  type JsonTreeCommand
} from './JsonPayloadTree.tsx';
import {
  renderRawJsonWithSearch,
  SEARCH_DEBOUNCE_MS,
  type SearchMatchSummary
} from './payload-search.tsx';
import { SearchInput } from './SearchInput.tsx';
import { copyTextToClipboard } from './ui-utils.ts';

const JSON_HIGHLIGHT_MAX_CHARS = 150_000;
const COPY_FEEDBACK_MS = 1500;
const RT_PAYLOAD_LIMIT_KB = Math.round(RT_PAYLOAD_LIMIT_BYTES / 1024);
const EMPTY_MATCH_SUMMARY: SearchMatchSummary = { totalMatches: 0, truncated: false };

function useCopyFeedback(text: string): {
  copyStatus: 'idle' | 'copied' | 'failed';
  copy: () => Promise<void>;
} {
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);

  const copy = async () => {
    if (!text) return;
    if (timerRef.current) clearTimeout(timerRef.current);
    const ok = await copyTextToClipboard(text);
    setCopyStatus(ok ? 'copied' : 'failed');
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      setCopyStatus('idle');
    }, COPY_FEEDBACK_MS);
  };

  return { copyStatus, copy };
}

function useTransientNotice(): { notice: string | null; showNotice: (message: string) => void } {
  const [notice, setNotice] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);

  const showNotice = useCallback((message: string) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setNotice(message);
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      setNotice(null);
    }, COPY_FEEDBACK_MS);
  }, []);

  return { notice, showNotice };
}

function useDebouncedSearch(delayMs: number) {
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');

  useEffect(() => {
    if (query.trim() === '') {
      setDebouncedQuery('');
      return;
    }
    const timer = setTimeout(() => setDebouncedQuery(query), delayMs);
    return () => clearTimeout(timer);
  }, [query, delayMs]);

  const flush = useCallback(() => setDebouncedQuery(query), [query]);
  const reset = useCallback(() => {
    setQuery('');
    setDebouncedQuery('');
  }, []);

  return { query, setQuery, debouncedQuery, flush, reset };
}

function useActiveSearchMark(
  payloadRef: RefObject<HTMLDivElement | null>,
  searchKey: string,
  displayPayload: unknown,
  effectiveSearch: string,
  activeMatchIndex: number,
  totalMatches: number
): void {
  useLayoutEffect(() => {
    const container = payloadRef.current;
    if (!container) return;
    container.querySelectorAll<HTMLElement>('.d360-search-mark-active').forEach((el) => {
      el.classList.remove('d360-search-mark-active');
    });
    if (!effectiveSearch || totalMatches === 0) return;

    const activeMarks = container.querySelectorAll<HTMLElement>(
      `[data-search-match-index="${activeMatchIndex}"]`
    );
    activeMarks.forEach((el) => el.classList.add('d360-search-mark-active'));
    const first = activeMarks[0];
    if (first && typeof first.scrollIntoView === 'function') {
      runWithSuppressedMenuScroll(() => {
        first.scrollIntoView({ block: 'center', inline: 'nearest' });
      });
    }
  }, [payloadRef, searchKey, displayPayload, effectiveSearch, activeMatchIndex, totalMatches]);
}

function formatTreeNodeValue(line: FlatJsonLine, indentSize: 2 | 4): string {
  if (line.isBranch) return JSON.stringify(line.rawValue, null, indentSize);
  if (typeof line.rawValue === 'string') return line.rawValue;
  if (line.rawValue === null) return 'null';
  return String(line.rawValue);
}

function buildPayloadMenuItems(options: {
  selectedText: string;
  payloadView: 'tree' | 'raw';
  rowLine?: FlatJsonLine;
  formattedJson: string;
  indentSize: 2 | 4;
  onCopy: (text: string, label: string) => void;
  onSelectAllRaw: () => void;
}): ContextMenuItem[] {
  const { selectedText, payloadView, rowLine, formattedJson, indentSize, onCopy, onSelectAllRaw } = options;
  const items: ContextMenuItem[] = [];

  if (selectedText) {
    items.push({ id: 'copy-selection', label: 'Copy', onSelect: () => onCopy(selectedText, 'selection') });
  } else if (payloadView === 'tree' && rowLine) {
    items.push(
      { id: 'copy-value', label: 'Copy Value', onSelect: () => onCopy(formatTreeNodeValue(rowLine, indentSize), 'value') },
      { id: 'copy-path', label: 'Copy Path', onSelect: () => onCopy(rowLine.copyPath, 'path') }
    );
  } else if (payloadView === 'raw') {
    items.push({ id: 'select-all', label: 'Select All', onSelect: onSelectAllRaw });
  }

  items.push({ id: 'copy-full-json', label: 'Copy Full JSON', onSelect: () => onCopy(formattedJson, 'JSON') });
  return items;
}

function usePayloadContextMenu(options: {
  result: DataGraphQueryResult | null;
  payloadView: 'tree' | 'raw';
  formattedJson: string;
  indentSize: 2 | 4;
  payloadRef: RefObject<HTMLDivElement | null>;
  rawPreRef: RefObject<HTMLPreElement | null>;
  showNotice: (message: string) => void;
}) {
  const { result, payloadView, formattedJson, indentSize, payloadRef, rawPreRef, showNotice } = options;
  const [menu, setMenu] = useState<{ x: number; y: number; items: ContextMenuItem[]; openSeq: number } | null>(null);
  const seqRef = useRef(0);

  useEffect(() => {
    setMenu(null);
  }, [result, formattedJson, payloadView]);

  const copyWithFeedback = useCallback(
    async (text: string, label: string) => {
      const ok = await copyTextToClipboard(text);
      showNotice(ok ? `Copied ${label}` : 'Copy failed');
    },
    [showNotice]
  );

  const selectAllRawJson = useCallback(() => {
    const pre = rawPreRef.current;
    if (!pre || typeof window === 'undefined' || typeof window.getSelection !== 'function') return;
    const selection = window.getSelection();
    if (!selection) return;
    const range = document.createRange();
    range.selectNodeContents(pre);
    selection.removeAllRanges();
    selection.addRange(range);
  }, [rawPreRef]);

  const openAt = useCallback(
    (coords: { x: number; y: number }, rowLine?: FlatJsonLine) => {
      if (!result) return;
      const items = buildPayloadMenuItems({
        selectedText: getSelectedTextInContainer(payloadRef.current),
        payloadView,
        rowLine,
        formattedJson,
        indentSize,
        onCopy: (text, label) => void copyWithFeedback(text, label),
        onSelectAllRaw: selectAllRawJson
      });
      seqRef.current += 1;
      setMenu({ x: coords.x, y: coords.y, items, openSeq: seqRef.current });
    },
    [result, payloadView, formattedJson, indentSize, payloadRef, copyWithFeedback, selectAllRawJson]
  );

  const close = useCallback(() => setMenu(null), []);
  return { menu, openAt, close };
}

function PayloadTelemetrySummary({
  result,
  statusNotice,
  copyNotice
}: {
  result: DataGraphQueryResult | null;
  statusNotice: string | null;
  copyNotice: string | null;
}) {
  const sizeKb = result ? (result.byteLength / 1024).toFixed(1) : '0.0';
  const sizePct = result ? Math.min(100, (result.byteLength / RT_PAYLOAD_LIMIT_BYTES) * 100) : 0;

  return (
    <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
      {result && <span className="d360-badge d360-badge-ds">Space: {result.dataspace}</span>}
      <span>
        Latency: <strong>{result ? `${result.latencyMs} ms` : '—'}</strong>
      </span>
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
        Payload: <strong>{sizeKb} KB / {RT_PAYLOAD_LIMIT_KB} KB RT</strong>
        <span className="d360-meter">
          <span className="d360-meter-fill" style={{ width: `${sizePct}%` }} />
        </span>
      </span>
      {statusNotice && <span style={{ opacity: 0.85 }}>{statusNotice}</span>}
      <span role="status" aria-live="polite" data-testid="d360-payload-copy-feedback" style={{ opacity: 0.85 }}>
        {copyNotice}
      </span>
    </div>
  );
}

interface PayloadControlsProps {
  hasResult: boolean;
  hasBranches: boolean;
  decodedCount: number;
  jsonSearch: string;
  searchActive: boolean;
  activeMatchIndex: number;
  matchSummary: SearchMatchSummary;
  searchInputRef: RefObject<HTMLInputElement | null>;
  payloadView: 'tree' | 'raw';
  decodeEnabled: boolean;
  jsonFormat: 'raw' | 'beautify' | 'compact';
  indentSize: 2 | 4;
  copyStatus: 'idle' | 'copied' | 'failed';
  onSearchChange: (value: string) => void;
  onSearchKeyDown: (e: ReactKeyboardEvent<HTMLInputElement>) => void;
  onPrevMatch: () => void;
  onNextMatch: () => void;
  onSelectView: (view: 'tree' | 'raw') => void;
  onExpandAll: () => void;
  onCollapseAll: () => void;
  onToggleDecode: () => void;
  onBeautify: () => void;
  onCompact: () => void;
  onToggleIndent: () => void;
  onCopy: () => void;
  onClear?: () => void;
}

function PayloadSearchControls({
  hasResult,
  jsonSearch,
  searchActive,
  activeMatchIndex,
  matchSummary,
  searchInputRef,
  onSearchChange,
  onSearchKeyDown,
  onPrevMatch,
  onNextMatch
}: Pick<
  PayloadControlsProps,
  | 'hasResult'
  | 'jsonSearch'
  | 'searchActive'
  | 'activeMatchIndex'
  | 'matchSummary'
  | 'searchInputRef'
  | 'onSearchChange'
  | 'onSearchKeyDown'
  | 'onPrevMatch'
  | 'onNextMatch'
>) {
  const countLabel =
    matchSummary.totalMatches === 0
      ? '0 / 0'
      : `${activeMatchIndex + 1} / ${matchSummary.totalMatches}${matchSummary.truncated ? '+' : ''}`;

  return (
    <div className="d360-search-nav">
      <SearchInput
        value={jsonSearch}
        onChange={onSearchChange}
        onKeyDown={onSearchKeyDown}
        inputRef={searchInputRef}
        placeholder="Search payload..."
        ariaLabel="Search Data Graph payload"
        clearAriaLabel="Clear payload search"
        style={{ width: 170 }}
      />
      {hasResult && searchActive && (
        <div className="d360-search-nav-controls" data-testid="d360-payload-search-nav">
          <span className="d360-search-count" aria-live="polite" data-testid="d360-payload-search-count">
            {countLabel}
          </span>
          <button
            type="button"
            className="d360-pill d360-search-nav-btn"
            disabled={matchSummary.totalMatches === 0}
            aria-label="Previous match"
            title="Previous match (Shift+Enter)"
            onClick={onPrevMatch}
          >
            ↑
          </button>
          <button
            type="button"
            className="d360-pill d360-search-nav-btn"
            disabled={matchSummary.totalMatches === 0}
            aria-label="Next match"
            title="Next match (Enter)"
            onClick={onNextMatch}
          >
            ↓
          </button>
        </div>
      )}
    </div>
  );
}

function PayloadToolbarControls(props: PayloadControlsProps) {
  const {
    hasResult,
    hasBranches,
    decodedCount,
    payloadView,
    decodeEnabled,
    jsonFormat,
    indentSize,
    copyStatus
  } = props;

  const decodeLabel = decodeEnabled
    ? `Decoded${decodedCount > 0 ? ` (${decodedCount})` : ''}`
    : decodedCount > 0
      ? `Decode (${decodedCount})`
      : 'Decode';

  return (
    <div className="d360-payload-controls">
      <PayloadSearchControls
        hasResult={hasResult}
        jsonSearch={props.jsonSearch}
        searchActive={props.searchActive}
        activeMatchIndex={props.activeMatchIndex}
        matchSummary={props.matchSummary}
        searchInputRef={props.searchInputRef}
        onSearchChange={props.onSearchChange}
        onSearchKeyDown={props.onSearchKeyDown}
        onPrevMatch={props.onPrevMatch}
        onNextMatch={props.onNextMatch}
      />
      <div className="d360-pills">
        {(['tree', 'raw'] as const).map((v) => (
          <button
            key={v}
            type="button"
            className={`d360-pill ${payloadView === v ? 'active' : ''}`}
            onClick={() => props.onSelectView(v)}
          >
            {v === 'tree' ? 'JSON Tree' : 'Raw JSON'}
          </button>
        ))}
      </div>

      <span className="d360-toolbar-divider" aria-hidden="true" />

      {payloadView !== 'raw' && (
        <>
          <button
            type="button"
            className="d360-pill"
            disabled={!hasResult || !hasBranches}
            title="Expand all nodes in the JSON tree"
            onClick={props.onExpandAll}
          >
            Expand all
          </button>
          <button
            type="button"
            className="d360-pill"
            disabled={!hasResult || !hasBranches}
            title="Collapse all nodes in the JSON tree"
            onClick={props.onCollapseAll}
          >
            Collapse all
          </button>
          <span className="d360-toolbar-divider" aria-hidden="true" />
        </>
      )}

      <button
        type="button"
        className={`d360-pill ${decodeEnabled ? 'active' : ''}`}
        disabled={!hasResult}
        title="Recursively decode embedded stringified, escaped, HTML-encoded, or URL-encoded JSON fields (e.g. json_blob__c)"
        onClick={props.onToggleDecode}
      >
        {decodeLabel}
      </button>

      <button
        type="button"
        className={`d360-pill ${payloadView === 'raw' && jsonFormat === 'beautify' ? 'active' : ''}`}
        disabled={!hasResult}
        title="Decode embedded JSON and format output with syntax highlighting"
        onClick={props.onBeautify}
      >
        Beautify
      </button>

      <button
        type="button"
        className={`d360-pill ${payloadView === 'raw' && jsonFormat === 'compact' ? 'active' : ''}`}
        disabled={!hasResult}
        title="Format JSON output as compact single-line JSON"
        onClick={props.onCompact}
      >
        Compact
      </button>

      {payloadView === 'raw' && jsonFormat !== 'compact' && hasResult && (
        <button
          type="button"
          className="d360-pill"
          title="Toggle JSON indentation (2 or 4 spaces)"
          onClick={props.onToggleIndent}
        >
          {indentSize}sp
        </button>
      )}

      <button
        type="button"
        className="d360-btn d360-btn-sm"
        disabled={!hasResult}
        aria-label="Copy JSON result"
        onClick={props.onCopy}
      >
        {copyStatus === 'copied' ? 'Copied' : copyStatus === 'failed' ? 'Copy failed' : 'Copy JSON'}
      </button>

      {props.onClear && (
        <button
          type="button"
          className="d360-btn d360-btn-sm"
          disabled={!hasResult}
          aria-label="Clear JSON result"
          title="Clear JSON result"
          onClick={props.onClear}
        >
          Clear
        </button>
      )}
    </div>
  );
}

type PayloadView = 'tree' | 'raw';
type JsonFormat = 'raw' | 'beautify' | 'compact';

/**
 * Debounced payload search plus the active-match cursor: match counting for the current view,
 * Prev/Next stepping (wrapping), Enter/Shift+Enter in the search box, and scrolling the active mark
 * into view. The cursor resets whenever the payload or any search-affecting setting changes.
 */
function usePayloadSearchNavigation(options: {
  payloadRef: RefObject<HTMLDivElement | null>;
  displayPayload: unknown;
  formattedJson: string;
  payloadView: PayloadView;
  jsonFormat: JsonFormat;
  indentSize: 2 | 4;
}) {
  const { payloadRef, displayPayload, formattedJson, payloadView, jsonFormat, indentSize } = options;
  const debounced = useDebouncedSearch(SEARCH_DEBOUNCE_MS);
  const [treeMatchSummary, setTreeMatchSummary] = useState<SearchMatchSummary>(EMPTY_MATCH_SUMMARY);

  const effectiveSearch = debounced.debouncedQuery.trim();
  const rawSearchRender = useMemo(() => {
    if (payloadView !== 'raw' || !formattedJson) {
      return { content: formattedJson, summary: EMPTY_MATCH_SUMMARY };
    }
    return renderRawJsonWithSearch(formattedJson, {
      syntaxHighlight: jsonFormat === 'beautify',
      query: effectiveSearch,
      maxSyntaxChars: JSON_HIGHLIGHT_MAX_CHARS
    });
  }, [payloadView, formattedJson, jsonFormat, effectiveSearch]);

  const matchSummary = payloadView === 'raw' ? rawSearchRender.summary : treeMatchSummary;
  const searchKey = `${effectiveSearch}|${payloadView}|${jsonFormat}|${indentSize}`;
  const [cursor, setCursor] = useState<{ payload: unknown; key: string; index: number }>({
    payload: displayPayload,
    key: searchKey,
    index: 0
  });
  const rawIndex = cursor.payload === displayPayload && cursor.key === searchKey ? cursor.index : 0;
  const activeMatchIndex = matchSummary.totalMatches > 0 ? Math.min(rawIndex, matchSummary.totalMatches - 1) : 0;

  useActiveSearchMark(payloadRef, searchKey, displayPayload, effectiveSearch, activeMatchIndex, matchSummary.totalMatches);

  const handleTreeMatchSummaryChange = useCallback((next: SearchMatchSummary) => {
    setTreeMatchSummary((prev) =>
      prev.totalMatches === next.totalMatches && prev.truncated === next.truncated ? prev : next
    );
  }, []);

  const stepMatch = (delta: 1 | -1) => {
    if (matchSummary.totalMatches <= 0) return;
    setCursor({
      payload: displayPayload,
      key: searchKey,
      index: (activeMatchIndex + delta + matchSummary.totalMatches) % matchSummary.totalMatches
    });
  };

  const handleSearchKeyDown = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    if (debounced.query !== debounced.debouncedQuery) {
      debounced.flush();
      return;
    }
    stepMatch(e.shiftKey ? -1 : 1);
  };

  return {
    query: debounced.query,
    setQuery: debounced.setQuery,
    resetQuery: debounced.reset,
    effectiveSearch,
    rawContent: rawSearchRender.content,
    matchSummary,
    activeMatchIndex,
    stepMatch,
    handleSearchKeyDown,
    handleTreeMatchSummaryChange
  };
}

function PayloadBody({
  result,
  payloadRef,
  rawPreRef,
  payloadView,
  jsonFormat,
  rawContent,
  displayPayload,
  search,
  treeCommand,
  onTreeMatchSummaryChange,
  onOpenMenu
}: {
  result: DataGraphQueryResult | null;
  payloadRef: RefObject<HTMLDivElement | null>;
  rawPreRef: RefObject<HTMLPreElement | null>;
  payloadView: PayloadView;
  jsonFormat: JsonFormat;
  rawContent: ReactNode;
  displayPayload: unknown;
  search: string;
  treeCommand: JsonTreeCommand | null;
  onTreeMatchSummaryChange: (summary: SearchMatchSummary) => void;
  onOpenMenu: (coords: { x: number; y: number }, rowLine?: FlatJsonLine) => void;
}) {
  // Tree rows provide their own (roving) Tab stop; raw JSON has no rows, so the container itself is
  // the keyboard entry point for its context menu.
  const tabIndex = !result ? undefined : payloadView === 'raw' ? 0 : -1;

  const handleKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!result || !isContextMenuKey(e)) return;
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    onOpenMenu({ x: Math.round(rect.left + 24), y: Math.round(rect.top + 24) });
  };

  return (
    <div
      ref={payloadRef}
      className="d360-payload"
      tabIndex={tabIndex}
      aria-label={result && payloadView === 'raw' ? 'Raw JSON payload' : undefined}
      onKeyDown={handleKeyDown}
      onContextMenu={(e: ReactMouseEvent<HTMLDivElement>) => {
        if (!result) return;
        e.preventDefault();
        e.stopPropagation();
        onOpenMenu({ x: e.clientX, y: e.clientY });
      }}
    >
      {!result ? (
        <div className="d360-empty">
          Enter a lookup key or Primary Key ID and click <strong>Fetch Graph</strong>.
        </div>
      ) : payloadView === 'raw' ? (
        <pre
          ref={rawPreRef}
          className="d360-json-pre"
          data-testid="d360-raw-json"
          style={{ margin: 0, whiteSpace: jsonFormat === 'compact' ? 'pre-wrap' : 'pre', wordBreak: 'break-word' }}
        >
          {rawContent}
        </pre>
      ) : (
        <JsonPayloadTree
          payload={displayPayload}
          search={search}
          command={treeCommand}
          onMatchSummaryChange={onTreeMatchSummaryChange}
          onRowContextMenu={onOpenMenu}
        />
      )}
    </div>
  );
}

export interface GraphPayloadViewerProps {
  result: DataGraphQueryResult | null;
  statusNotice: string | null;
  onClear?: () => void;
}

export function GraphPayloadViewer({ result, statusNotice, onClear }: GraphPayloadViewerProps) {
  const [payloadView, setPayloadView] = useState<PayloadView>('tree');
  const [decodeEnabled, setDecodeEnabled] = useState(false);
  const [jsonFormat, setJsonFormat] = useState<JsonFormat>('raw');
  const [indentSize, setIndentSize] = useState<2 | 4>(2);
  const [treeCommand, setTreeCommand] = useState<JsonTreeCommand | null>(null);

  const payloadRef = useRef<HTMLDivElement | null>(null);
  const rawPreRef = useRef<HTMLPreElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const { notice: copyNotice, showNotice } = useTransientNotice();

  const rawActivePayload = result
    ? result.records.length === 1
      ? result.records[0]
      : result.records
    : null;
  const decodedInfo = useMemo(
    () => (rawActivePayload !== null ? decodeEmbeddedJsonPayload(rawActivePayload) : { value: null, decodedCount: 0 }),
    [rawActivePayload]
  );
  const displayPayload = decodeEnabled ? decodedInfo.value : rawActivePayload;
  const hasBranches = useMemo(() => payloadHasBranches(displayPayload), [displayPayload]);
  const formattedJson = useMemo(
    () =>
      displayPayload !== null
        ? formatJsonPayload(displayPayload, jsonFormat === 'compact' ? 'compact' : 'beautify', indentSize)
        : '',
    [displayPayload, jsonFormat, indentSize]
  );

  const search = usePayloadSearchNavigation({
    payloadRef,
    displayPayload,
    formattedJson,
    payloadView,
    jsonFormat,
    indentSize
  });
  const contextMenu = usePayloadContextMenu({
    result,
    payloadView,
    formattedJson,
    indentSize,
    payloadRef,
    rawPreRef,
    showNotice
  });
  const { copyStatus, copy } = useCopyFeedback(formattedJson);
  const dispatchTreeCommand = (action: 'expand' | 'collapse') =>
    setTreeCommand((prev) => ({ action, seq: (prev?.seq ?? 0) + 1 }));

  const handleViewerKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!result) return;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'f') {
      e.preventDefault();
      searchInputRef.current?.focus();
      searchInputRef.current?.select();
    }
  };

  const handleClear = onClear
    ? () => {
        search.resetQuery();
        setTreeCommand(null);
        contextMenu.close();
        onClear();
      }
    : undefined;

  return (
    <div className="d360-payload-viewer" onKeyDown={handleViewerKeyDown}>
      <div className="d360-telemetry">
        <PayloadTelemetrySummary result={result} statusNotice={statusNotice} copyNotice={copyNotice} />
        <PayloadToolbarControls
          hasResult={Boolean(result)}
          hasBranches={hasBranches}
          decodedCount={decodedInfo.decodedCount}
          jsonSearch={search.query}
          searchActive={search.effectiveSearch.length > 0}
          activeMatchIndex={search.activeMatchIndex}
          matchSummary={search.matchSummary}
          searchInputRef={searchInputRef}
          payloadView={payloadView}
          decodeEnabled={decodeEnabled}
          jsonFormat={jsonFormat}
          indentSize={indentSize}
          copyStatus={copyStatus}
          onSearchChange={search.setQuery}
          onSearchKeyDown={search.handleSearchKeyDown}
          onPrevMatch={() => search.stepMatch(-1)}
          onNextMatch={() => search.stepMatch(1)}
          onSelectView={(v) => {
            setPayloadView(v);
            if (v === 'raw') setJsonFormat('raw');
          }}
          onExpandAll={() => dispatchTreeCommand('expand')}
          onCollapseAll={() => dispatchTreeCommand('collapse')}
          onToggleDecode={() => setDecodeEnabled((prev) => !prev)}
          onBeautify={() => {
            if (!(payloadView === 'raw' && jsonFormat === 'beautify')) setDecodeEnabled(true);
            setJsonFormat('beautify');
            setPayloadView('raw');
          }}
          onCompact={() => {
            setJsonFormat('compact');
            setPayloadView('raw');
          }}
          onToggleIndent={() => setIndentSize((prev) => (prev === 2 ? 4 : 2))}
          onCopy={() => void copy()}
          onClear={handleClear}
        />
      </div>

      {result && result.warnings.length > 0 && (
        <div className="d360-prod-strip">
          <span>{result.warnings.join(' · ')}</span>
        </div>
      )}

      <PayloadBody
        result={result}
        payloadRef={payloadRef}
        rawPreRef={rawPreRef}
        payloadView={payloadView}
        jsonFormat={jsonFormat}
        rawContent={search.rawContent}
        displayPayload={displayPayload}
        search={search.effectiveSearch}
        treeCommand={treeCommand}
        onTreeMatchSummaryChange={search.handleTreeMatchSummaryChange}
        onOpenMenu={contextMenu.openAt}
      />

      {contextMenu.menu && (
        <ContextMenu
          key={contextMenu.menu.openSeq}
          x={contextMenu.menu.x}
          y={contextMenu.menu.y}
          items={contextMenu.menu.items}
          ariaLabel="Data Graph output actions"
          onClose={contextMenu.close}
        />
      )}
    </div>
  );
}
