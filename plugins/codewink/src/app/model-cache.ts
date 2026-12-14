import type { FixProvider } from '../server/types.ts';
import type { AvailableProvider, Rpc } from './types.ts';

export const MODELS_CATALOG_EVENT = 'codewink:models';

interface RpcModelCache {
  available?: AvailableProvider[];
  fixAll?: FixProvider[];
  fixByProvider: Map<string, FixProvider>;
}

let cacheByRpc = new WeakMap<Rpc, RpcModelCache>();

export function clearModelCache(): void {
  cacheByRpc = new WeakMap<Rpc, RpcModelCache>();
}

function bucketFor(rpc: Rpc): RpcModelCache {
  let bucket = cacheByRpc.get(rpc);
  if (!bucket) {
    bucket = { fixByProvider: new Map() };
    cacheByRpc.set(rpc, bucket);
  }
  return bucket;
}

export function getCachedAvailableModels(rpc: Rpc): AvailableProvider[] | null {
  return cacheByRpc.get(rpc)?.available ?? null;
}

export function setCachedAvailableModels(rpc: Rpc, providers: AvailableProvider[]): void {
  bucketFor(rpc).available = providers;
}

export function getCachedFixModels(rpc: Rpc, providerIds?: readonly string[]): FixProvider[] | null {
  const bucket = cacheByRpc.get(rpc);
  if (!bucket) return null;
  if (!providerIds?.length) return bucket.fixAll ?? null;
  const unique = [...new Set(providerIds)];
  const hits: FixProvider[] = [];
  for (const id of unique) {
    const item = bucket.fixByProvider.get(id);
    if (!item) return null;
    hits.push(item);
  }
  return hits;
}

/**
 * Updates cached fix providers. Pass `requestedProviderIds` for scoped loads so omitted
 * providers are evicted; omit it for full-catalog loads to replace the entire cache.
 */
export function setCachedFixModels(
  rpc: Rpc,
  providers: FixProvider[],
  requestedProviderIds?: readonly string[]
): void {
  const bucket = bucketFor(rpc);
  const isFullCatalog = !requestedProviderIds?.length;
  if (isFullCatalog) {
    bucket.fixByProvider.clear();
    for (const provider of providers) bucket.fixByProvider.set(provider.providerId, provider);
    bucket.fixAll = providers;
    return;
  }
  const returnedById = new Map(providers.map((provider) => [provider.providerId, provider]));
  for (const id of requestedProviderIds) {
    const returned = returnedById.get(id);
    if (returned) bucket.fixByProvider.set(id, returned);
    else bucket.fixByProvider.delete(id);
  }
  for (const provider of providers) bucket.fixByProvider.set(provider.providerId, provider);
  if (bucket.fixAll) {
    const omitted = new Set(requestedProviderIds.filter((id) => !returnedById.has(id)));
    bucket.fixAll = bucket.fixAll
      .filter((item) => !omitted.has(item.providerId))
      .map((item) => returnedById.get(item.providerId) ?? item);
  }
}
