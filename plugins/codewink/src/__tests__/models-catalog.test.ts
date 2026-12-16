import { describe, expect, it, vi } from 'vitest';
import { createProviderCatalogLoader, type CachedProviderCatalog } from '../server/models-catalog.ts';

describe('createProviderCatalogLoader', () => {
  it('caches complete provider catalogs, dedupes concurrent calls, and supports force refresh', async () => {
    let time = 1_000;
    let modelCalls = 0;
    const loader = createProviderCatalogLoader({
      listProviders: async () => [
        { id: 'codex', available: true, displayName: 'Codex', capabilities: { permissionModes: ['read-only', 'full'] } },
        { id: 'disabled', available: false, displayName: 'Disabled' }
      ],
      loadProviderModels: async () => {
        modelCalls++;
        return {
          models: [{ id: 'gpt-5', model: 'GPT-5', supportedReasoningEfforts: [{ reasoningEffort: 'high' }] }],
          selectedOnlyModels: [{ id: 'gpt-5-mini', model: 'GPT-5 Mini', supportedReasoningEfforts: [] }],
          modelLoadError: null
        };
      },
      ttlMs: 60_000,
      now: () => time
    });

    const [a, b] = await Promise.all([loader.load(), loader.load()]);
    expect(modelCalls).toBe(1);
    expect(a).toEqual(b);
    expect(a).toHaveLength(1);
    expect(a[0].models.map((m) => m.id)).toEqual(['gpt-5', 'gpt-5-mini']);

    // Cache hit within TTL
    const c = await loader.load();
    expect(modelCalls).toBe(1);
    expect(c).toEqual(a);

    // Explicit refresh bypasses cache
    await loader.load({ refresh: true });
    expect(modelCalls).toBe(2);

    // Expired cache reloads
    time += 61_000;
    await loader.load();
    expect(modelCalls).toBe(3);

    // Invalidate drops cache
    loader.invalidate();
    await loader.load();
    expect(modelCalls).toBe(4);
    loader.dispose();
  });

  it('prevents a slower in-flight fetch from overwriting a newer refresh in cache', async () => {
    let releaseFirst!: () => void;
    let call = 0;
    const loader = createProviderCatalogLoader({
      listProviders: async () => [{ id: 'codex', available: true, displayName: 'Codex' }],
      loadProviderModels: async () => {
        call++;
        if (call === 1) {
          await new Promise<void>((resolve) => {
            releaseFirst = resolve;
          });
          return { models: [{ id: 'stale-model', model: 'Stale', supportedReasoningEfforts: [] }] };
        }
        return { models: [{ id: 'fresh-model', model: 'Fresh', supportedReasoningEfforts: [] }] };
      }
    });

    const firstPromise = loader.load();
    await Promise.resolve();
    const refreshed = await loader.load({ refresh: true });
    expect(refreshed[0].models.map((m) => m.id)).toEqual(['fresh-model']);

    releaseFirst();
    await firstPromise;

    const cached = await loader.load();
    expect(cached[0].models.map((m) => m.id)).toEqual(['fresh-model']);
    loader.dispose();
  });

  it('caches rejected provider loads or modelLoadError responses only for the short error TTL', async () => {
    let mode: 'reject' | 'load-error' | 'ok' = 'reject';
    let clock = 1_000;
    const loadProviderModels = vi.fn(async () => {
      if (mode === 'reject') throw new Error('network error');
      if (mode === 'load-error') return { models: [], modelLoadError: { code: 'AUTH', detail: 'Token expired' } };
      return { models: [{ id: 'm1', model: 'M1', supportedReasoningEfforts: [] }], modelLoadError: null };
    });
    const loader = createProviderCatalogLoader({
      listProviders: async () => [{ id: 'codex', available: true, displayName: 'Codex' }],
      loadProviderModels,
      ttlMs: 60_000,
      errorTtlMs: 5_000,
      now: () => clock
    });

    const first = await loader.load();
    expect(first[0]).toMatchObject({ error: 'network error', models: [], timedOut: false });

    // Within the error TTL the failed result is reused instead of reloading every provider.
    mode = 'load-error';
    expect(await loader.load()).toEqual(first);
    expect(loadProviderModels).toHaveBeenCalledTimes(1);

    clock += 5_000;
    const second = await loader.load();
    expect(loadProviderModels).toHaveBeenCalledTimes(2);
    expect(second[0]).toMatchObject({ error: 'Token expired', models: [], timedOut: false });

    mode = 'ok';
    clock += 5_000;
    const third = await loader.load();
    expect(loadProviderModels).toHaveBeenCalledTimes(3);
    expect(third[0]).toMatchObject({ error: null, models: [{ id: 'm1', label: 'M1', reasoningLevels: [] }] });

    // Once complete, subsequent calls hit the cache for the full TTL
    clock += 30_000;
    await loader.load();
    expect(loadProviderModels).toHaveBeenCalledTimes(3);
    loader.dispose();
  });

  it('isolates per-provider TTLs so one failing provider does not expire healthy providers', async () => {
    let clock = 1_000;
    let brokenFails = true;
    const calls = new Map<string, number>();
    const loader = createProviderCatalogLoader({
      listProviders: async () => [
        { id: 'healthy', available: true, displayName: 'Healthy' },
        { id: 'broken', available: true, displayName: 'Broken' }
      ],
      loadProviderModels: async (providerId) => {
        calls.set(providerId, (calls.get(providerId) ?? 0) + 1);
        if (providerId === 'broken' && brokenFails) throw new Error('CLI missing');
        return { models: [{ id: `${providerId}-m1`, model: `${providerId} M1`, supportedReasoningEfforts: [] }] };
      },
      ttlMs: 60_000,
      errorTtlMs: 5_000,
      now: () => clock
    });

    const first = await loader.load();
    expect(first.find((p) => p.providerId === 'healthy')?.models).toHaveLength(1);
    expect(first.find((p) => p.providerId === 'broken')?.error).toBe('CLI missing');
    expect(calls.get('healthy')).toBe(1);
    expect(calls.get('broken')).toBe(1);

    // After errorTtlMs passes, ONLY the failed provider is reloaded; healthy stays cached.
    brokenFails = false;
    clock += 5_000;
    const second = await loader.load();
    expect(calls.get('healthy')).toBe(1);
    expect(calls.get('broken')).toBe(2);
    expect(second.find((p) => p.providerId === 'broken')?.models).toHaveLength(1);
    loader.dispose();
  });

  it('loads only the requested providerIds without waiting on unrelated providers', async () => {
    const loadProviderModels = vi.fn(async (providerId: string) => {
      if (providerId === 'slow') return await new Promise<never>(() => {});
      return { models: [{ id: 'fast-1', model: 'Fast 1', supportedReasoningEfforts: [] }] };
    });
    const loader = createProviderCatalogLoader({
      listProviders: async () => [
        { id: 'fast', available: true, displayName: 'Fast' },
        { id: 'slow', available: true, displayName: 'Slow' }
      ],
      loadProviderModels
    });

    const subset = await loader.load({ providerIds: ['fast'] });
    expect(subset).toHaveLength(1);
    expect(subset[0].providerId).toBe('fast');
    expect(loadProviderModels).toHaveBeenCalledTimes(1);
    expect(loadProviderModels).toHaveBeenCalledWith('fast');
    loader.dispose();
  });

  it('serves persisted entries immediately with staleWhileRevalidate and refreshes in background', async () => {
    const persisted: CachedProviderCatalog[] = [
      {
        providerId: 'codex',
        displayName: 'Codex',
        permissionModes: ['full'],
        models: [{ id: 'old-model', label: 'Old Model', reasoningLevels: [] }],
        error: null,
        timedOut: false
      }
    ];
    let saved: CachedProviderCatalog[] = persisted;
    let releaseRefresh!: () => void;
    const onUpdated = vi.fn();
    const loader = createProviderCatalogLoader({
      listProviders: async () => [{ id: 'codex', available: true, displayName: 'Codex', capabilities: { permissionModes: ['full'] } }],
      loadProviderModels: async () => {
        await new Promise<void>((resolve) => {
          releaseRefresh = resolve;
        });
        return { models: [{ id: 'new-model', model: 'New Model', supportedReasoningEfforts: [] }] };
      },
      storage: {
        get: async () => saved,
        set: async (entries) => {
          saved = entries;
        }
      },
      onUpdated
    });

    // Returns hydrated persisted entries immediately without blocking on loadProviderModels.
    const immediate = await loader.load({ staleWhileRevalidate: true });
    expect(immediate[0].models.map((m) => m.id)).toEqual(['old-model']);

    // Wait a tick for background refresh to enter loadProviderModels, then release it.
    await vi.waitFor(() => expect(releaseRefresh).toBeTypeOf('function'));
    releaseRefresh();
    await vi.waitFor(() => expect(onUpdated).toHaveBeenCalledTimes(1));

    const refreshed = await loader.load({ staleWhileRevalidate: true });
    expect(refreshed[0].models.map((m) => m.id)).toEqual(['new-model']);
    expect(saved[0].models.map((m) => m.id)).toEqual(['new-model']);
    loader.dispose();
  });

  it('times out slow providers without caching incomplete results', async () => {
    vi.useFakeTimers();
    try {
      let slow = true;
      const loadProviderModels = vi.fn(async (providerId: string) => {
        if (providerId === 'slow' && slow) return await new Promise<never>(() => {});
        return { models: [{ id: 'm1', model: 'M1', supportedReasoningEfforts: [] }] };
      });
      const loader = createProviderCatalogLoader({
        listProviders: async () => [
          { id: 'fast', available: true, displayName: 'Fast' },
          { id: 'slow', available: true, displayName: 'Slow' }
        ],
        loadProviderModels,
        providerTimeoutMs: 100,
        errorTtlMs: 0
      });

      const firstPromise = loader.load();
      await vi.advanceTimersByTimeAsync(110);
      const first = await firstPromise;

      expect(first.find((p) => p.providerId === 'fast')?.models).toHaveLength(1);
      expect(first.find((p) => p.providerId === 'slow')).toMatchObject({ timedOut: true, error: expect.stringMatching(/Timed out/) });

      // With no error TTL, incomplete results are retried on the next load
      slow = false;
      const second = await loader.load();
      expect(second.find((p) => p.providerId === 'slow')).toMatchObject({ timedOut: false, error: null, models: [{ id: 'm1', label: 'M1', reasoningLevels: [] }] });
      loader.dispose();
    } finally {
      vi.useRealTimers();
    }
  });

  it('prunes unavailable providers from cache, handles empty catalogs, and persists removal', async () => {
    let availableIds = ['codex', 'claude'];
    let saved: CachedProviderCatalog[] = [
      { providerId: 'codex', displayName: 'Codex', permissionModes: ['full'], models: [{ id: 'm1', label: 'M1', reasoningLevels: [] }], error: null, timedOut: false },
      { providerId: 'claude', displayName: 'Claude', permissionModes: ['full'], models: [{ id: 'm2', label: 'M2', reasoningLevels: [] }], error: null, timedOut: false }
    ];
    const onUpdated = vi.fn();
    const loader = createProviderCatalogLoader({
      listProviders: async () => [
        { id: 'codex', available: availableIds.includes('codex'), displayName: 'Codex' },
        { id: 'claude', available: availableIds.includes('claude'), displayName: 'Claude' }
      ],
      loadProviderModels: async (providerId) => ({ models: [{ id: `${providerId}-live`, model: providerId, supportedReasoningEfforts: [] }] }),
      storage: { get: async () => saved, set: async (entries) => { saved = entries; } },
      onUpdated
    });

    // 'claude' becomes unavailable before first live refresh; scoped stale read triggers background prune & notify.
    availableIds = ['codex'];
    const stale = await loader.load({ providerIds: ['claude'], staleWhileRevalidate: true });
    expect(stale.map((p) => p.providerId)).toEqual(['claude']);
    await vi.waitFor(() => expect(onUpdated).toHaveBeenCalledTimes(1));

    // Subsequent scoped and unscoped reads no longer return the removed provider.
    expect(await loader.load({ providerIds: ['claude'], staleWhileRevalidate: true })).toEqual([]);
    expect(saved.map((p) => p.providerId)).toEqual(['codex']);

    // When all providers become unavailable, snapshot is empty and persisted as [].
    availableIds = [];
    const empty = await loader.load({ refresh: true });
    expect(empty).toEqual([]);
    expect(saved).toEqual([]);
    loader.dispose();
  });

  it('rejects cache writes and in-flight reuse from fetches started before invalidate()', async () => {
    let releaseFirst!: () => void;
    let calls = 0;
    const loader = createProviderCatalogLoader({
      listProviders: async () => [{ id: 'codex', available: true, displayName: 'Codex' }],
      loadProviderModels: async () => {
        calls++;
        if (calls === 1) {
          await new Promise<void>((resolve) => { releaseFirst = resolve; });
          return { models: [{ id: 'pre-invalidation', model: 'Old', supportedReasoningEfforts: [] }] };
        }
        return { models: [{ id: 'post-invalidation', model: 'New', supportedReasoningEfforts: [] }] };
      }
    });

    const staleReq = loader.load();
    await vi.waitFor(() => expect(releaseFirst).toBeTypeOf('function'));
    loader.invalidate();

    // Release the pre-invalidation fetch after invalidate(); it must NOT populate the cache.
    releaseFirst();
    await staleReq;

    const after = await loader.load();
    expect(calls).toBe(2);
    expect(after[0].models.map((m) => m.id)).toEqual(['post-invalidation']);
    loader.dispose();
  });

  it('deduplicates concurrent background refreshes so persist and onUpdated fire once', async () => {
    let releaseRefresh!: () => void;
    const set = vi.fn(async () => {});
    const onUpdated = vi.fn();
    const loader = createProviderCatalogLoader({
      listProviders: async () => [{ id: 'codex', available: true, displayName: 'Codex' }],
      loadProviderModels: async () => {
        await new Promise<void>((resolve) => { releaseRefresh = resolve; });
        return { models: [{ id: 'fresh', model: 'Fresh', supportedReasoningEfforts: [] }] };
      },
      storage: {
        get: async () => [{ providerId: 'codex', displayName: 'Codex', permissionModes: [], models: [{ id: 'old', label: 'Old', reasoningLevels: [] }], error: null, timedOut: false }],
        set
      },
      onUpdated
    });

    await Promise.all([
      loader.load({ staleWhileRevalidate: true }),
      loader.load({ staleWhileRevalidate: true }),
      loader.load({ staleWhileRevalidate: true })
    ]);
    await vi.waitFor(() => expect(releaseRefresh).toBeTypeOf('function'));
    releaseRefresh();
    await vi.waitFor(() => expect(onUpdated).toHaveBeenCalledTimes(1));
    await Promise.resolve();
    expect(set).toHaveBeenCalledTimes(1);
    expect(onUpdated).toHaveBeenCalledTimes(1);
    loader.dispose();
  });

  it('fetches missing providers when an unscoped staleWhileRevalidate load follows a scoped load', async () => {
    const loadProviderModels = vi.fn(async (providerId: string) => ({
      models: [{ id: `${providerId}-m1`, model: providerId, supportedReasoningEfforts: [] }]
    }));
    const loader = createProviderCatalogLoader({
      listProviders: async () => [
        { id: 'codex', available: true, displayName: 'Codex' },
        { id: 'claude', available: true, displayName: 'Claude' }
      ],
      loadProviderModels
    });

    const scoped = await loader.load({ providerIds: ['codex'], staleWhileRevalidate: true });
    expect(scoped.map((p) => p.providerId)).toEqual(['codex']);
    expect(loadProviderModels).toHaveBeenCalledTimes(1);

    // Unscoped staleWhileRevalidate must detect missing 'claude', reuse fresh 'codex', and fetch 'claude'.
    const full = await loader.load({ staleWhileRevalidate: true });
    expect(full.map((p) => p.providerId)).toEqual(['codex', 'claude']);
    expect(loadProviderModels).toHaveBeenCalledTimes(2);
    expect(loadProviderModels).toHaveBeenLastCalledWith('claude');
    loader.dispose();
  });

  it('logs warnings instead of silently swallowing storage and background refresh errors', async () => {
    const warn = vi.fn();
    const loader = createProviderCatalogLoader({
      listProviders: async () => [{ id: 'codex', available: true, displayName: 'Codex' }],
      loadProviderModels: async () => ({ models: [{ id: 'm1', model: 'M1', supportedReasoningEfforts: [] }] }),
      storage: {
        get: async () => { throw new Error('kv read failed'); },
        set: async () => { throw new Error('kv write failed'); }
      },
      warn
    });

    await loader.load();
    await vi.waitFor(() => expect(warn).toHaveBeenCalledTimes(2));
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('kv read failed'));
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('kv write failed'));
    loader.dispose();
  });
  it('merges persisted rows so scoped refreshes and partial failures keep last-known-good providers', async () => {
    const row = (providerId: string, modelId: string): CachedProviderCatalog => ({
      providerId, displayName: providerId, permissionModes: [], models: [{ id: modelId, label: modelId, reasoningLevels: [] }], error: null, timedOut: false
    });
    let saved: CachedProviderCatalog[] = [row('codex', 'codex-old'), row('claude', 'claude-old')];
    let claudeFails = false;
    const loader = createProviderCatalogLoader({
      listProviders: async () => [
        { id: 'codex', available: true, displayName: 'codex' },
        { id: 'claude', available: true, displayName: 'claude' }
      ],
      loadProviderModels: async (providerId) => {
        if (providerId === 'claude' && claudeFails) throw new Error('claude down');
        return { models: [{ id: `${providerId}-new`, model: `${providerId}-new`, supportedReasoningEfforts: [] }] };
      },
      storage: { get: async () => saved, set: async (entries) => { saved = entries; } }
    });

    // Scoped forced refresh only rewrites the requested provider.
    await loader.load({ providerIds: ['codex'], refresh: true });
    expect(saved).toEqual([row('codex', 'codex-new'), row('claude', 'claude-old')]);

    // A full load where one provider fails keeps that provider's previous row.
    claudeFails = true;
    const entries = await loader.load({ refresh: true });
    expect(entries.find((entry) => entry.providerId === 'claude')?.error).toBe('claude down');
    expect(saved).toEqual([row('codex', 'codex-new'), row('claude', 'claude-old')]);
    loader.dispose();
  });

  it('skips storage writes when nothing changed since the last persist', async () => {
    const set = vi.fn(async () => {});
    const loader = createProviderCatalogLoader({
      listProviders: async () => [{ id: 'codex', available: true, displayName: 'Codex' }],
      loadProviderModels: async () => ({ models: [{ id: 'm1', model: 'M1', supportedReasoningEfforts: [] }] }),
      storage: { get: async () => [], set }
    });
    await loader.load();
    await loader.load();
    expect(set).toHaveBeenCalledTimes(1);
    loader.dispose();
  });

  it('returns fast providers first and slow ones as loading placeholders on a progressive cold load', async () => {
    let releaseSlow!: () => void;
    const onUpdated = vi.fn();
    const loader = createProviderCatalogLoader({
      listProviders: async () => [
        { id: 'fast', available: true, displayName: 'Fast', capabilities: { permissionModes: ['full'] } },
        { id: 'slow', available: true, displayName: 'Slow', capabilities: { permissionModes: ['full'] } }
      ],
      loadProviderModels: async (providerId) => {
        if (providerId === 'slow') await new Promise<void>((resolve) => { releaseSlow = resolve; });
        return { models: [{ id: `${providerId}-1`, model: providerId, supportedReasoningEfforts: [] }] };
      },
      onUpdated,
      firstPaintMs: 10
    });

    const first = await loader.load({ staleWhileRevalidate: true, progressive: true });
    expect(first.map((entry) => [entry.providerId, entry.models.length, entry.loading ?? false])).toEqual([
      ['fast', 1, false],
      ['slow', 0, true]
    ]);
    expect(onUpdated).not.toHaveBeenCalled();

    releaseSlow();
    await vi.waitFor(() => expect(onUpdated).toHaveBeenCalledTimes(1));
    const next = await loader.load({ staleWhileRevalidate: true, progressive: true });
    expect(next.map((entry) => [entry.providerId, entry.models.length, entry.loading ?? false])).toEqual([
      ['fast', 1, false],
      ['slow', 1, false]
    ]);
    loader.dispose();
  });

  it('publishes each late provider as it settles instead of waiting for the slowest', async () => {
    const releases = new Map<string, () => void>();
    const onUpdated = vi.fn();
    const loader = createProviderCatalogLoader({
      listProviders: async () => [
        { id: 'medium', available: true, displayName: 'Medium' },
        { id: 'slowest', available: true, displayName: 'Slowest' }
      ],
      loadProviderModels: async (providerId) => {
        await new Promise<void>((resolve) => releases.set(providerId, resolve));
        return { models: [{ id: `${providerId}-1`, model: providerId, supportedReasoningEfforts: [] }] };
      },
      onUpdated,
      firstPaintMs: 5,
      updateBatchMs: 5
    });

    await loader.load({ staleWhileRevalidate: true, progressive: true });
    releases.get('medium')!();
    await vi.waitFor(() => expect(onUpdated).toHaveBeenCalledTimes(1));
    const snapshot = onUpdated.mock.calls[0][0] as CachedProviderCatalog[];
    expect(snapshot.map((entry) => entry.providerId)).toEqual(['medium']);

    releases.get('slowest')!();
    await vi.waitFor(() => expect(onUpdated).toHaveBeenCalledTimes(2));
    loader.dispose();
  });

  it('still announces a progressive load when a scoped forced refresh starts meanwhile', async () => {
    let releaseSlow!: () => void;
    const onUpdated = vi.fn();
    const loader = createProviderCatalogLoader({
      listProviders: async () => [
        { id: 'slow', available: true, displayName: 'Slow' },
        { id: 'other', available: true, displayName: 'Other' }
      ],
      loadProviderModels: async (providerId) => {
        if (providerId === 'slow') await new Promise<void>((resolve) => { releaseSlow = resolve; });
        return { models: [{ id: `${providerId}-1`, model: providerId, supportedReasoningEfforts: [] }] };
      },
      onUpdated,
      firstPaintMs: 5,
      updateBatchMs: 5
    });

    const first = await loader.load({ staleWhileRevalidate: true, progressive: true });
    expect(first.find((entry) => entry.providerId === 'slow')?.loading).toBe(true);
    await loader.load({ refresh: true, providerIds: ['other'] });
    releaseSlow();
    await vi.waitFor(() => expect(onUpdated).toHaveBeenCalled());
    const latest = await loader.load({ staleWhileRevalidate: true, progressive: true });
    expect(latest.find((entry) => entry.providerId === 'slow')).toMatchObject({ models: [{ id: 'slow-1' }] });
    expect(latest.find((entry) => entry.providerId === 'slow')?.loading).toBeUndefined();
    loader.dispose();
  });

  it('answers the follow-up load after an update notice at once while another provider is still slow', async () => {
    const releases = new Map<string, () => void>();
    const onUpdated = vi.fn();
    const loader = createProviderCatalogLoader({
      listProviders: async () => [
        { id: 'medium', available: true, displayName: 'Medium' },
        { id: 'slowest', available: true, displayName: 'Slowest' }
      ],
      loadProviderModels: async (providerId) => {
        await new Promise<void>((resolve) => releases.set(providerId, resolve));
        return { models: [{ id: `${providerId}-1`, model: providerId, supportedReasoningEfforts: [] }] };
      },
      onUpdated,
      firstPaintMs: 400,
      updateBatchMs: 1
    });

    const first = await loader.load({ staleWhileRevalidate: true, progressive: true });
    expect(first.every((entry) => entry.loading)).toBe(true);
    releases.get('medium')!();
    await vi.waitFor(() => expect(onUpdated).toHaveBeenCalledTimes(1));

    // Before the fix this waited the whole first-paint budget for the still-slow provider.
    const startedAt = Date.now();
    const followUp = await loader.load({ staleWhileRevalidate: true, progressive: true });
    expect(Date.now() - startedAt).toBeLessThan(200);
    expect(followUp.map((entry) => [entry.providerId, entry.loading ?? false])).toEqual([['medium', false], ['slowest', true]]);
    releases.get('slowest')!();
    loader.dispose();
  });

  it('counts provider discovery and storage against the first-paint budget', async () => {
    const loader = createProviderCatalogLoader({
      listProviders: async () => {
        await new Promise((resolve) => setTimeout(resolve, 150));
        return [{ id: 'medium', available: true, displayName: 'Medium' }];
      },
      loadProviderModels: async () => {
        await new Promise((resolve) => setTimeout(resolve, 150));
        return { models: [{ id: 'm', model: 'M', supportedReasoningEfforts: [] }] };
      },
      storage: { get: async () => undefined, set: () => new Promise(() => {}) },
      firstPaintMs: 200,
      updateBatchMs: 1
    });

    const startedAt = Date.now();
    const entries = await loader.load({ staleWhileRevalidate: true, progressive: true });
    expect(Date.now() - startedAt).toBeLessThan(290);
    expect(entries[0].loading).toBe(true);

    const fast = createProviderCatalogLoader({
      listProviders: async () => [{ id: 'quick', available: true, displayName: 'Quick' }],
      loadProviderModels: async () => ({ models: [{ id: 'q', model: 'Q', supportedReasoningEfforts: [] }] }),
      storage: { get: async () => undefined, set: () => new Promise(() => {}) },
      firstPaintMs: 200
    });
    // A stalled cache write must not hold back a catalog that is already complete.
    const quick = await fast.load({ staleWhileRevalidate: true, progressive: true });
    expect(quick[0].models.map((model) => model.id)).toEqual(['q']);
    loader.dispose();
    fast.dispose();
  });

  it('drops a pending update notice when the cache is invalidated', async () => {
    let releaseSlow!: () => void;
    const onUpdated = vi.fn();
    const loader = createProviderCatalogLoader({
      listProviders: async () => [{ id: 'slow', available: true, displayName: 'Slow' }],
      loadProviderModels: async () => {
        await new Promise<void>((resolve) => { releaseSlow = resolve; });
        return { models: [{ id: 'm', model: 'M', supportedReasoningEfforts: [] }] };
      },
      onUpdated,
      firstPaintMs: 1,
      updateBatchMs: 20
    });

    await loader.load({ staleWhileRevalidate: true, progressive: true });
    releaseSlow();
    await new Promise((resolve) => setTimeout(resolve, 5));
    loader.invalidate();
    await new Promise((resolve) => setTimeout(resolve, 40));
    expect(onUpdated).not.toHaveBeenCalled();
    loader.dispose();
  });

  it('announces each provider during background revalidation instead of waiting for the slowest', async () => {
    let time = 1_000;
    const releases = new Map<string, () => void>();
    const onUpdated = vi.fn();
    const stored: CachedProviderCatalog[] = [
      { providerId: 'fast', displayName: 'Fast', permissionModes: [], models: [{ id: 'old', label: 'Old', reasoningLevels: [] }], error: null, timedOut: false },
      { providerId: 'slow', displayName: 'Slow', permissionModes: [], models: [{ id: 'old', label: 'Old', reasoningLevels: [] }], error: null, timedOut: false }
    ];
    const loader = createProviderCatalogLoader({
      listProviders: async () => [
        { id: 'fast', available: true, displayName: 'Fast' },
        { id: 'slow', available: true, displayName: 'Slow' }
      ],
      loadProviderModels: async (providerId) => {
        await new Promise<void>((resolve) => releases.set(providerId, resolve));
        return { models: [{ id: 'new', model: 'New', supportedReasoningEfforts: [] }] };
      },
      storage: { get: async () => stored, set: async () => undefined },
      onUpdated,
      updateBatchMs: 1,
      now: () => time
    });

    const cached = await loader.load({ staleWhileRevalidate: true, progressive: true });
    expect(cached.map((entry) => entry.models[0].id)).toEqual(['old', 'old']);
    await vi.waitFor(() => expect(releases.size).toBe(2));
    releases.get('fast')!();
    await vi.waitFor(() => expect(onUpdated).toHaveBeenCalledTimes(1));
    const snapshot = onUpdated.mock.calls[0][0] as CachedProviderCatalog[];
    expect(snapshot.find((entry) => entry.providerId === 'fast')?.models[0].id).toBe('new');
    expect(snapshot.find((entry) => entry.providerId === 'slow')?.models[0].id).toBe('old');
    releases.get('slow')!();
    await vi.waitFor(() => expect(onUpdated).toHaveBeenCalledTimes(2));
    time += 1;
    loader.dispose();
  });

  it('waits for every provider on a non-progressive cold load', async () => {
    const loader = createProviderCatalogLoader({
      listProviders: async () => [{ id: 'slow', available: true, displayName: 'Slow' }],
      loadProviderModels: async () => {
        await new Promise((resolve) => setTimeout(resolve, 30));
        return { models: [{ id: 'm', model: 'M', supportedReasoningEfforts: [] }] };
      },
      firstPaintMs: 1
    });
    const entries = await loader.load({ staleWhileRevalidate: true });
    expect(entries[0]).toMatchObject({ providerId: 'slow', models: [{ id: 'm' }] });
    expect(entries[0].loading).toBeUndefined();
    loader.dispose();
  });

  it('persists a failing provider without a last-known-good row so later loads do not block on it', async () => {
    let stored: CachedProviderCatalog[] | undefined;
    const loader = createProviderCatalogLoader({
      listProviders: async () => [{ id: 'broken', available: true, displayName: 'Broken' }],
      loadProviderModels: async () => { throw new Error('ENOENT'); },
      storage: { get: async () => stored, set: async (entries) => { stored = entries; } }
    });
    await loader.load();
    expect(stored).toEqual([expect.objectContaining({ providerId: 'broken', error: 'ENOENT', models: [] })]);
    loader.dispose();
  });
});
