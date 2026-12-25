import React from 'react';
import type { GitAction } from '../../../shared/git-action.js';
import type { DialogHost, GitDialogKind } from './dialog-types.js';

export interface GitDialogShellProps {
  kind: GitDialogKind;
  host: DialogHost;
  title: string;
  children: React.ReactNode;
  /** Leave out for a dialog that only shows information. */
  submit?: {
    label: string;
    /** Runs when the button is clicked, before the dialog closes. */
    action: GitAction;
    disabled?: boolean;
    danger?: boolean;
    testId?: string;
  };
}

/** The frame shared by every dialog: backdrop, title bar, and a footer that runs one git action. */
export function GitDialog({ kind, host, title, children, submit }: GitDialogShellProps) {
  const { onClose, onRunAction } = host;
  return (
    <div className="gg-modal-backdrop" onClick={onClose}>
      <div
        className="gg-modal"
        onClick={(e) => e.stopPropagation()}
        data-testid={`gg-dialog-${kind}`}
      >
        <div className="gg-modal-header">
          <span>{title}</span>
          <button type="button" className="gg-btn gg-btn-icon" onClick={onClose}>
            ✕
          </button>
        </div>
        <div className="gg-modal-body">{children}</div>
        <div className="gg-modal-footer">
          <button type="button" className="gg-btn" onClick={onClose}>
            {submit ? 'Cancel' : 'Close'}
          </button>
          {submit && (
            <button
              type="button"
              className={`gg-btn ${submit.danger ? 'gg-btn-danger' : 'gg-btn-primary'}`}
              data-testid={submit.testId}
              disabled={submit.disabled}
              onClick={() => {
                onRunAction(submit.action);
                onClose();
              }}
            >
              {submit.label}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function TextField(props: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
}) {
  return (
    <div className="gg-field">
      <label className="gg-field-label">{props.label}</label>
      <input
        type="text"
        className="gg-input"
        placeholder={props.placeholder}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        autoFocus={props.autoFocus}
      />
    </div>
  );
}

export function CheckboxField(props: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="gg-checkbox-row">
      <input
        type="checkbox"
        checked={props.checked}
        onChange={(e) => props.onChange(e.target.checked)}
      />
      <span>{props.label}</span>
    </label>
  );
}
