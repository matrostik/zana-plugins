import { clamp, SETTING_LIMITS } from '../shared/settings.js';
/** Helpers for reading untrusted RPC, CLI tool, and stored values. */

export function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

/** The trimmed string at `key`, or '' when it is missing or not a string. */
export function asString(record: Record<string, unknown>, key: string): string {
  const val = record[key];
  return typeof val === 'string' ? val.trim() : '';
}

export function asBoolean(record: Record<string, unknown>, key: string): boolean | undefined {
  const val = record[key];
  return typeof val === 'boolean' ? val : undefined;
}

const DEFAULT_PAGE_SIZE = 100;

/** How many commits to list; anything that is not a number gives the default. */
export function readPageSize(value: unknown, fallback = DEFAULT_PAGE_SIZE): number {
  const count = typeof value === 'string' ? Number.parseInt(value, 10) : value;
  return typeof count === 'number' && Number.isFinite(count)
    ? clamp(Math.floor(count), SETTING_LIMITS.listedCommits)
    : fallback;
}
