import { useRef, type CSSProperties, type KeyboardEvent, type RefObject } from 'react';

export interface SearchInputProps {
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  clearAriaLabel?: string;
  style?: CSSProperties;
  inputRef?: RefObject<HTMLInputElement | null>;
  onKeyDown?: (e: KeyboardEvent<HTMLInputElement>) => void;
}

/**
 * Filter/search input with an inline clear (`×`) button and Escape-to-clear keyboard support.
 */
export function SearchInput({
  value,
  onChange,
  placeholder,
  ariaLabel,
  clearAriaLabel = 'Clear search',
  style,
  inputRef: externalInputRef,
  onKeyDown
}: SearchInputProps) {
  const internalRef = useRef<HTMLInputElement | null>(null);
  const inputRef = externalInputRef ?? internalRef;

  const handleClear = () => {
    onChange('');
    inputRef.current?.focus();
  };

  return (
    <div className="d360-search-box" style={style}>
      <input
        ref={inputRef}
        className="d360-input d360-search-input"
        value={value}
        aria-label={ariaLabel}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && value) {
            e.preventDefault();
            handleClear();
            return;
          }
          onKeyDown?.(e);
        }}
      />
      {value.length > 0 && (
        <button
          type="button"
          className="d360-search-clear"
          aria-label={clearAriaLabel}
          title={clearAriaLabel}
          onClick={handleClear}
        >
          ×
        </button>
      )}
    </div>
  );
}
