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
}

const SECTION_LABELS: Record<CatalogSectionKind, string> = {
  'dmo-page': 'DMOs',
  dlo: 'DLOs',
  ci: 'CIs',
  metadata: 'metadata'
};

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
    if (snapshot.objects.length === 0) {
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

async function loadColdCatalogSections(params: IncrementalCatalogParams): Promise<CatalogLoadOutcome> {
  const { orgKey, dataspace, includeUnmappedDmos, rpcCall, isCurrent, onUpdate } = params;
  let accumulated: D360ObjectSummary[] = [];
  let prefix = params.dataspacePrefix;
  let sawUnsupportedSectionRpc = false;
  const failures: SectionFailure[] = [];
  const pending = new Set<string>(['DMOs', 'DLOs', 'CIs', 'metadata']);

  const emitProgress = (stillLoading: boolean) => {
    const failedLabels = Array.from(new Set(failures.map((f) => f.label)));
    const snap = makeCatalogSnapshot({
      orgKey,
      dataspace,
      dataspacePrefix: prefix,
      includesUnmappedDmos: includeUnmappedDmos,
      objects: accumulated
    });
    onUpdate(snap, {
      loading: stillLoading,
      pendingLabels: Array.from(pending),
      loadedCount: accumulated.length,
      ...(failedLabels.length > 0 ? { failedLabels, partial: true } : {})
    });
  };

  const fetchOneSection = async (section: CatalogSectionKind): Promise<CatalogSectionResult | null> => {
    const label = SECTION_LABELS[section];
    try {
      const res = await rpcCall<CatalogSectionResult | null | undefined>('catalog.loadSection', {
        orgKey,
        dataspace,
        section,
        ...(section === 'dmo-page' ? { offset: 0, limit: DMO_PAGE_SIZE } : {})
      });
      if (!res || !Array.isArray(res.objects)) {
        sawUnsupportedSectionRpc = true;
        return null;
      }
      if (!isCurrent()) return null;
      if (res.dataspacePrefix) prefix = res.dataspacePrefix;
      accumulated = mergeCatalogObjects(accumulated, res.objects);
      return res;
    } catch (err) {
      logSectionFailure(orgKey, dataspace, section, err);
      failures.push({ section, label, error: err });
      return null;
    } finally {
      pending.delete(label);
      if (isCurrent() && !sawUnsupportedSectionRpc) {
        emitProgress(pending.size > 0);
      }
    }
  };

  const dmoFlow = async (): Promise<void> => {
    const firstPage = await fetchOneSection('dmo-page');
    if (!isCurrent() || sawUnsupportedSectionRpc || !includeUnmappedDmos || !firstPage?.hasMore) {
      return;
    }
    pending.add('unmapped DMOs');
    emitProgress(true);
    try {
      const supported = await streamRemainingDmoPages({
        params,
        startPage: 1,
        mergeAndEmit: (incoming, incomingPrefix) => {
          if (incomingPrefix) prefix = incomingPrefix;
          accumulated = mergeCatalogObjects(accumulated, incoming);
          emitProgress(true);
        }
      });
      if (!supported) sawUnsupportedSectionRpc = true;
    } catch (err) {
      logSectionFailure(orgKey, dataspace, 'dmo-page', err);
      failures.push({ section: 'dmo-page', label: 'unmapped DMOs', error: err });
    } finally {
      pending.delete('unmapped DMOs');
      if (isCurrent() && !sawUnsupportedSectionRpc) {
        emitProgress(pending.size > 0);
      }
    }
  };

  const [, dloResult, , metadataResult] = await Promise.all([
    dmoFlow(),
    fetchOneSection('dlo'),
    fetchOneSection('ci'),
    fetchOneSection('metadata')
  ]);

  accumulated = reconcileUnattributedDlos(accumulated, dloResult, metadataResult);

  return {
    snapshot: makeCatalogSnapshot({
      orgKey,
      dataspace,
      dataspacePrefix: prefix,
      includesUnmappedDmos: includeUnmappedDmos,
      objects: accumulated
    }),
    failures,
    unsupported: sawUnsupportedSectionRpc
  };
}

/**
 * Progressively loads a Data Space Schema Catalog:
 * 1. Returns immediately on SQLite cache hit.
 * 2. When enabling unmapped DMOs on a cached catalog, keeps mapped objects visible and streams only DMO pages.
 * 3. On cold cache or manual refresh, fetches DMO page 1, DLOs, CIs, and full metadata concurrently,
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
