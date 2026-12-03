import { useCallback, useState } from 'react';
import {
  normalizeSqlPageSize,
  readStoredSqlPageSize,
  writeStoredSqlPageSize
} from './ui-utils.ts';

/**
 * Shared SQL results page-size preference hook.
 * When `controlledValue` is omitted, owns local state backed by `localStorage`.
 * When controlled by a parent (e.g. `D360ProjectTab`), skips reading storage
 * and delegates updates to `onControlledChange`.
 */
export function useSqlPageSize(
  controlledValue?: number,
  onControlledChange?: (next: number) => void
): [number, (rawNext: number) => number] {
  const [localPageSize, setLocalPageSize] = useState<number>(() =>
    controlledValue !== undefined ? controlledValue : readStoredSqlPageSize()
  );

  const pageSize = controlledValue ?? localPageSize;

  const setPageSize = useCallback(
    (rawNext: number): number => {
      const normalized = normalizeSqlPageSize(rawNext);
      if (onControlledChange) {
        onControlledChange(normalized);
      } else {
        setLocalPageSize(normalized);
        writeStoredSqlPageSize(normalized);
      }
      return normalized;
    },
    [onControlledChange]
  );

  return [pageSize, setPageSize];
}
