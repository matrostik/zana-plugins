import { mergeCatalogObjects } from '../shared/d360-utils.ts';
import {
  DMO_PAGE_SIZE,
  MAX_UNMAPPED_DMO_PAGES,
  type CatalogLoadProgress,
  type CatalogSectionKind,
  type CatalogSectionResult,
  type D360ObjectSummary,
  type SchemaCatalog
} from '../shared/types.ts';

export type RpcCallFn = <T = unknown>(method: string, args?: Record<string, unknown>) => Promise<T>;

export interface IncrementalCatalogParams {
  orgKey: string;
  dataspace: string;
  dataspacePrefix?: string;
  refresh: boolean;
  includeUnmappedDmos: boolean;
  rpcCall: RpcCallFn;
  isCurrent: () => boolean;
  onUpdate: (catalog: SchemaCatalog, progress: CatalogLoadProgress) => void;
  /** Optional override for how long to wait for /ssot/data-lake-objects after /ssot/metadata succeeds. */
  dloGraceMs?: number;
}

interface SectionFailure {
  section: CatalogSectionKind;
  label: string;
  error: unknown;
}

interface CatalogLoadOutcome {
  snapshot: SchemaCatalog;
  failures: SectionFailure[];
  unsupported: boolean;
  metadataSucceeded?: boolean;
  watchLateSections?: () => void;
}

const SECTION_LABELS: Record<CatalogSectionKind, string> = {
  'dmo-page': 'DMOs',
  dlo: 'DLOs',
  ci: 'CIs',
  metadata: 'metadata'
};

const DLO_AFTER_METADATA_GRACE_MS = 2000;

function logSectionFailure(orgKey: string, dataspace: string, section: CatalogSectionKind, err: unknown): void {
  console.warn(
    `[d360-toolkit] Catalog section "${section}" failed for org="${orgKey}" dataspace="${dataspace}":`,
    err
  );
}

function makeCatalogSnapshot(params: {
  orgKey: string;
  dataspace: string;
  dataspacePrefix?: string;
  includesUnmappedDmos: boolean;
  objects: D360ObjectSummary[];
  cachedAt?: number;
}): SchemaCatalog {
  return {
    orgKey: params.orgKey,
    dataspace: params.dataspace,
    ...(params.dataspacePrefix ? { dataspacePrefix: params.dataspacePrefix } : {}),
    cachedAt: params.cachedAt ?? Date.now(),
    includesUnmappedDmos: params.includesUnmappedDmos,
    objects: params.objects
  };
}

async function runLegacyCatalogGet(params: IncrementalCatalogParams): Promise<void> {
  const res = await params.rpcCall<SchemaCatalog>('catalog.get', {
    orgKey: params.orgKey,
    dataspace: params.dataspace,
    refresh: params.refresh,
    includeUnmappedDmos: params.includeUnmappedDmos
  });
  if (!params.isCurrent()) return;
  params.onUpdate(res, { loading: false, pendingLabels: [], loadedCount: res.objects.length });
}

async function streamRemainingDmoPages(options: {
  params: IncrementalCatalogParams;
  startPage: number;
  mergeAndEmit: (incoming: readonly D360ObjectSummary[], prefix?: string, pageLabel?: string) => void;
}): Promise<boolean> {
  const { params, startPage, mergeAndEmit } = options;
  for (let page = startPage; page < MAX_UNMAPPED_DMO_PAGES; page++) {
    if (!params.isCurrent()) return true;
    const offset = page * DMO_PAGE_SIZE;
    const res = await params.rpcCall<CatalogSectionResult | null | undefined>('catalog.loadSection', {
      orgKey: params.orgKey,
      dataspace: params.dataspace,
      section: 'dmo-page',
      offset,
      limit: DMO_PAGE_SIZE
    });
    if (!params.isCurrent()) return true;
    if (!res || !Array.isArray(res.objects)) return false;
    const nextLabel = res.hasMore ? `unmapped DMOs (page ${page + 2})` : undefined;
    mergeAndEmit(res.objects, res.dataspacePrefix, nextLabel);
    if (!res.hasMore) break;
  }
  return true;
}

async function persistMergedCache(
  rpcCall: RpcCallFn,
  catalog: SchemaCatalog
): Promise<SchemaCatalog> {
  try {
    const saved = await rpcCall<SchemaCatalog | null | undefined>('catalog.saveCache', {
      orgKey: catalog.orgKey,
      dataspace: catalog.dataspace,
      dataspacePrefix: catalog.dataspacePrefix,
      includesUnmappedDmos: catalog.includesUnmappedDmos,
      objects: catalog.objects
    });
    return saved && Array.isArray(saved.objects) ? saved : catalog;
  } catch {
    return catalog;
  }
}

function reconcileUnattributedDlos(
  accumulated: D360ObjectSummary[],
  dloResult: CatalogSectionResult | null,
  metadataResult: CatalogSectionResult | null
): D360ObjectSummary[] {
  const candidates = dloResult?.unattributedObjects;
  if (!candidates?.length || !metadataResult?.objects.length) {
    return accumulated;
  }
  const metadataNames = new Set(metadataResult.objects.map((o) => o.name.toLowerCase()));
  const matched = candidates.filter((dlo) => metadataNames.has(dlo.name.toLowerCase()));
  return matched.length > 0 ? mergeCatalogObjects(accumulated, matched) : accumulated;
}

async function finalizeCatalogLoad(
  params: IncrementalCatalogParams,
  outcome: CatalogLoadOutcome
): Promise<void> {
  if (!params.isCurrent()) return;

  if (outcome.unsupported) {
    await runLegacyCatalogGet(params);
    return;
  }

  const { snapshot, failures } = outcome;
  if (failures.length > 0) {
    if (snapshot.objects.length === 0 && !outcome.metadataSucceeded) {
      const metadataFailure = failures.find((f) => f.section === 'metadata');
      throw (metadataFailure ?? failures[0]).error;
    }
    const failedLabels = Array.from(new Set(failures.map((f) => f.label)));
    // Keep partial snapshots out of the complete-catalog SQLite cache so the next load retries missing sections.
    params.onUpdate(snapshot, {
      loading: false,
      pendingLabels: [],
      loadedCount: snapshot.objects.length,
      failedLabels,
      partial: true
    });
    outcome.watchLateSections?.();
    return;
  }

  const saved = await persistMergedCache(params.rpcCall, snapshot);
  if (params.isCurrent()) {
    params.onUpdate(saved, {
      loading: false,
      pendingLabels: [],
      loadedCount: saved.objects.length,
      failedLabels: [],
      partial: false
    });
  }
}

async function expandCachedCatalogWithUnmappedDmos(
  params: IncrementalCatalogParams,
  cached: SchemaCatalog
): Promise<CatalogLoadOutcome> {
  const { orgKey, dataspace, onUpdate } = params;
  let accumulated = [...cached.objects];
  let prefix = cached.dataspacePrefix ?? params.dataspacePrefix;
  const failures: SectionFailure[] = [];

  onUpdate(cached, { loading: true, pendingLabels: ['unmapped DMOs'], loadedCount: accumulated.length });

  let supported = true;
  try {
    supported = await streamRemainingDmoPages({
      params,
      startPage: 0,
      mergeAndEmit: (incoming, incomingPrefix, nextLabel) => {
        if (incomingPrefix) prefix = incomingPrefix;
        accumulated = mergeCatalogObjects(accumulated, incoming);
        const snap = makeCatalogSnapshot({
          orgKey,
          dataspace,
          dataspacePrefix: prefix,
          includesUnmappedDmos: true,
          objects: accumulated
        });
        onUpdate(snap, {
          loading: Boolean(nextLabel),
          pendingLabels: nextLabel ? [nextLabel] : [],
          loadedCount: accumulated.length
        });
      }
    });
  } catch (err) {
    logSectionFailure(orgKey, dataspace, 'dmo-page', err);
    failures.push({ section: 'dmo-page', label: 'unmapped DMOs', error: err });
  }

  return {
    snapshot: makeCatalogSnapshot({
      orgKey,
      dataspace,
      dataspacePrefix: prefix,
      includesUnmappedDmos: failures.length === 0,
      objects: accumulated
    }),
    failures,
    unsupported: !supported
  };
}

interface ColdCatalogState {
  accumulated: D360ObjectSummary[];
  prefix: string | undefined;
  sawUnsupportedSectionRpc: boolean;
  settled: boolean;
  dloSettled: boolean;
  ciSettled: boolean;
  dloResult: CatalogSectionResult | null;
  failures: SectionFailure[];
  pending: Set<string>;
}

function createColdCatalogState(params: IncrementalCatalogParams): ColdCatalogState {
  return {
    accumulated: [],
    prefix: params.dataspacePrefix,
    sawUnsupportedSectionRpc: false,
    settled: false,
    dloSettled: false,
    ciSettled: false,
    dloResult: null,
    failures: [],
    pending: new Set<string>(
      params.includeUnmappedDmos ? ['DMOs', 'DLOs', 'CIs', 'metadata'] : ['DLOs', 'CIs', 'metadata']
    )
  };
}

function emitColdProgress(
  params: IncrementalCatalogParams,
  state: ColdCatalogState,
  stillLoading: boolean
): void {
  const failedLabels = Array.from(new Set(state.failures.map((f) => f.label)));
  const snap = makeCatalogSnapshot({
    orgKey: params.orgKey,
    dataspace: params.dataspace,
    dataspacePrefix: state.prefix,
    includesUnmappedDmos: params.includeUnmappedDmos,
    objects: state.accumulated
  });
  params.onUpdate(snap, {
    loading: stillLoading,
    pendingLabels: Array.from(state.pending),
    loadedCount: state.accumulated.length,
    ...(failedLabels.length > 0 ? { failedLabels, partial: true } : {})
  });
}

async function fetchCatalogSection(
  params: IncrementalCatalogParams,
  state: ColdCatalogState,
  section: CatalogSectionKind
): Promise<CatalogSectionResult | null> {
  const label = SECTION_LABELS[section];
  try {
    const res = await params.rpcCall<CatalogSectionResult | null | undefined>('catalog.loadSection', {
      orgKey: params.orgKey,
      dataspace: params.dataspace,
      section,
      ...(section === 'dmo-page' ? { offset: 0, limit: DMO_PAGE_SIZE } : {})
    });
    if (!params.isCurrent()) return null;
    if (!res || !Array.isArray(res.objects)) {
      if (!state.settled) state.sawUnsupportedSectionRpc = true;
      return null;
    }
    if (state.settled) {
      // Return late enrichment payload for background reconciliation & cache persistence.
      return res;
    }
    if (res.dataspacePrefix) state.prefix = res.dataspacePrefix;
    state.accumulated = mergeCatalogObjects(state.accumulated, res.objects);
    if (section === 'dlo') state.dloResult = res;
    return res;
  } catch (err) {
    if (state.settled || !params.isCurrent()) return null;
    logSectionFailure(params.orgKey, params.dataspace, section, err);
    state.failures.push({ section, label, error: err });
    return null;
  } finally {
    if (section === 'dlo') state.dloSettled = true;
    if (section === 'ci') state.ciSettled = true;
    state.pending.delete(label);
    if (!state.settled && params.isCurrent() && !state.sawUnsupportedSectionRpc) {
      emitColdProgress(params, state, state.pending.size > 0);
    }
  }
}

async function streamColdDmoFlow(
  params: IncrementalCatalogParams,
  state: ColdCatalogState
): Promise<void> {
  const firstPage = await fetchCatalogSection(params, state, 'dmo-page');
  if (!params.isCurrent() || state.sawUnsupportedSectionRpc || !params.includeUnmappedDmos || !firstPage?.hasMore) {
    return;
  }
  state.pending.add('unmapped DMOs');
  emitColdProgress(params, state, true);
  try {
    const supported = await streamRemainingDmoPages({
      params,
      startPage: 1,
      mergeAndEmit: (incoming, incomingPrefix) => {
        if (incomingPrefix) state.prefix = incomingPrefix;
        state.accumulated = mergeCatalogObjects(state.accumulated, incoming);
        emitColdProgress(params, state, true);
      }
    });
    if (!supported) state.sawUnsupportedSectionRpc = true;
  } catch (err) {
    logSectionFailure(params.orgKey, params.dataspace, 'dmo-page', err);
    state.failures.push({ section: 'dmo-page', label: 'unmapped DMOs', error: err });
  } finally {
    state.pending.delete('unmapped DMOs');
    if (params.isCurrent() && !state.sawUnsupportedSectionRpc) {
      emitColdProgress(params, state, state.pending.size > 0);
    }
  }
}

/**
 * Wait for DLO and CI enrichment sections after metadata completes.
 * Races the grace deadline against each section independently so a resolved DLO
 * payload is preserved even when CI remains pending past the deadline.
 */
async function awaitEnrichmentSections(options: {
  dloPromise: Promise<CatalogSectionResult | null>;
  ciPromise: Promise<CatalogSectionResult | null>;
  state: ColdCatalogState;
  useGraceWindow: boolean;
  graceMs: number;
}): Promise<void> {
  const { dloPromise, ciPromise, state, useGraceWindow, graceMs } = options;
  if (state.dloSettled && state.ciSettled) return;

  if (!useGraceWindow) {
    await Promise.all([dloPromise, ciPromise]);
    return;
  }

  let graceTimer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<void>((resolve) => {
    graceTimer = setTimeout(resolve, graceMs);
  });
  try {
    await Promise.all([
      Promise.race([dloPromise, deadline]),
      Promise.race([ciPromise, deadline])
    ]);
  } finally {
    if (graceTimer !== undefined) clearTimeout(graceTimer);
  }
}

function buildTimeoutFailures(
  timedOutSections: readonly ('dlo' | 'ci')[],
  graceMs: number
): SectionFailure[] {
  return timedOutSections.map((section) => ({
    section,
    label: SECTION_LABELS[section],
    error: new Error(`${SECTION_LABELS[section]} timed out after ${graceMs}ms grace window`)
  }));
}

async function applyLateEnrichmentSection(options: {
  params: IncrementalCatalogParams;
  state: ColdCatalogState;
  metadataResult: CatalogSectionResult | null;
  remainingTimedOut: Set<'dlo' | 'ci'>;
  section: 'dlo' | 'ci';
  res: CatalogSectionResult | null;
  graceMs: number;
}): Promise<void> {
  const { params, state, metadataResult, remainingTimedOut, section, res, graceMs } = options;
  if (!res || !params.isCurrent() || !remainingTimedOut.has(section)) return;
  remainingTimedOut.delete(section);
  if (res.dataspacePrefix) state.prefix = res.dataspacePrefix;
  state.accumulated = mergeCatalogObjects(state.accumulated, res.objects);
  if (section === 'dlo') {
    state.dloResult = res;
    state.accumulated = reconcileUnattributedDlos(state.accumulated, res, metadataResult);
  }

  const snapshot = makeCatalogSnapshot({
    orgKey: params.orgKey,
    dataspace: params.dataspace,
    dataspacePrefix: state.prefix,
    includesUnmappedDmos: params.includeUnmappedDmos,
    objects: state.accumulated
  });
  const remainingFailures = [...state.failures, ...buildTimeoutFailures(Array.from(remainingTimedOut), graceMs)];
  if (remainingFailures.length > 0) {
    params.onUpdate(snapshot, {
      loading: false,
      pendingLabels: [],
      loadedCount: snapshot.objects.length,
      failedLabels: Array.from(new Set(remainingFailures.map((f) => f.label))),
      partial: true
    });
    return;
  }

  const saved = await persistMergedCache(params.rpcCall, snapshot);
  if (params.isCurrent()) {
    params.onUpdate(saved, {
      loading: false,
      pendingLabels: [],
      loadedCount: saved.objects.length,
      failedLabels: [],
      partial: false
    });
  }
}

function watchLateEnrichmentSections(options: {
  params: IncrementalCatalogParams;
  state: ColdCatalogState;
  metadataResult: CatalogSectionResult | null;
  dloPromise: Promise<CatalogSectionResult | null>;
  ciPromise: Promise<CatalogSectionResult | null>;
  timedOutSections: readonly ('dlo' | 'ci')[];
  graceMs: number;
}): void {
  const { params, state, metadataResult, dloPromise, ciPromise, timedOutSections, graceMs } = options;
  const remainingTimedOut = new Set<'dlo' | 'ci'>(timedOutSections);

  if (remainingTimedOut.has('dlo')) {
    void dloPromise.then((res) =>
      applyLateEnrichmentSection({ params, state, metadataResult, remainingTimedOut, section: 'dlo', res, graceMs })
    );
  }
  if (remainingTimedOut.has('ci')) {
    void ciPromise.then((res) =>
      applyLateEnrichmentSection({ params, state, metadataResult, remainingTimedOut, section: 'ci', res, graceMs })
    );
  }
}

function buildColdCatalogOutcome(options: {
  params: IncrementalCatalogParams;
  state: ColdCatalogState;
  metadataResult: CatalogSectionResult | null;
  metadataSucceeded: boolean;
  dloPromise: Promise<CatalogSectionResult | null>;
  ciPromise: Promise<CatalogSectionResult | null>;
  graceMs: number;
}): CatalogLoadOutcome {
  const { params, state, metadataResult, metadataSucceeded, dloPromise, ciPromise, graceMs } = options;
  const timedOutSections: Array<'dlo' | 'ci'> = [];
  if (!state.dloSettled) timedOutSections.push('dlo');
  if (!state.ciSettled) timedOutSections.push('ci');

  state.settled = true;
  state.pending.delete(SECTION_LABELS.dlo);
  state.pending.delete(SECTION_LABELS.ci);

  const dloResult = state.dloSettled ? state.dloResult : null;
  state.accumulated = reconcileUnattributedDlos(state.accumulated, dloResult, metadataResult);

  return {
    snapshot: makeCatalogSnapshot({
      orgKey: params.orgKey,
      dataspace: params.dataspace,
      dataspacePrefix: state.prefix,
      includesUnmappedDmos: params.includeUnmappedDmos,
      objects: state.accumulated
    }),
    failures: [...state.failures, ...buildTimeoutFailures(timedOutSections, graceMs)],
    unsupported: state.sawUnsupportedSectionRpc,
    metadataSucceeded,
    watchLateSections:
      timedOutSections.length > 0 && !state.sawUnsupportedSectionRpc
        ? () =>
            watchLateEnrichmentSections({
              params,
              state,
              metadataResult,
              dloPromise,
              ciPromise,
              timedOutSections,
              graceMs
            })
        : undefined
  };
}

async function loadColdCatalogSections(params: IncrementalCatalogParams): Promise<CatalogLoadOutcome> {
  const state = createColdCatalogState(params);
  const dloPromise = fetchCatalogSection(params, state, 'dlo');
  const ciPromise = fetchCatalogSection(params, state, 'ci');
  const dmoPromise = params.includeUnmappedDmos ? streamColdDmoFlow(params, state) : Promise.resolve();
  const metadataResult = await fetchCatalogSection(params, state, 'metadata');

  const metadataSucceeded = metadataResult !== null && !state.sawUnsupportedSectionRpc;
  const graceMs = params.dloGraceMs ?? DLO_AFTER_METADATA_GRACE_MS;
  const enrichmentPromise = awaitEnrichmentSections({
    dloPromise,
    ciPromise,
    state,
    useGraceWindow: metadataSucceeded && params.isCurrent(),
    graceMs
  });

  await Promise.all([dmoPromise, enrichmentPromise]);

  return buildColdCatalogOutcome({
    params,
    state,
    metadataResult,
    metadataSucceeded,
    dloPromise,
    ciPromise,
    graceMs
  });
}

/**
 * Progressively loads a Data Space Schema Catalog:
 * 1. Returns immediately on SQLite cache hit.
 * 2. When enabling unmapped DMOs on a cached catalog, keeps mapped objects visible and streams only DMO pages.
 * 3. On cold cache or manual refresh, fetches DLOs, CIs, and full metadata concurrently (plus DMO pages only
 *    when `includeUnmappedDmos` is enabled, since `/ssot/metadata` already includes all mapped DMOs),
 *    merging and publishing each slice as soon as it arrives, then reconciles unattributed DLOs against
 *    metadata before persisting a complete catalog.
 */
export async function loadCatalogIncremental(params: IncrementalCatalogParams): Promise<void> {
  const { orgKey, dataspace, refresh, includeUnmappedDmos, rpcCall, isCurrent, onUpdate } = params;

  let cached: SchemaCatalog | null | undefined = null;
  if (!refresh) {
    cached = await rpcCall<SchemaCatalog | null | undefined>('catalog.getCached', { orgKey, dataspace });
    if (!isCurrent()) return;
    if (cached === undefined) {
      await runLegacyCatalogGet(params);
      return;
    }
    if (cached && Array.isArray(cached.objects) && (!includeUnmappedDmos || cached.includesUnmappedDmos)) {
      onUpdate(cached, { loading: false, pendingLabels: [], loadedCount: cached.objects.length });
      return;
    }
  }

  const outcome =
    !refresh && cached && Array.isArray(cached.objects) && includeUnmappedDmos && !cached.includesUnmappedDmos
      ? await expandCachedCatalogWithUnmappedDmos(params, cached)
      : await loadColdCatalogSections(params);

  await finalizeCatalogLoad(params, outcome);
}
