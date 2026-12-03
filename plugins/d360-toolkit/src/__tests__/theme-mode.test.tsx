// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  THEME_MODE_STORAGE_KEY,
  detectHostThemeMode,
  parseColorLuminance,
  parseThemeModePreference,
  resolveThemeMode
} from '../app/themeMode.ts';

const mockRpcCall = vi.fn();
vi.mock('@zana-ai/zcc-plugin-sdk/app', () => ({
  definePluginApp: (setup: unknown) => ({ __zccPluginApp: true, setup }),
  useRpc: () => ({ call: mockRpcCall }),
  useZccContext: () => ({ projectId: 'proj-theme', threadId: null })
}));

vi.mock('../app/SqlEditor.tsx', () => ({
  SqlEditor: ({ value, onChange }: { value: string; onChange: (v: string) => void }) => (
    <textarea aria-label="SQL Editor" value={value} onChange={(e) => onChange(e.target.value)} />
  )
}));

import { D360ProjectTab } from '../app/D360ProjectTab.tsx';
import { resetGraphViewStateStore } from '../app/graphViewStateStore.ts';
import { resetProjectSessionStore } from '../app/projectSessionStore.ts';
import { resetSqlWorkbenchStateStore } from '../app/sqlWorkbenchStateStore.ts';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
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
}

function resetHostThemeMarkers(): void {
  for (const attr of ['data-theme', 'data-color-scheme', 'data-mode', 'data-zcc-theme']) {
    document.documentElement.removeAttribute(attr);
    document.body.removeAttribute(attr);
  }
  document.documentElement.className = '';
  document.body.className = '';
  document.documentElement.style.cssText = '';
  document.body.style.cssText = '';
}

function setupDefaultRpcMock(): void {
  mockRpcCall.mockImplementation(async (method: string) => {
    switch (method) {
      case 'workbench.load':
        return {
          projectId: 'proj-theme',
          projectName: 'Theme Test',
          projectPath: '/tmp/theme',
          binding: { projectId: 'proj-theme', orgKey: 'demo-org', dataspace: 'default', dataspaceSelected: true },
          tabs: [{ id: 't1', projectId: 'proj-theme', dataspace: 'default', title: 'Query 1.sql', sql: 'SELECT 1', updatedAt: 1 }],
          savedQueries: [],
          history: [],
          graphPresets: []
        };
      case 'orgs.list':
        return [
          {
            alias: 'demo-org',
            username: 'demo@example.com',
            instanceUrl: 'https://demo.my.salesforce.com',
            isDefaultUsername: true,
            isScratch: false,
            isSandbox: true,
            isDevHub: false,
            environment: 'sandbox',
            isProd: false,
            apiVersion: 'v65.0',
            defaultDataspace: 'default',
            transportMode: 'native-fetch'
          }
        ];
      case 'dataspaces.list':
        return [{ name: 'default', label: 'Default', status: 'Active' }];
      case 'catalog.loadSection':
        return { objects: [], totalCount: 0, hasMore: false };
      case 'graphs.list':
        return [];
      default:
        return null;
    }
  });
}

describe('themeMode helpers', () => {
  beforeEach(() => {
    resetHostThemeMarkers();
  });

  afterEach(() => {
    resetHostThemeMarkers();
    vi.restoreAllMocks();
  });

  it('parses theme mode preferences with safe fallback to auto', () => {
    expect(parseThemeModePreference('auto')).toBe('auto');
    expect(parseThemeModePreference('light')).toBe('light');
    expect(parseThemeModePreference('dark')).toBe('dark');
    expect(parseThemeModePreference('invalid')).toBe('auto');
    expect(parseThemeModePreference(null)).toBe('auto');
    expect(parseThemeModePreference(undefined)).toBe('auto');
  });

  it('resolves explicit overrides and auto host mode', () => {
    expect(resolveThemeMode('auto', 'dark')).toBe('dark');
    expect(resolveThemeMode('auto', 'light')).toBe('light');
    expect(resolveThemeMode('light', 'dark')).toBe('light');
    expect(resolveThemeMode('dark', 'light')).toBe('dark');
  });

  it('computes color luminance for hex, rgb, and rgba while ignoring transparent values', () => {
    expect(parseColorLuminance('#ffffff')).toBeCloseTo(1, 2);
    expect(parseColorLuminance('#000')).toBeCloseTo(0, 2);
    expect(parseColorLuminance('#0e1117')).toBeLessThan(0.15);
    expect(parseColorLuminance('rgb(246, 247, 249)')).toBeGreaterThan(0.9);
    expect(parseColorLuminance('rgba(0, 0, 0, 0)')).toBeNull();
    expect(parseColorLuminance('transparent')).toBeNull();
    expect(parseColorLuminance('not-a-color')).toBeNull();
  });

  it('detects host light/dark mode from document attributes, classes, and CSS background', () => {
    document.documentElement.setAttribute('data-theme', 'dark');
    expect(detectHostThemeMode(document, window)).toBe('dark');

    document.documentElement.setAttribute('data-theme', 'zana-light');
    expect(detectHostThemeMode(document, window)).toBe('light');

    resetHostThemeMarkers();
    document.body.classList.add('dark');
    expect(detectHostThemeMode(document, window)).toBe('dark');

    resetHostThemeMarkers();
    document.body.style.backgroundColor = 'rgb(14, 17, 23)';
    expect(detectHostThemeMode(document, window)).toBe('dark');

    resetHostThemeMarkers();
    document.body.style.backgroundColor = 'rgb(246, 247, 249)';
    expect(detectHostThemeMode(document, window)).toBe('light');
  });

  it('falls back to prefers-color-scheme media query when no document theme marker is set', () => {
    const matchMediaSpy = vi.fn().mockReturnValue({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn()
    });
    vi.stubGlobal('matchMedia', matchMediaSpy);

    expect(detectHostThemeMode(document, window)).toBe('dark');
    expect(matchMediaSpy).toHaveBeenCalledWith('(prefers-color-scheme: dark)');

    vi.unstubAllGlobals();
  });
});

describe('D360ProjectTab Swiss Observatory theme mode integration', () => {
  const originalLocalStorage = window.localStorage;

  beforeEach(() => {
    resetHostThemeMarkers();
    resetGraphViewStateStore();
    resetProjectSessionStore();
    resetSqlWorkbenchStateStore();
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      value: createMemoryStorage()
    });
    mockRpcCall.mockReset();
    setupDefaultRpcMock();
  });

  afterEach(() => {
    cleanup();
    resetHostThemeMarkers();
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      value: originalLocalStorage
    });
    vi.restoreAllMocks();
  });

  it('applies Swiss Observatory theme, follows Zana host mode in Auto, and persists manual overrides', async () => {
    document.documentElement.setAttribute('data-theme', 'dark');
    const { container, unmount } = render(<D360ProjectTab />);

    await waitFor(() => {
      expect(screen.getByRole('group', { name: 'Theme mode' })).toBeTruthy();
    });

    const root = container.querySelector('.d360-root');
    expect(root?.getAttribute('data-d360-theme')).toBe('swiss');
    expect(root?.getAttribute('data-d360-mode')).toBe('dark');

    const autoBtn = screen.getByRole('button', { name: 'Auto' });
    const lightBtn = screen.getByRole('button', { name: 'Light' });
    const darkBtn = screen.getByRole('button', { name: 'Dark' });
    expect(autoBtn.getAttribute('aria-pressed')).toBe('true');

    // Host switches to light while in Auto mode -> D360 follows live
    await act(async () => {
      document.documentElement.setAttribute('data-theme', 'light');
      await Promise.resolve();
    });
    await waitFor(() => {
      expect(root?.getAttribute('data-d360-mode')).toBe('light');
    });

    // User manually selects Dark -> overrides light host and persists to localStorage
    fireEvent.click(darkBtn);
    expect(root?.getAttribute('data-d360-mode')).toBe('dark');
    expect(darkBtn.getAttribute('aria-pressed')).toBe('true');
    expect(window.localStorage.getItem(THEME_MODE_STORAGE_KEY)).toBe('dark');

    // User switches to Light -> updates attribute and storage
    fireEvent.click(lightBtn);
    expect(root?.getAttribute('data-d360-mode')).toBe('light');
    expect(lightBtn.getAttribute('aria-pressed')).toBe('true');
    expect(window.localStorage.getItem(THEME_MODE_STORAGE_KEY)).toBe('light');

    // Unmount and remount while host is dark -> manual Light preference persists
    unmount();
    document.documentElement.setAttribute('data-theme', 'dark');
    const remounted = render(<D360ProjectTab />);
    await waitFor(() => {
      expect(remounted.container.querySelector('.d360-root')?.getAttribute('data-d360-mode')).toBe('light');
    });
  });
});
