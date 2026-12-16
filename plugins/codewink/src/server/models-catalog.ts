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
  /** Still fetching; returned only by progressive loads and never cached or persisted. */
  loading?: boolean;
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
  /**
   * With `staleWhileRevalidate` and nothing cached, waits for providers only up to `firstPaintMs`;
   * slower ones come back as `loading` placeholders and `onUpdated` fires once they finish.
   */
  progressive?: boolean;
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
  /** How long a stale-while-revalidate load waits for uncached providers before returning placeholders. */
  firstPaintMs?: number;
  /** Completions of late providers within this window are published as one update. */
  updateBatchMs?: number;
  now?: () => number;
}

const DEFAULT_CATALOG_TTL_MS = 5 * 60_000;
const DEFAULT_ERROR_TTL_MS = 30_000;
const DEFAULT_PROVIDER_TIMEOUT_MS = 15_000;
const DEFAULT_FIRST_PAINT_MS = 2_500;
const DEFAULT_UPDATE_BATCH_MS = 200;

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

interface CachedEntry {
  entry: CachedProviderCatalog;
  /** 0 for entries hydrated from storage (always stale until refetched). */
  at: number;
  ok: boolean;
  generation: number;
}

/**
 * Identifies the cache epoch a request started in.
 * - `generation` advances on every forced refresh, so older non-forced loads stop committing snapshots.
 * - `invalidationGen` advances on invalidate()/dispose(); work from an older epoch must not write anything.
 */
interface RequestToken {
  generation: number;
  invalidationGen: number;
}

interface InFlightItem<T> {
  promise: Promise<T>;
  invalidationGen: number;
}

function isOkEntry(entry: CachedProviderCatalog): boolean {
  return !entry.timedOut && entry.error === null;
}

function normalizePersistedEntry(item: CachedProviderCatalog): CachedProviderCatalog {
  return {
    providerId: item.providerId,
    displayName: item.displayName,
    permissionModes: [...item.permissionModes],
    models: item.models,
    error: item.error ?? null,
    timedOut: Boolean(item.timedOut)
  };
}

class ProviderCatalogRuntime {
  private readonly ttlMs: number;
  private readonly errorTtlMs: number;
  private readonly providerTimeoutMs: number;
  private readonly firstPaintMs: number;
  private readonly updateBatchMs: number;
  private readonly now: () => number;
  private updateTimer: ReturnType<typeof setTimeout> | undefined;

  private readonly entryCache = new Map<string, CachedEntry>();
  private readonly inFlightByProvider = new Map<string, InFlightItem<CachedProviderCatalog>>();
  private readonly bgRefreshByScope = new Map<string, InFlightItem<void>>();
  private readonly activeTimers = new Set<ReturnType<typeof setTimeout>>();
  private providerOrder: string[] = [];
  private hasProviderList = false;
  private providersListCache: { list: ProviderSummary[]; at: number } | null = null;
  private providersListInFlight: InFlightItem<{ list: ProviderSummary[]; pruned: boolean }> | null = null;
  private hydrated: boolean;
  private hydrating: Promise<void> | null = null;
  /** In-memory mirror of the stored rows, read once; persistence merges into it rather than replacing it. */
  private persistedRows: Promise<Map<string, CachedProviderCatalog>> | null = null;
  private persistChain: Promise<void> = Promise.resolve();
  /** Set when the cache or live provider list changed since the last persist. */
  private dirty = false;
  private generation = 0;
  private invalidationGen = 0;
  private disposed = false;

  constructor(private readonly deps: ProviderCatalogLoaderDeps) {
    this.ttlMs = deps.ttlMs ?? DEFAULT_CATALOG_TTL_MS;
    this.errorTtlMs = deps.errorTtlMs ?? DEFAULT_ERROR_TTL_MS;
    this.providerTimeoutMs = deps.providerTimeoutMs ?? DEFAULT_PROVIDER_TIMEOUT_MS;
    this.firstPaintMs = deps.firstPaintMs ?? DEFAULT_FIRST_PAINT_MS;
    this.updateBatchMs = deps.updateBatchMs ?? DEFAULT_UPDATE_BATCH_MS;
    this.now = deps.now ?? Date.now;
    this.hydrated = !deps.storage;
  }

  // ---- epoch guards -------------------------------------------------------

  private token(): RequestToken {
    return { generation: this.generation, invalidationGen: this.invalidationGen };
  }

  /** The request's epoch has not been invalidated (it may still be older than a forced refresh). */
  private isLive(token: RequestToken): boolean {
    return !this.disposed && token.invalidationGen === this.invalidationGen;
  }

  /** The request is live and no forced refresh has started since. */
  private isCurrent(token: RequestToken): boolean {
    return this.isLive(token) && token.generation === this.generation;
  }

  // ---- cache helpers ------------------------------------------------------

  private isFresh(cached: CachedEntry | undefined): cached is CachedEntry {
    if (!cached || cached.at <= 0) return false;
    return this.now() - cached.at < (cached.ok ? this.ttlMs : this.errorTtlMs);
  }

  private isProviderListFresh(): boolean {
    return this.providersListCache !== null && this.now() - this.providersListCache.at < this.ttlMs;
  }

  private snapshotEntries(providerIds?: readonly string[]): CachedProviderCatalog[] {
    let order: string[];
    if (providerIds?.length) {
      const unique = [...new Set(providerIds)];
      const available = new Set(this.providerOrder);
      order = this.hasProviderList ? unique.filter((id) => available.has(id)) : unique;
    } else if (this.hasProviderList || this.providerOrder.length) {
      order = this.providerOrder;
    } else {
      order = [...this.entryCache.keys()];
    }
    return order.map((id) => this.entryCache.get(id)?.entry).filter((entry): entry is CachedProviderCatalog => entry !== undefined);
  }

  // ---- persistence --------------------------------------------------------

  private readPersisted(): Promise<Map<string, CachedProviderCatalog>> {
    const storage = this.deps.storage;
    if (!storage) return Promise.resolve(new Map());
    this.persistedRows ??= storage
      .get()
      .then((stored) => {
        const rows = new Map<string, CachedProviderCatalog>();
        if (!Array.isArray(stored)) return rows;
        for (const item of stored) {
          if (isValidPersistedEntry(item)) rows.set(item.providerId, normalizePersistedEntry(item));
        }
        return rows;
      })
      .catch((error) => {
        this.deps.warn?.(`codewink: failed to hydrate model catalog cache: ${errorMessage(error)}`);
        return new Map<string, CachedProviderCatalog>();
      });
    return this.persistedRows;
  }

  private ensureHydrated(): Promise<void> {
    if (this.hydrated) return Promise.resolve();
    if (this.hydrating) return this.hydrating;
    const token = this.token();
    this.hydrating = this.readPersisted()
      .then((rows) => {
        if (!this.isLive(token)) return;
        for (const item of rows.values()) {
          if (this.entryCache.has(item.providerId)) continue;
          this.entryCache.set(item.providerId, { entry: { ...item }, at: 0, ok: isOkEntry(item), generation: 0 });
          if (!this.providerOrder.includes(item.providerId)) this.providerOrder.push(item.providerId);
        }
      })
      .finally(() => {
        this.hydrated = true;
        this.hydrating = null;
      });
    return this.hydrating;
  }

  /**
   * Merges fetched entries into the stored catalog. Successful entries always replace the stored row;
   * failed or timed-out entries are stored only when the provider has no row yet, so a last-known-good
   * row is never overwritten by a failure. A row is removed only when the live provider list no
   * longer contains it.
   */
  private persist(): Promise<void> {
    const storage = this.deps.storage;
    if (!storage || this.disposed || !this.dirty) return Promise.resolve();
    this.dirty = false;
    const fetched = [...this.entryCache.values()].filter((cached) => cached.at > 0 && cached.ok).map((cached) => cached.entry);
    // Failed providers are stored only when there is no last-known-good row, so a provider that keeps
    // failing still has a row and the stale-while-revalidate path never blocks on it.
    const failed = [...this.entryCache.values()].filter((cached) => cached.at > 0 && !cached.ok).map((cached) => cached.entry);
    const liveIds = this.hasProviderList ? new Set(this.providerOrder) : null;
    const order = [...this.providerOrder];
    this.persistChain = this.persistChain
      .then(async () => {
        const rows = await this.readPersisted();
        if (this.disposed) return;
        for (const entry of fetched) rows.set(entry.providerId, entry);
        for (const entry of failed) if (!rows.has(entry.providerId)) rows.set(entry.providerId, entry);
        if (liveIds) for (const id of [...rows.keys()]) if (!liveIds.has(id)) rows.delete(id);
        const ordered = [
          ...order.flatMap((id) => rows.get(id) ?? []),
          ...[...rows.values()].filter((entry) => !order.includes(entry.providerId))
        ];
        await storage.set(ordered);
      })
      .catch((error) => {
        this.dirty = true;
        this.deps.warn?.(`codewink: failed to persist model catalog cache: ${errorMessage(error)}`);
      });
    return this.persistChain;
  }

  // ---- fetching -----------------------------------------------------------

  private pruneUnavailableProviders(availableIds: Set<string>): boolean {
    let pruned = false;
    for (const id of [...this.entryCache.keys()]) {
      if (availableIds.has(id)) continue;
      this.entryCache.delete(id);
      pruned = true;
    }
    for (const id of [...this.inFlightByProvider.keys()]) {
      if (!availableIds.has(id)) this.inFlightByProvider.delete(id);
    }
    return pruned;
  }

  private fetchProviderList(force: boolean): Promise<{ list: ProviderSummary[]; pruned: boolean }> {
    if (!force && this.providersListCache && this.isProviderListFresh()) {
      return Promise.resolve({ list: this.providersListCache.list, pruned: false });
    }
    if (!force && this.providersListInFlight?.invalidationGen === this.invalidationGen) {
      return this.providersListInFlight.promise;
    }
    const token = this.token();
    const promise = this.deps
      .listProviders()
      .then((list) => {
        const available = list.filter((provider) => provider.available);
        let pruned = false;
        if (this.isCurrent(token)) {
          pruned = this.pruneUnavailableProviders(new Set(available.map((provider) => provider.id)));
          this.providersListCache = { list: available, at: this.now() };
          this.providerOrder = available.map((provider) => provider.id);
          this.hasProviderList = true;
          this.dirty = true;
        }
        return { list: available, pruned };
      })
      .finally(() => {
        if (this.providersListInFlight?.promise === promise) this.providersListInFlight = null;
      });
    this.providersListInFlight = { promise, invalidationGen: token.invalidationGen };
    return promise;
  }

  private async fetchProviderWithTimeout(provider: ProviderSummary): Promise<CachedProviderCatalog> {
    const displayName = provider.displayName ?? provider.id;
    const base = { providerId: provider.id, displayName, permissionModes: provider.capabilities?.permissionModes ?? [] };
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const outcome = await Promise.race([
        this.deps.loadProviderModels(provider.id).then(
          (catalog) => ({ kind: 'ok' as const, catalog }),
          (error: unknown) => ({ kind: 'error' as const, error })
        ),
        new Promise<{ kind: 'timeout' }>((resolve) => {
          timer = setTimeout(() => resolve({ kind: 'timeout' }), this.providerTimeoutMs);
          this.activeTimers.add(timer);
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
        this.activeTimers.delete(timer);
      }
    }
  }

  private loadSingleProvider(provider: ProviderSummary, token: RequestToken, force: boolean): Promise<CachedProviderCatalog> {
    const cached = this.entryCache.get(provider.id);
    if (!force && this.isFresh(cached)) return Promise.resolve(cached.entry);
    const existingFlight = this.inFlightByProvider.get(provider.id);
    if (!force && existingFlight?.invalidationGen === this.invalidationGen) return existingFlight.promise;
    const promise = this.fetchProviderWithTimeout(provider)
      .then((entry) => {
        const existing = this.entryCache.get(provider.id);
        const stillAvailable = !this.hasProviderList || this.providerOrder.includes(provider.id);
        // A live request may commit unless a newer (forced) fetch already wrote this provider.
        if (this.isLive(token) && stillAvailable && (!existing || token.generation >= existing.generation)) {
          this.entryCache.set(provider.id, { entry, at: this.now(), ok: isOkEntry(entry), generation: token.generation });
          this.dirty = true;
        }
        return entry;
      })
      .finally(() => {
        if (this.inFlightByProvider.get(provider.id)?.promise === promise) this.inFlightByProvider.delete(provider.id);
      });
    this.inFlightByProvider.set(provider.id, { promise, invalidationGen: token.invalidationGen });
    return promise;
  }

  private refreshInBackground(providerIds?: readonly string[]): void {
    const scopeKey = providerIds?.length ? [...new Set(providerIds)].sort().join('\0') : '*';
    for (const key of new Set(['*', scopeKey])) {
      if (this.bgRefreshByScope.get(key)?.invalidationGen === this.invalidationGen) return;
    }
    const token = this.token();
    const promise = this.fetchProviderList(false)
      .then(async ({ list: available, pruned }) => {
        const wanted = providerIds?.length ? available.filter((p) => providerIds.includes(p.id)) : available;
        const stale = wanted.filter((p) => !this.isFresh(this.entryCache.get(p.id)));
        if (pruned && this.isLive(token)) this.scheduleUpdateNotice();
        await Promise.all(stale.map((provider) => this.loadAndAnnounce(provider, token)));
      })
      .catch((error) => {
        this.deps.warn?.(`codewink: background model catalog refresh failed: ${errorMessage(error)}`);
      })
      .finally(() => {
        if (this.bgRefreshByScope.get(scopeKey)?.promise === promise) this.bgRefreshByScope.delete(scopeKey);
      });
    this.bgRefreshByScope.set(scopeKey, { promise, invalidationGen: token.invalidationGen });
  }

  /** Returns cached entries (possibly stale) and schedules revalidation, or null when something requested is missing. */
  private tryServeStale(providerIds?: readonly string[]): CachedProviderCatalog[] | null {
    const requested = providerIds ?? (this.hasProviderList ? this.providerOrder : null);
    const hasAllRequested = requested
      ? requested.every((id) => this.entryCache.has(id) || (this.hasProviderList && !this.providerOrder.includes(id)))
      : this.entryCache.size > 0;
    if (!hasAllRequested) return null;
    const cachedEntries = this.snapshotEntries(providerIds);
    const needsRevalidate =
      !this.hasProviderList || !this.isProviderListFresh() || cachedEntries.some((entry) => !this.isFresh(this.entryCache.get(entry.providerId)));
    if (needsRevalidate) this.refreshInBackground(providerIds);
    return cachedEntries;
  }

  /**
   * Persists and publishes one update for completions that land within `updateBatchMs` of each other.
   * The notice belongs to the current cache epoch: invalidate() or dispose() cancels it.
   */
  private scheduleUpdateNotice(): void {
    if (this.updateTimer !== undefined || this.disposed) return;
    const token = this.token();
    const timer = setTimeout(() => {
      this.activeTimers.delete(timer);
      if (this.updateTimer === timer) this.updateTimer = undefined;
      if (!this.isLive(token)) return;
      void this.persist().then(() => {
        if (this.isLive(token)) this.deps.onUpdated?.(this.snapshotEntries());
      });
    }, this.updateBatchMs);
    this.updateTimer = timer;
    this.activeTimers.add(timer);
  }

  private clearUpdateNotice(): void {
    if (this.updateTimer === undefined) return;
    clearTimeout(this.updateTimer);
    this.activeTimers.delete(this.updateTimer);
    this.updateTimer = undefined;
  }

  /**
   * Fetches one provider and announces it once it settles. A forced refresh started meanwhile must
   * not silence this: entry writes are generation-guarded in loadSingleProvider, so only
   * invalidation (isLive) cancels the notice.
   */
  private loadAndAnnounce(provider: ProviderSummary, token: RequestToken): Promise<void> {
    return this.loadSingleProvider(provider, token, false)
      .then(() => {
        if (this.isLive(token)) this.scheduleUpdateNotice();
      })
      .catch((error) => this.deps.warn?.(`codewink: model catalog load failed for ${provider.id}: ${errorMessage(error)}`));
  }

  private placeholderFor(provider: ProviderSummary): CachedProviderCatalog {
    return {
      providerId: provider.id,
      displayName: provider.displayName ?? provider.id,
      permissionModes: provider.capabilities?.permissionModes ?? [],
      models: [],
      error: null,
      timedOut: false,
      loading: true
    };
  }

  /** Waits up to `ms`; resolves false on timeout. The timer is tracked so dispose() clears it. */
  private settlesWithin(promise: Promise<unknown>, ms: number): Promise<boolean> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const budget = new Promise<false>((resolve) => {
      timer = setTimeout(() => resolve(false), ms);
      this.activeTimers.add(timer);
    });
    return Promise.race([promise.then(() => true as const), budget]).finally(() => {
      if (timer === undefined) return;
      clearTimeout(timer);
      this.activeTimers.delete(timer);
    });
  }

  /**
   * Loads uncached providers without letting one slow provider block the rest. On a cold load,
   * whatever is ready within the first-paint budget is returned and the rest as `loading`
   * placeholders. When some providers are already cached (for example the follow-up load after an
   * update notice), the snapshot is returned at once with no waiting.
   */
  private async loadProgressive(providerIds?: readonly string[]): Promise<CachedProviderCatalog[]> {
    const token = this.token();
    // The first-paint budget covers the whole request, provider discovery included.
    const deadline = Date.now() + this.firstPaintMs;
    const { list: available } = await this.fetchProviderList(false);
    const wanted = providerIds ? available.filter((provider) => providerIds.includes(provider.id)) : available;
    // In-flight fetches (such as the startup warm-up) still count as cold: waiting briefly for them
    // lets fast providers appear on the first paint instead of as placeholders.
    const coldStart = wanted.every((provider) => !this.entryCache.has(provider.id));
    if (coldStart) {
      const all = Promise.all(wanted.map((provider) => this.loadSingleProvider(provider, token, false)));
      if (await this.settlesWithin(all, Math.max(0, deadline - Date.now()))) {
        const entries = await all;
        if (this.isCurrent(token)) void this.persist(); // Errors are logged by persist().
        return entries;
      }
    }
    // Each late provider is announced as it settles, so a fast one is not held back by the slowest.
    for (const provider of wanted) {
      if (!this.isFresh(this.entryCache.get(provider.id))) void this.loadAndAnnounce(provider, token);
    }
    return wanted.map((provider) => this.entryCache.get(provider.id)?.entry ?? this.placeholderFor(provider));
  }

  // ---- public API ---------------------------------------------------------

  async load(options: ProviderCatalogLoadOptions = {}): Promise<CachedProviderCatalog[]> {
    const force = options.refresh === true;
    const providerIds = options.providerIds?.length ? [...new Set(options.providerIds)] : undefined;
    if (!force) await this.ensureHydrated();

    if (!force && options.staleWhileRevalidate) {
      const stale = this.tryServeStale(providerIds);
      if (stale !== null) return stale;
      if (options.progressive) return this.loadProgressive(providerIds);
    }

    if (force) this.generation++;
    const token = this.token();
    const { list: available } = await this.fetchProviderList(force);
    const wanted = providerIds ? available.filter((provider) => providerIds.includes(provider.id)) : available;
    const entries = await Promise.all(wanted.map((provider) => this.loadSingleProvider(provider, token, force)));
    if (this.isCurrent(token)) await this.persist();
    return entries;
  }

  reset(dispose: boolean): void {
    if (dispose) this.disposed = true;
    this.generation++;
    this.invalidationGen++;
    this.entryCache.clear();
    this.inFlightByProvider.clear();
    this.bgRefreshByScope.clear();
    this.providerOrder = [];
    this.hasProviderList = false;
    this.providersListCache = null;
    this.providersListInFlight = null;
    this.hydrated = true;
    this.hydrating = null;
    this.clearUpdateNotice();
    if (!dispose) return;
    for (const timer of this.activeTimers) clearTimeout(timer);
    this.activeTimers.clear();
  }
}

export function createProviderCatalogLoader(deps: ProviderCatalogLoaderDeps) {
  const runtime = new ProviderCatalogRuntime(deps);
  const load = (options?: ProviderCatalogLoadOptions) => runtime.load(options);
  return {
    load,
    warm: () =>
      load().catch((error) => {
        deps.warn?.(`codewink: model catalog warmup failed: ${errorMessage(error)}`);
        return [] as CachedProviderCatalog[];
      }),
    invalidate: () => runtime.reset(false),
    dispose: () => runtime.reset(true)
  };
}
