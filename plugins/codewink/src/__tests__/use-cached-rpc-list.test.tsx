// @vitest-environment jsdom
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const realtime = vi.hoisted(() => ({ handlers: new Map<string, () => void>() }));
vi.mock('@zana-ai/zcc-plugin-sdk/app', async (importActual) => ({
  ...(await importActual<Record<string, unknown>>()),
  useRealtime: (event: string, handler: () => void) => { realtime.handlers.set(event, handler); }
}));

import { useCachedRpcList } from '../app/useCachedRpcList.ts';

afterEach(() => { cleanup(); realtime.handlers.clear(); });

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => { resolve = r; });
  return { promise, resolve };
}

describe('useCachedRpcList', () => {
  it('does not let a realtime reload supersede an in-flight forced refresh', async () => {
    const refresh = deferred<string[]>();
    const call = vi.fn(async (_method: string, args?: unknown) => {
      if ((args as { refresh?: boolean } | undefined)?.refresh) return refresh.promise;
      return ['stale'];
    });
    let cache: string[] | null = null;
    const rpc = { call };
    const { result } = renderHook(() =>
      useCachedRpcList<string>({
        rpc,
        method: 'list',
        readCache: () => cache,
        writeCache: (value) => { cache = value; },
        reloadEvent: 'evt'
      })
    );
    await waitFor(() => expect(result.current.items).toEqual(['stale']));

    act(() => result.current.refresh());
    expect(result.current.refreshing).toBe(true);
    act(() => realtime.handlers.get('evt')?.());
    // The realtime reload is skipped while the forced refresh is in flight.
    expect(call).toHaveBeenCalledTimes(2);

    await act(async () => { refresh.resolve(['fresh']); });
    await waitFor(() => expect(result.current.items).toEqual(['fresh']));
    expect(result.current.refreshing).toBe(false);
    expect(cache).toEqual(['fresh']);

    // Once the refresh settles, realtime reloads resume.
    act(() => realtime.handlers.get('evt')?.());
    expect(call).toHaveBeenCalledTimes(3);
  });

  it('surfaces errors and clears the refreshing state when a forced refresh fails', async () => {
    const call = vi.fn(async (_method: string, args?: unknown) => {
      if ((args as { refresh?: boolean } | undefined)?.refresh) throw new Error('catalog down');
      return ['a'];
    });
    const rpc = { call };
    const { result } = renderHook(() =>
      useCachedRpcList<string>({ rpc, method: 'list', readCache: () => null, writeCache: () => {}, reloadEvent: 'evt' })
    );
    await waitFor(() => expect(result.current.items).toEqual(['a']));
    act(() => result.current.refresh());
    await waitFor(() => expect(result.current.error).toContain('catalog down'));
    expect(result.current.refreshing).toBe(false);
    expect(result.current.items).toEqual(['a']);
  });
});
