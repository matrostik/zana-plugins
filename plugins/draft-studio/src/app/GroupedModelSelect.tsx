import React from 'react';
import type { ProviderOption } from './studioConstants.ts';
import { encodeModelValue } from './studioFormatters.ts';

export interface CustomModelFallbackOption {
  value: string;
  label: string;
}

export interface GroupedModelSelectProps {
  id: string;
  ariaLabel: string;
  value: string;
  providerOptions: ProviderOption[];
  customOption?: CustomModelFallbackOption | null;
  emptyOptionLabel?: string;
  disabled?: boolean;
  isLoading: boolean;
  refreshDisabled?: boolean;
  refreshAriaLabel?: string;
  refreshTitleLoading?: string;
  refreshTitleIdle?: string;
  rowClassName?: string;
  rowTitle?: string;
  selectClassName?: string;
  refreshClassName?: string;
  onChange: (rawValue: string) => void;
  onRefresh: () => void;
}

/**
 * Shared grouped provider/model `<select>` + refresh control used across the
 * Composer dictation popover, Draft Studio Settings, and Studio Inspector.
 */
export function GroupedModelSelect({
  id,
  ariaLabel,
  value,
  providerOptions,
  customOption,
  emptyOptionLabel,
  disabled = false,
  isLoading,
  refreshDisabled,
  refreshAriaLabel = 'Refresh models',
  refreshTitleLoading = 'Refreshing models…',
  refreshTitleIdle = 'Refresh models',
  rowClassName = 'ds-model-row',
  rowTitle,
  selectClassName = 'ds-select',
  refreshClassName = 'ds-refresh-btn',
  onChange,
  onRefresh
}: GroupedModelSelectProps): React.ReactElement {
  const nonEmptyProviders = providerOptions.filter((p) => p.models.length > 0);
  const showEmptyOption = nonEmptyProviders.length === 0 && !customOption && Boolean(emptyOptionLabel);

  return (
    <div className={rowClassName} title={rowTitle}>
      <select
        id={id}
        className={selectClassName}
        aria-label={ariaLabel}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
      >
        {showEmptyOption ? <option value="">{emptyOptionLabel}</option> : null}
        {customOption ? <option value={customOption.value}>{customOption.label}</option> : null}
        {nonEmptyProviders.map((prov) => (
          <optgroup key={prov.id} label={`${prov.displayName}${prov.isComposerMatch ? ' ★' : ''}`}>
            {prov.models.map((m) => {
              const encoded = encodeModelValue(prov.id, m.key || m.id);
              return (
                <option key={encoded} value={encoded}>
                  {m.label}{m.isComposerMatch ? ' ★' : ''}
                </option>
              );
            })}
          </optgroup>
        ))}
      </select>
      <button
        type="button"
        className={refreshClassName}
        onClick={onRefresh}
        disabled={refreshDisabled ?? (disabled || isLoading)}
        aria-label={refreshAriaLabel}
        title={isLoading ? refreshTitleLoading : refreshTitleIdle}
      >
        {isLoading ? '…' : '↻'}
      </button>
    </div>
  );
}
