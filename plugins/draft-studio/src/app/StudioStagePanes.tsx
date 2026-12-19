import React, { useMemo } from 'react';
import { usesSttApiKey } from './studioConstants.ts';
import { formatWordCount } from './studioFormatters.ts';
import type { DiffToken } from './textDiff.ts';

export function StudioBanners({
  dictationError,
  showMissingKeyBanner,
  modelErrorMessage,
  sttProvider,
  onSwitchToSystemStt
}: {
  dictationError: string | null;
  showMissingKeyBanner: boolean;
  modelErrorMessage: string | null;
  sttProvider: string;
  onSwitchToSystemStt: () => void;
}): React.ReactElement | null {
  if (!dictationError && !showMissingKeyBanner && !modelErrorMessage) return null;
  return (
    <div className="ds-banner-stack">
      {dictationError ? (
        <div className="ds-banner ds-banner-error" role="alert">
          <span>{dictationError}</span>
          {usesSttApiKey(sttProvider) ? (
            <button type="button" className="ds-btn ds-btn-primary" onClick={onSwitchToSystemStt}>
              Switch to System (Zana Voice)
            </button>
          ) : null}
        </div>
      ) : null}
      {showMissingKeyBanner ? (
        <div className="ds-banner ds-banner-warn" role="status">
          <span>
            API key required for direct {sttProvider === 'openai' ? 'OpenAI Whisper' : 'Google Gemini'} speech-to-text. Add it in Zana Settings or switch to Zana Voice.
          </span>
          <button type="button" className="ds-btn ds-btn-primary" onClick={onSwitchToSystemStt}>
            Switch to System (Zana Voice)
          </button>
        </div>
      ) : null}
      {modelErrorMessage ? (
        <div className="ds-banner ds-banner-warn" role="status">
          <span>{modelErrorMessage}</span>
        </div>
      ) : null}
    </div>
  );
}

export function StudioFooter({
  insertNotice,
  statusNotice,
  idleText = 'Ready',
  className = 'ds-panel-foot'
}: {
  insertNotice: string | null;
  statusNotice: string | null;
  idleText?: string;
  className?: string;
}): React.ReactElement {
  return (
    <footer className={className}>
      <span className="ds-foot-status">
        {insertNotice ? (
          <span className="ds-notice-success" role="status">{insertNotice}</span>
        ) : statusNotice ? (
          <span className="ds-notice" role="status">{statusNotice}</span>
        ) : (
          idleText
        )}
      </span>
      <span className="ds-foot-hint">Right-click selection to copy</span>
    </footer>
  );
}

export function DraftStagePane({
  inputText,
  isCopiedInput,
  textareaRef,
  onChange,
  onPaste,
  onCopy,
  onClear,
  onContextMenu
}: {
  inputText: string;
  isCopiedInput: boolean;
  textareaRef?: React.RefObject<HTMLTextAreaElement | null>;
  onChange: (value: string) => void;
  onPaste: () => void;
  onCopy: () => void;
  onClear: () => void;
  onContextMenu: (e: React.MouseEvent<HTMLElement>) => void;
}): React.ReactElement {
  const wordCount = useMemo(() => formatWordCount(inputText), [inputText]);
  return (
    <section className="ds-panel ds-panel-draft" aria-labelledby="ds-draft-heading">
      <div className="ds-panel-head">
        <div className="ds-panel-title-group">
          <span className="ds-panel-dot" aria-hidden="true" />
          <h2 id="ds-draft-heading" className="ds-pane-title">Draft</h2>
          <span className="ds-word-pill">{wordCount}</span>
        </div>
        <div className="ds-pane-actions">
          <button type="button" className="ds-btn ds-btn-ghost" onClick={onPaste} title="Paste from clipboard into draft" aria-label="Paste into input draft">
            Paste
          </button>
          <button type="button" className="ds-btn ds-btn-ghost" onClick={onCopy} disabled={!inputText} title="Copy draft" aria-label="Copy raw input">
            {isCopiedInput ? 'Copied' : 'Copy'}
          </button>
          <button type="button" className="ds-btn ds-btn-ghost" onClick={onClear} disabled={!inputText} title="Clear draft" aria-label="Clear draft">
            Clear
          </button>
        </div>
      </div>
      <textarea
        ref={textareaRef}
        className="ds-textarea ds-draft-textarea"
        placeholder="Type, paste, or dictate from the panel on the right..."
        value={inputText}
        onChange={(e) => onChange(e.target.value)}
        onContextMenu={onContextMenu}
        aria-label="Raw Input Text"
      />
    </section>
  );
}

function ResultDiffView({
  diffTokens,
  onContextMenu
}: {
  diffTokens: DiffToken[];
  onContextMenu: (e: React.MouseEvent<HTMLElement>) => void;
}): React.ReactElement {
  return (
    <div className="ds-output-view" aria-label="Refined output diff" onContextMenu={onContextMenu}>
      {diffTokens.map((token, idx) => (
        <span
          key={idx}
          className={
            token.type === 'added'
              ? 'ds-diff-added'
              : token.type === 'removed'
                ? 'ds-diff-removed'
                : 'ds-diff-unchanged'
          }
        >
          {token.text}
        </span>
      ))}
    </div>
  );
}

function ResultToolbar({
  outputText,
  wordCount,
  showDiff,
  isCopiedOutput,
  onSetShowDiff,
  onReplaceInput,
  onCopy,
  onClear
}: {
  outputText: string;
  wordCount: string;
  showDiff: boolean;
  isCopiedOutput: boolean;
  onSetShowDiff: (v: boolean) => void;
  onReplaceInput: () => void;
  onCopy: () => void;
  onClear: () => void;
}): React.ReactElement {
  return (
    <div className="ds-panel-head">
      <div className="ds-panel-title-group">
        <span className="ds-panel-dot" aria-hidden="true" />
        <h2 id="ds-result-heading" className="ds-pane-title">Result</h2>
        <span className="ds-word-pill">{wordCount}</span>
      </div>
      <div className="ds-pane-actions">
        <span className="ds-seg" role="group" aria-label="Result view">
          <button type="button" aria-pressed={!showDiff} onClick={() => onSetShowDiff(false)}>Clean</button>
          <button type="button" aria-pressed={showDiff} disabled={!outputText} onClick={() => onSetShowDiff(true)}>Changes</button>
        </span>
        <button type="button" className="ds-btn ds-btn-ghost" onClick={onReplaceInput} disabled={!outputText} title="Move result into draft for another pass">
          Use as draft
        </button>
        <button type="button" className="ds-btn ds-btn-ghost" onClick={onCopy} disabled={!outputText} title="Copy result" aria-label="Copy refined output">
          {isCopiedOutput ? 'Copied' : 'Copy'}
        </button>
        {outputText ? (
          <button type="button" className="ds-btn ds-btn-ghost" onClick={onClear} title="Clear result" aria-label="Clear result">
            Clear
          </button>
        ) : null}
      </div>
    </div>
  );
}

function ResultBody({
  outputText,
  showDiff,
  diffTokens,
  onChange,
  onContextMenu
}: {
  outputText: string;
  showDiff: boolean;
  diffTokens: DiffToken[];
  onChange: (value: string) => void;
  onContextMenu: (e: React.MouseEvent<HTMLElement>) => void;
}): React.ReactElement {
  if (showDiff && outputText) {
    return <ResultDiffView diffTokens={diffTokens} onContextMenu={onContextMenu} />;
  }
  return (
    <textarea
      className="ds-textarea ds-result-textarea"
      placeholder="Your improved, structured, translated text or AI prompt will appear here..."
      value={outputText}
      onChange={(e) => onChange(e.target.value)}
      onContextMenu={onContextMenu}
      aria-label="Refined output"
    />
  );
}

export interface ResultStagePaneProps {
  outputText: string;
  showDiff: boolean;
  diffTokens: DiffToken[];
  isCopiedOutput: boolean;
  insertNotice: string | null;
  statusNotice: string | null;
  lastUsedModel: string | null;
  onSetShowDiff: (v: boolean) => void;
  onReplaceInput: () => void;
  onCopy: () => void;
  onClear: () => void;
  onChange: (value: string) => void;
  onContextMenu: (e: React.MouseEvent<HTMLElement>) => void;
}

export function ResultStagePane(props: ResultStagePaneProps): React.ReactElement {
  const wordCount = useMemo(() => formatWordCount(props.outputText), [props.outputText]);
  return (
    <section className="ds-panel ds-panel-result" aria-labelledby="ds-result-heading">
      <ResultToolbar
        outputText={props.outputText}
        wordCount={wordCount}
        showDiff={props.showDiff}
        isCopiedOutput={props.isCopiedOutput}
        onSetShowDiff={props.onSetShowDiff}
        onReplaceInput={props.onReplaceInput}
        onCopy={props.onCopy}
        onClear={props.onClear}
      />
      <ResultBody
        outputText={props.outputText}
        showDiff={props.showDiff}
        diffTokens={props.diffTokens}
        onChange={props.onChange}
        onContextMenu={props.onContextMenu}
      />
      <StudioFooter
        insertNotice={props.insertNotice}
        statusNotice={props.statusNotice}
        idleText={props.lastUsedModel ? `Last refined · ${props.lastUsedModel}` : 'Ready'}
      />
    </section>
  );
}
