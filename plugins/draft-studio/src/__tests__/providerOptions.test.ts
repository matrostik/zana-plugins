import { describe, expect, it } from 'vitest';
import { buildProviderOptions } from '../app/providerOptions.ts';
import type { DiscoveredProvider } from '../shared/protocol.ts';

const NO_COMPOSER = {};

describe('buildProviderOptions', () => {
  it('falls back to the Zana Assistant when nothing was discovered', () => {
    for (const input of [null, [], [{ providerId: 'empty', displayName: 'Empty', models: [] }]]) {
      const options = buildProviderOptions(input as DiscoveredProvider[] | null, NO_COMPOSER);
      expect(options.map((p) => p.id)).toEqual(['assistant']);
    }
  });

  it('sorts providers alphabetically and skips providers without models', () => {
    const options = buildProviderOptions(
      [
        { providerId: 'zeta', displayName: 'Zeta', models: [{ id: 'z1', label: 'Z1' }] },
        { providerId: 'none', displayName: 'None', models: [] },
        { providerId: 'alpha', displayName: 'Alpha', models: [{ id: 'a1', label: 'A1' }] }
      ],
      NO_COMPOSER
    );
    expect(options.map((p) => p.id)).toEqual(['alpha', 'zeta']);
  });

  it('flags providers and models matching the composer by id or family', () => {
    const providers: DiscoveredProvider[] = [
      { providerId: 'anthropic', displayName: 'Anthropic', models: [{ id: 'm', label: 'M' }] },
      { providerId: 'openai-codex', displayName: 'Codex', models: [{ id: 'c', label: 'C' }] }
    ];
    const byId = buildProviderOptions(providers, { providerId: 'Anthropic' });
    expect(byId.find((p) => p.id === 'anthropic')?.isComposerMatch).toBe(true);
    expect(byId.find((p) => p.id === 'anthropic')?.models[0].isComposerMatch).toBe(true);
    expect(byId.find((p) => p.id === 'openai-codex')?.isComposerMatch).toBe(false);

    const byFamily = buildProviderOptions(providers, { familyId: 'openai' });
    expect(byFamily.find((p) => p.id === 'openai-codex')?.isComposerMatch).toBe(true);
  });

  it('maps the legacy assistant model key and fills missing labels and errors', () => {
    const [option] = buildProviderOptions(
      [{ providerId: 'assistant', displayName: '', models: [{ id: 'assistant', label: '' }] }],
      NO_COMPOSER
    );
    expect(option.displayName).toBe('assistant');
    expect(option.error).toBeNull();
    expect(option.models[0]).toMatchObject({ id: 'assistant', key: 'assistant', label: 'assistant' });
  });
});
