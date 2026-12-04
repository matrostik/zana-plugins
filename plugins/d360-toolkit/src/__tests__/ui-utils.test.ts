// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import {
  normalizeSqlPageSize,
  readStoredSqlPageSize,
  SQL_PAGE_SIZE_STORAGE_KEY,
  writeStoredSqlPageSize
} from '../app/ui-utils.ts';
import { UI_SQL_PAGE_SIZE, UI_SQL_PAGE_SIZE_OPTIONS } from '../shared/types.ts';

function installMemoryLocalStorage(): Storage {
  const store = new Map<string, string>();
  const storage: Storage = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    }
  };
  Object.defineProperty(window, 'localStorage', {
    value: storage,
    configurable: true,
    writable: true
  });
  return storage;
}

describe('ui-utils: SQL page size helpers', () => {
  afterEach(() => {
    installMemoryLocalStorage().clear();
  });

  it('accepts every configured page size option and falls back to default for invalid values', () => {
    for (const option of UI_SQL_PAGE_SIZE_OPTIONS) {
      expect(normalizeSqlPageSize(option)).toBe(option);
    }
    expect(normalizeSqlPageSize(777)).toBe(UI_SQL_PAGE_SIZE);
    expect(normalizeSqlPageSize(0)).toBe(UI_SQL_PAGE_SIZE);
    expect(normalizeSqlPageSize(-10)).toBe(UI_SQL_PAGE_SIZE);
    expect(normalizeSqlPageSize(Number.NaN)).toBe(UI_SQL_PAGE_SIZE);
  });

  it('persists and normalizes page size values through localStorage', () => {
    const storage = installMemoryLocalStorage();
    expect(readStoredSqlPageSize()).toBe(UI_SQL_PAGE_SIZE);

    writeStoredSqlPageSize(500);
    expect(storage.getItem(SQL_PAGE_SIZE_STORAGE_KEY)).toBe('500');
    expect(readStoredSqlPageSize()).toBe(500);

    storage.setItem(SQL_PAGE_SIZE_STORAGE_KEY, '9999');
    expect(readStoredSqlPageSize()).toBe(UI_SQL_PAGE_SIZE);

    storage.setItem(SQL_PAGE_SIZE_STORAGE_KEY, 'not-a-number');
    expect(readStoredSqlPageSize()).toBe(UI_SQL_PAGE_SIZE);
  });
});
