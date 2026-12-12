import { errorMessage } from './util.ts';

export interface CatalogModel {
  id: string;
  model: string;
  supportedReasoningEfforts: Array<{ reasoningEffort: string }>;
}

export interface CatalogModelView {
  id: string;
  label: string;
  reasoningLevels: string[];
}

export interface ProviderSummary {
  id: string;
  available: boolean;
  displayName?: string;
  capabilities?: { permissionModes?: string[] };
}

export interface CachedProviderCatalog {
  providerId: string;
  displayName: string;
  permissionModes: string[];
  models: CatalogModelView[];
  error: string | null;
  timedOut: boolean;
}

export interface ProviderCatalogStorage {
  get: () => Promise<CachedProviderCatalog[] | undefined>;
  set: (entries: CachedProviderCatalog[]) => Promise<void>;
}

export interface ProviderCatalogLoadOptions {
  refresh?: boolean;
  providerIds?: readonly string[];
  /** When true, returns cached/persisted entries immediately and refreshes stale providers in the background. */
  staleWhileRevalidate?: boolean;
}

export interface ProviderCatalogLoaderDeps {
  listProviders: () => Promise<ProviderSummary[]>;
  loadProviderModels: (providerId: string) => Promise<{
    models?: CatalogModel[];
    selectedOnlyModels?: CatalogModel[];
    modelLoadError?: { code?: string | null; detail?: string | null } | null;
  }>;
  storage?: ProviderCatalogStorage;
  onUpdated?: (entries: CachedProviderCatalog[]) => void;
  warn?: (message: string) => void;
  ttlMs?: number;
  /** How long a failed or timed-out provider entry is reused before retrying. */
  errorTtlMs?: number;
  providerTimeoutMs?: number;
  now?: () => number;
}

const DEFAULT_CATALOG_TTL_MS = 5 * 60_000;
const DEFAULT_ERROR_TTL_MS = 60_000;
const DEFAULT_PROVIDER_TIMEOUT_MS = 8_000;

interface CachedEntry {
  entry: CachedProviderCatalog;
  at: number;
  ok: boolean;
  generation: number;
}

interface FullSnapshot {
  entries: CachedProviderCatalog[];
  generation: number;
  invalidationGen: number;
  expiresAt: number;
}

interface InFlightItem<T> {
  promise: Promise<T>;
  invalidationGen: number;
}

interface CatalogRuntime {
  deps: ProviderCatalogLoaderDeps;
  ttlMs: number;
  errorTtlMs: number;
  providerTimeoutMs: number;
  now: () => number;
  entryCache: Map<string, CachedEntry>;
  inFlightByProvider: Map<string, InFlightItem<CachedProviderCatalog>>;
  bgRefreshByScope: Map<string, InFlightItem<void>>;
  providerOrder: string[];
  hasProviderList: boolean;
  providersListCache: { list: ProviderSummary[]; at: number } | null;
  providersListInFlight: InFlightItem<{ list: ProviderSummary[]; pruned: boolean }> | null;
  fullSnapshot: FullSnapshot | null;
  hydrated: boolean;
  hydrating: Promise<void> | null;
  generation: number;
  invalidationGen: number;
  disposed: boolean;
  activeTimers: Set<ReturnType<typeof setTimeout>>;
}

function reasoningLevelsOf(item: CatalogModel): string[] {
  if (!Array.isArray(item.supportedReasoningEfforts)) return [];
  return item.supportedReasoningEfforts
    .map((effort) => effort.reasoningEffort)
    .filter((level): level is string => typeof level === 'string' && level.length > 0);
}

function appendModel(seen: Map<string, CatalogModelView>, item: CatalogModel | undefined): void {
  if (!item || typeof item.id !== 'string' || item.id.length === 0) return;
  const reasoningLevels = reasoningLevelsOf(item);
  const existing = seen.get(item.id);
  if (!existing) {
    seen.set(item.id, { id: item.id, label: item.model || item.id, reasoningLevels });
    return;
  }
  if (existing.label === existing.id && item.model) existing.label = item.model;
  if (existing.reasoningLevels.length === 0 && reasoningLevels.length > 0) existing.reasoningLevels = reasoningLevels;
}

/** Union of the provider catalog and selected-only entries, keyed by model id. */
export function mergeCatalogModels(catalog: { models?: CatalogModel[]; selectedOnlyModels?: CatalogModel[] }): CatalogModelView[] {
  const seen = new Map<string, CatalogModelView>();
  for (const item of catalog.models ?? []) appendModel(seen, item);
  for (const item of catalog.selectedOnlyModels ?? []) appendModel(seen, item);
  return [...seen.values()];
}

function isValidPersistedEntry(value: unknown): value is CachedProviderCatalog {
  if (!value || typeof value !== 'object') return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.providerId === 'string' &&
    record.providerId.length > 0 &&
    typeof record.displayName === 'string' &&
    Array.isArray(record.permissionModes) &&
    Array.isArray(record.models)
  );
}

function entryTtl(rt: CatalogRuntime, cached: CachedEntry): number {
  return cached.ok ? rt.ttlMs : rt.errorTtlMs;
}

function isFreshEntry(rt: CatalogRuntime, cached: CachedEntry | undefined): cached is CachedEntry {
  if (!cached || cached.at <= 0) return false;
  return rt.now() - cached.at < entryTtl(rt, cached);
}

function snapshotEntries(rt: CatalogRuntime, providerIds?: readonly string[]): CachedProviderCatalog[] {
  let order: string[];
  if (providerIds?.length) {
    const unique = [...new Set(providerIds)];
    if (rt.hasProviderList) {
      const available = new Set(rt.providerOrder);
      order = unique.filter((id) => available.has(id));
    } else {
      order = unique;
    }
  } else if (rt.hasProviderList) {
    order = rt.providerOrder;
  } else {
    order = rt.providerOrder.length ? rt.providerOrder : [...rt.entryCache.keys()];
  }
  return order.map((id) => rt.entryCache.get(id)?.entry).filter((entry): entry is CachedProviderCatalog => entry !== undefined);
}

function persistCache(rt: CatalogRuntime): void {
  if (!rt.deps.storage || rt.disposed) return;
  const allEntries = snapshotEntries(rt);
  const entries = allEntries.filter((entry) => !entry.timedOut && entry.error === null);
  if (entries.length === 0 && (allEntries.length > 0 || !rt.hasProviderList)) return;
  void rt.deps.storage.set(entries).catch((error) => {
    rt.deps.warn?.(`codewink: failed to persist model catalog cache: ${errorMessage(error)}`);
  });
}

function ensureHydrated(rt: CatalogRuntime): Promise<void> {
  if (rt.hydrated || !rt.deps.storage) return Promise.resolve();
  if (rt.hydrating) return rt.hydrating;
  const reqInvalidationGen = rt.invalidationGen;
  rt.hydrating = rt.deps.storage
    .get()
    .then((stored) => {
      if (rt.disposed || reqInvalidationGen !== rt.invalidationGen || !Array.isArray(stored)) return;
      for (const item of stored) {
        if (!isValidPersistedEntry(item) || rt.entryCache.has(item.providerId)) continue;
        rt.entryCache.set(item.providerId, {
          entry: {
            providerId: item.providerId,
            displayName: item.displayName,
            permissionModes: [...item.permissionModes],
            models: item.models,
            error: item.error ?? null,
            timedOut: Boolean(item.timedOut)
          },
          at: 0,
          ok: !item.timedOut && item.error === null,
          generation: 0
        });
        if (!rt.providerOrder.includes(item.providerId)) rt.providerOrder.push(item.providerId);
      }
    })
    .catch((error) => {
      rt.deps.warn?.(`codewink: failed to hydrate model catalog cache: ${errorMessage(error)}`);
    })
    .finally(() => {
      rt.hydrated = true;
      rt.hydrating = null;
    });
  return rt.hydrating;
}

function pruneUnavailableProviders(rt: CatalogRuntime, availableIds: Set<string>): boolean {
  let pruned = false;
  for (const id of [...rt.entryCache.keys()]) {
    if (!availableIds.has(id)) {
      rt.entryCache.delete(id);
      pruned = true;
    }
  }
  for (const id of [...rt.inFlightByProvider.keys()]) {
    if (!availableIds.has(id)) rt.inFlightByProvider.delete(id);
  }
  return pruned;
}

async function fetchProviderList(rt: CatalogRuntime, force: boolean): Promise<{ list: ProviderSummary[]; pruned: boolean }> {
  if (!force && rt.providersListCache && rt.now() - rt.providersListCache.at < rt.ttlMs) {
    return { list: rt.providersListCache.list, pruned: false };
  }
  if (!force && rt.providersListInFlight && rt.providersListInFlight.invalidationGen === rt.invalidationGen) {
    return rt.providersListInFlight.promise;
  }
  const fetchGeneration = rt.generation;
  const reqInvalidationGen = rt.invalidationGen;
  const promise = rt.deps
    .listProviders()
    .then((list) => {
      const available = list.filter((provider) => provider.available);
      let pruned = false;
      if (!rt.disposed && reqInvalidationGen === rt.invalidationGen && fetchGeneration === rt.generation) {
        const availableIds = new Set(available.map((provider) => provider.id));
        pruned = pruneUnavailableProviders(rt, availableIds);
        rt.providersListCache = { list: available, at: rt.now() };
        rt.providerOrder = available.map((provider) => provider.id);
        rt.hasProviderList = true;
        if (pruned || available.length === 0) rt.fullSnapshot = null;
      }
      return { list: available, pruned };
    })
    .finally(() => {
      if (rt.providersListInFlight?.promise === promise) rt.providersListInFlight = null;
    });
  rt.providersListInFlight = { promise, invalidationGen: reqInvalidationGen };
  return promise;
}

async function fetchProviderWithTimeout(rt: CatalogRuntime, provider: ProviderSummary): Promise<CachedProviderCatalog> {
  const displayName = provider.displayName ?? provider.id;
  const base = {
    providerId: provider.id,
    displayName,
    permissionModes: provider.capabilities?.permissionModes ?? []
  };
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const outcome = await Promise.race([
      rt.deps.loadProviderModels(provider.id).then(
        (catalog) => ({ kind: 'ok' as const, catalog }),
        (error: unknown) => ({ kind: 'error' as const, error })
      ),
      new Promise<{ kind: 'timeout' }>((resolve) => {
        timer = setTimeout(() => resolve({ kind: 'timeout' }), rt.providerTimeoutMs);
        rt.activeTimers.add(timer);
      })
    ]);
    if (outcome.kind === 'timeout') {
      return { ...base, models: [], error: `Timed out loading models for ${displayName}`, timedOut: true };
    }
    if (outcome.kind === 'error') {
      return { ...base, models: [], error: errorMessage(outcome.error) || `Failed to load models for ${displayName}`, timedOut: false };
    }
    const loadErr = outcome.catalog.modelLoadError;
    return {
      ...base,
      models: mergeCatalogModels(outcome.catalog),
      error: loadErr ? loadErr.detail || loadErr.code || `Failed to load models for ${displayName}` : null,
      timedOut: false
    };
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer);
      rt.activeTimers.delete(timer);
    }
  }
}

function loadSingleProvider(
  rt: CatalogRuntime,
  provider: ProviderSummary,
  fetchGeneration: number,
  reqInvalidationGen: number,
  force: boolean
): Promise<CachedProviderCatalog> {
  const cached = rt.entryCache.get(provider.id);
  if (!force && isFreshEntry(rt, cached)) return Promise.resolve(cached.entry);
  if (!force) {
    const existingFlight = rt.inFlightByProvider.get(provider.id);
    if (existingFlight && existingFlight.invalidationGen === rt.invalidationGen) return existingFlight.promise;
  }
  const promise = fetchProviderWithTimeout(rt, provider)
    .then((entry) => {
      const existing = rt.entryCache.get(provider.id);
      const stillAvailable = !rt.hasProviderList || rt.providerOrder.includes(provider.id);
      if (
        !rt.disposed &&
        reqInvalidationGen === rt.invalidationGen &&
        stillAvailable &&
        (!existing || fetchGeneration >= existing.generation)
      ) {
        rt.entryCache.set(provider.id, {
          entry,
          at: rt.now(),
          ok: !entry.timedOut && entry.error === null,
          generation: fetchGeneration
        });
        rt.fullSnapshot = null;
      }
      return entry;
    })
    .finally(() => {
      if (rt.inFlightByProvider.get(provider.id)?.promise === promise) rt.inFlightByProvider.delete(provider.id);
    });
  rt.inFlightByProvider.set(provider.id, { promise, invalidationGen: reqInvalidationGen });
  return promise;
}

function recordFullSnapshot(rt: CatalogRuntime, entries: CachedProviderCatalog[], fetchGeneration: number, reqInvalidationGen: number): void {
  if (rt.disposed || fetchGeneration !== rt.generation || reqInvalidationGen !== rt.invalidationGen) return;
  let expiresAt = rt.providersListCache ? rt.providersListCache.at + rt.ttlMs : rt.now() + rt.ttlMs;
  for (const entry of entries) {
    const cached = rt.entryCache.get(entry.providerId);
    if (!cached || cached.at <= 0) return;
    expiresAt = Math.min(expiresAt, cached.at + entryTtl(rt, cached));
  }
  rt.fullSnapshot = expiresAt > rt.now() ? { entries, generation: fetchGeneration, invalidationGen: reqInvalidationGen, expiresAt } : null;
}

function refreshInBackground(rt: CatalogRuntime, providerIds?: readonly string[]): void {
  const scopeKey = providerIds?.length ? [...new Set(providerIds)].sort().join('\0') : '*';
  const fullInFlight = rt.bgRefreshByScope.get('*');
  if (fullInFlight && fullInFlight.invalidationGen === rt.invalidationGen) return;
  const scopedInFlight = rt.bgRefreshByScope.get(scopeKey);
  if (scopedInFlight && scopedInFlight.invalidationGen === rt.invalidationGen) return;

  const fetchGeneration = rt.generation;
  const reqInvalidationGen = rt.invalidationGen;
  const promise = fetchProviderList(rt, false)
    .then(async ({ list: available, pruned }) => {
      const wanted = providerIds?.length ? available.filter((p) => providerIds.includes(p.id)) : available;
      const stale = wanted.filter((p) => !isFreshEntry(rt, rt.entryCache.get(p.id)));
      if (stale.length > 0) {
        await Promise.all(stale.map((provider) => loadSingleProvider(rt, provider, fetchGeneration, reqInvalidationGen, false)));
      }
      if (rt.disposed || reqInvalidationGen !== rt.invalidationGen || fetchGeneration !== rt.generation) return;
      if (stale.length > 0 || pruned) {
        persistCache(rt);
        rt.deps.onUpdated?.(snapshotEntries(rt));
      }
    })
    .catch((error) => {
      rt.deps.warn?.(`codewink: background model catalog refresh failed: ${errorMessage(error)}`);
    })
    .finally(() => {
      if (rt.bgRefreshByScope.get(scopeKey)?.promise === promise) rt.bgRefreshByScope.delete(scopeKey);
    });
  rt.bgRefreshByScope.set(scopeKey, { promise, invalidationGen: reqInvalidationGen });
}

function tryServeStale(rt: CatalogRuntime, providerIds?: readonly string[]): CachedProviderCatalog[] | null {
  const cachedEntries = snapshotEntries(rt, providerIds);
  const hasAllRequested = providerIds
    ? rt.hasProviderList
      ? providerIds.every((id) => !rt.providerOrder.includes(id) || rt.entryCache.has(id))
      : providerIds.every((id) => rt.entryCache.has(id))
    : rt.hasProviderList
      ? rt.providerOrder.every((id) => rt.entryCache.has(id))
      : cachedEntries.length > 0;
  if (!hasAllRequested) return null;

  const listStale = !rt.hasProviderList || !rt.providersListCache || rt.now() - rt.providersListCache.at >= rt.ttlMs;
  const needsRevalidate = listStale || cachedEntries.some((entry) => !isFreshEntry(rt, rt.entryCache.get(entry.providerId)));
  if (needsRevalidate) refreshInBackground(rt, providerIds);
  return cachedEntries;
}

function resetRuntimeState(rt: CatalogRuntime, dispose: boolean): void {
  if (dispose) rt.disposed = true;
  rt.generation++;
  rt.invalidationGen++;
  rt.fullSnapshot = null;
  rt.entryCache.clear();
  rt.inFlightByProvider.clear();
  rt.bgRefreshByScope.clear();
  rt.providerOrder = [];
  rt.hasProviderList = false;
  rt.providersListCache = null;
  rt.providersListInFlight = null;
  rt.hydrated = true;
  rt.hydrating = null;
  if (dispose) {
    for (const timer of rt.activeTimers) clearTimeout(timer);
    rt.activeTimers.clear();
  }
}

function createCatalogRuntime(deps: ProviderCatalogLoaderDeps): CatalogRuntime {
  return {
    deps,
    ttlMs: deps.ttlMs ?? DEFAULT_CATALOG_TTL_MS,
    errorTtlMs: deps.errorTtlMs ?? DEFAULT_ERROR_TTL_MS,
    providerTimeoutMs: deps.providerTimeoutMs ?? DEFAULT_PROVIDER_TIMEOUT_MS,
    now: deps.now ?? Date.now,
    entryCache: new Map(),
    inFlightByProvider: new Map(),
    bgRefreshByScope: new Map(),
    providerOrder: [],
    hasProviderList: false,
    providersListCache: null,
    providersListInFlight: null,
    fullSnapshot: null,
    hydrated: !deps.storage,
    hydrating: null,
    generation: 0,
    invalidationGen: 0,
    disposed: false,
    activeTimers: new Set()
  };
}

async function loadCatalog(rt: CatalogRuntime, options: ProviderCatalogLoadOptions = {}): Promise<CachedProviderCatalog[]> {
  const force = options.refresh === true;
  const providerIds = options.providerIds?.length ? [...new Set(options.providerIds)] : undefined;
  if (!force) await ensureHydrated(rt);

  if (
    !force &&
    !providerIds &&
    rt.fullSnapshot &&
    rt.fullSnapshot.generation === rt.generation &&
    rt.fullSnapshot.invalidationGen === rt.invalidationGen &&
    rt.now() < rt.fullSnapshot.expiresAt
  ) {
    return rt.fullSnapshot.entries;
  }

  if (!force && options.staleWhileRevalidate) {
    const stale = tryServeStale(rt, providerIds);
    if (stale !== null) return stale;
  }

  const fetchGeneration = force ? ++rt.generation : rt.generation;
  const reqInvalidationGen = rt.invalidationGen;
  if (force) rt.fullSnapshot = null;
  const { list: available } = await fetchProviderList(rt, force);
  const wanted = providerIds ? available.filter((provider) => providerIds.includes(provider.id)) : available;
  const entries = await Promise.all(
    wanted.map((provider) => loadSingleProvider(rt, provider, fetchGeneration, reqInvalidationGen, force))
  );
  if (!rt.disposed && reqInvalidationGen === rt.invalidationGen && fetchGeneration === rt.generation) {
    if (!providerIds) recordFullSnapshot(rt, entries, fetchGeneration, reqInvalidationGen);
    persistCache(rt);
  }
  return entries;
}

export function createProviderCatalogLoader(deps: ProviderCatalogLoaderDeps) {
  const rt = createCatalogRuntime(deps);
  const load = (options?: ProviderCatalogLoadOptions) => loadCatalog(rt, options);
  return {
    load,
    warm: () =>
      load().catch((error) => {
        rt.deps.warn?.(`codewink: model catalog warmup failed: ${errorMessage(error)}`);
        return [] as CachedProviderCatalog[];
      }),
    invalidate: () => resetRuntimeState(rt, false),
    dispose: () => resetRuntimeState(rt, true)
  };
}
