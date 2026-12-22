import { useEffect, useRef, useState } from 'react';
import { copyTextToClipboard } from './ui-utils.ts';

const COPY_FEEDBACK_MS = 1500;

export interface ErrorAlertProps {
  message: string;
  variant?: 'banner' | 'box';
  prefix?: string;
  onDismiss?: () => void;
  /** Optional primary recovery action rendered before Copy (e.g. "Refresh credentials"). */
  action?: { label: string; onClick: () => void; disabled?: boolean; title?: string };
}

/**
 * Red error display with explicitly selectable text (`user-select: text`) and a Copy button.
 */
export function ErrorAlert({ message, variant = 'banner', prefix, onDismiss, action }: ErrorAlertProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setCopied(false);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [message]);

  const fullText = prefix ? `${prefix}${message}` : message;

  const handleCopy = async () => {
    const ok = await copyTextToClipboard(fullText);
    if (!ok) return;
    setCopied(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setCopied(false), COPY_FEEDBACK_MS);
  };

  const containerClass = variant === 'box' ? 'd360-gate-error-box' : 'd360-error-banner';

  return (
    <div className={containerClass} role="alert">
      <span className="d360-error-text">{fullText}</span>
      <div className="d360-error-actions">
        {action && (
          <button
            type="button"
            className="d360-btn d360-btn-sm d360-btn-primary"
            title={action.title}
            disabled={action.disabled}
            onClick={action.onClick}
          >
            {action.label}
          </button>
        )}
        <button
          type="button"
          className="d360-btn d360-btn-sm"
          aria-label="Copy error"
          title="Copy error message to clipboard"
          onClick={() => void handleCopy()}
        >
          {copied ? 'Copied' : 'Copy'}
        </button>
        {onDismiss && (
          <button type="button" className="d360-btn d360-btn-sm" onClick={onDismiss}>
            Dismiss
          </button>
        )}
      </div>
    </div>
  );
}
