import type { DiscoveredProvider } from '../shared/protocol.ts';
import { sortModelsCheapestFirst } from '../shared/modelSorting.ts';
import { ZANA_ASSISTANT_FALLBACK, type DiscoveredModelOption, type ProviderOption } from './studioConstants.ts';

/** Host composer identity used to flag the provider/models that match the active composer. */
export interface ComposerIdentity {
  providerId?: string;
  familyId?: string;
}

/** Host model keys that older versions stored under a different id. */
const LEGACY_MODEL_KEY_ALIASES: Record<string, string> = {
  'assistant:assistant': 'assistant'
};

function sortAlphabetically<T>(items: T[], getText: (item: T) => string): T[] {
  return [...items].sort((a, b) =>
    getText(a).localeCompare(getText(b), undefined, { sensitivity: 'base', numeric: true })
  );
}

function matchesComposer(providerId: string, composer: ComposerIdentity): boolean {
  const id = providerId.toLowerCase();
  return Boolean(
    (composer.providerId && id === composer.providerId.toLowerCase()) ||
      (composer.familyId && id.includes(composer.familyId.toLowerCase()))
  );
}

function buildFallbackProviders(composer: ComposerIdentity): ProviderOption[] {
  return ZANA_ASSISTANT_FALLBACK.map((provider) => {
    const isComposerMatch = matchesComposer(provider.id, composer);
    return {
      ...provider,
      isComposerMatch,
      models: sortModelsCheapestFirst(provider.models).map((model) => ({ ...model, isComposerMatch }))
    };
  });
}

function buildHostProvider(provider: DiscoveredProvider, composer: ComposerIdentity): ProviderOption {
  const isComposerMatch = matchesComposer(provider.providerId, composer);
  const models: DiscoveredModelOption[] = sortModelsCheapestFirst(provider.models).map((model) => ({
    id: model.id,
    key: LEGACY_MODEL_KEY_ALIASES[`${provider.providerId}:${model.id}`] ?? model.id,
    label: model.label || model.id,
    providerId: provider.providerId,
    isComposerMatch
  }));
  return {
    id: provider.providerId,
    displayName: provider.displayName || provider.providerId,
    isComposerMatch,
    error: provider.error ?? null,
    models
  };
}

/**
 * Builds the provider picker list: providers A-Z, each provider's models cheapest-first.
 * Falls back to the built-in Zana Assistant when the host reports no usable providers.
 */
export function buildProviderOptions(
  discoveredProviders: DiscoveredProvider[] | null,
  composer: ComposerIdentity
): ProviderOption[] {
  const nonEmptyProviders = (discoveredProviders ?? []).filter(
    (provider) => Array.isArray(provider.models) && provider.models.length > 0
  );
  const providers =
    nonEmptyProviders.length === 0
      ? buildFallbackProviders(composer)
      : nonEmptyProviders.map((provider) => buildHostProvider(provider, composer));
  return sortAlphabetically(providers, (provider) => provider.displayName || provider.id);
}
