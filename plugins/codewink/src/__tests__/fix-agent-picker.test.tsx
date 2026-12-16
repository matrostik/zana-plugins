// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FixAgentPicker } from '../app/FixAgentPicker.tsx';
import { clearModelCache, getCachedFixModels, setCachedFixModels } from '../app/model-cache.ts';
import type { FixProvider, ModelChoice } from '../server/types.ts';

const providers: FixProvider[] = [
  {
    providerId: 'codex',
    displayName: 'Codex',
    error: null,
    permissionModes: ['edit', 'full'],
    models: [
      { id: 'a', label: 'Model A', reasoningLevels: ['high'] },
      { id: 'extra', label: 'Model Extra', reasoningLevels: [] }
    ]
  },
  { providerId: 'claude', displayName: 'Claude', error: null, permissionModes: ['accept-edits'], models: [{ id: 'b', label: 'Model B', reasoningLevels: [] }] },
  { providerId: 'edit-only', displayName: 'Edit only', error: null, permissionModes: ['edit'], models: [{ id: 'e', label: 'Model E', reasoningLevels: [] }] },
  { providerId: 'full-only', displayName: 'Full only', error: null, permissionModes: ['full'], models: [{ id: 'c', label: 'Model C', reasoningLevels: [] }] }
];

beforeEach(() => {
  clearModelCache();
  const saved = new Map<string, string>();
  vi.stubGlobal('localStorage', { getItem: (key: string) => saved.get(key) ?? null, setItem: (key: string, value: string) => saved.set(key, value) });
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

function mount(
  catalog: FixProvider[] | Error = providers,
  onRun = vi.fn(async () => {}),
  defaults: ModelChoice[] = [{ providerId: 'codex', model: 'a' }]
) {
  const call = vi.fn(async (_method: string, args?: unknown) => {
    if (catalog instanceof Error) throw catalog;
    const providerIds = (args as { providerIds?: string[] } | undefined)?.providerIds;
    if (providerIds?.length) return catalog.filter((item) => providerIds.includes(item.providerId));
    return catalog;
  });
  const onClose = vi.fn();
  const view = render(<FixAgentPicker rpc={{ call }} defaults={defaults} onRun={onRun} onClose={onClose} />);
  return { ...view, onRun, onClose, call };
}

describe('FixAgentPicker', () => {
  it('labels each permission mode distinctly and launches the selected mode', async () => {
    const view = mount([{ ...providers[0], permissionModes: ['edit', 'accept-edits', 'full'] }]);
    const mode = await screen.findByLabelText('Mode') as HTMLSelectElement;
    expect(mode.value).toBe('full');
    expect(within(mode).getByRole('option', { name: 'Edit' }).getAttribute('value')).toBe('edit');
    expect(within(mode).getByRole('option', { name: 'Accept edits' }).getAttribute('value')).toBe('accept-edits');
    expect(within(mode).getByRole('option', { name: 'Full' }).getAttribute('value')).toBe('full');
    fireEvent.change(mode, { target: { value: 'accept-edits' } });
    fireEvent.click(screen.getByRole('button', { name: 'Start fix' }));
    await waitFor(() => expect(view.onRun).toHaveBeenCalledWith({ providerId: 'codex', model: 'a', permissionMode: 'accept-edits' }));
  });

  it('scopes to configured review models by default, loads all models on toggle, and remembers the explicit choice', async () => {
    const view = mount();
    const mode = await screen.findByLabelText('Mode') as HTMLSelectElement;
    expect(mode.value).toBe('full');
    expect(view.call).toHaveBeenCalledWith('availableFixModels', { providerIds: ['codex'] });
    const providerSelect = screen.getByLabelText('Provider') as HTMLSelectElement;
    expect(within(providerSelect).queryByRole('option', { name: 'Claude' })).toBeNull();
    const modelSelect = screen.getByLabelText('Model') as HTMLSelectElement;
    expect(within(modelSelect).queryByRole('option', { name: 'Model Extra' })).toBeNull();

    // Turning on "Show all models" fetches the full catalog and exposes other providers.
    fireEvent.click(screen.getByLabelText('Show all models'));
    await waitFor(() => expect(view.call).toHaveBeenCalledWith('availableFixModels'));
    await waitFor(() => expect(within(screen.getByLabelText('Provider')).getByRole('option', { name: 'Claude' })).toBeTruthy());

    fireEvent.change(screen.getByLabelText('Provider'), { target: { value: 'claude' } });
    expect((screen.getByLabelText('Model') as HTMLSelectElement).value).toBe('b');
    expect((screen.getByLabelText('Mode') as HTMLSelectElement).value).toBe('accept-edits');
    expect(within(screen.getByLabelText('Mode')).queryByRole('option', { name: 'Full' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Start fix' }));
    await waitFor(() => expect(view.onRun).toHaveBeenCalledWith({ providerId: 'claude', model: 'b', permissionMode: 'accept-edits' }));

    view.unmount();
    mount();
    expect((await screen.findByLabelText('Provider') as HTMLSelectElement).value).toBe('claude');
    expect((screen.getByLabelText('Mode') as HTMLSelectElement).value).toBe('accept-edits');
    expect((screen.getByLabelText('Show all models') as HTMLInputElement).checked).toBe(true);
  });

  it('preserves valid saved permission modes without escalating to Full and defaults to Full only when missing/invalid', async () => {
    // Unversioned saved Edit preference is preserved verbatim (never silently escalated to Full).
    localStorage.setItem('codewink.fixAgent', JSON.stringify({ providerId: 'codex', model: 'a', permissionMode: 'edit' }));
    const first = mount();
    expect((await screen.findByLabelText('Mode') as HTMLSelectElement).value).toBe('edit');
    first.unmount();

    // Unversioned saved Accept edits preference is preserved too.
    localStorage.setItem('codewink.fixAgent', JSON.stringify({ providerId: 'claude', model: 'b', permissionMode: 'accept-edits' }));
    const second = mount();
    expect((await screen.findByLabelText('Mode') as HTMLSelectElement).value).toBe('accept-edits');
    second.unmount();

    // Missing or invalid permissionMode falls back to Full mode.
    localStorage.setItem('codewink.fixAgent', JSON.stringify({ providerId: 'codex', model: 'a', permissionMode: '' }));
    mount();
    expect((await screen.findByLabelText('Mode') as HTMLSelectElement).value).toBe('full');
  });

  it('carries selected permission mode when turning off Show all models and blocks launch if unsupported', async () => {
    // Configured default only supports Full; user opens Show all models and picks Edit-only provider in Edit mode.
    const view = mount(providers, vi.fn(async () => {}), [{ providerId: 'full-only', model: 'c' }]);
    await screen.findByLabelText('Mode');
    fireEvent.click(screen.getByLabelText('Show all models'));
    await waitFor(() => expect(within(screen.getByLabelText('Provider')).getByRole('option', { name: 'Edit only' })).toBeTruthy());
    fireEvent.change(screen.getByLabelText('Provider'), { target: { value: 'edit-only' } });
    expect((screen.getByLabelText('Mode') as HTMLSelectElement).value).toBe('edit');

    // Turning off Show all models switches back to the configured model while carrying 'edit' (never silently escalating to 'full').
    fireEvent.click(screen.getByLabelText('Show all models'));
    expect((screen.getByLabelText('Provider') as HTMLSelectElement).value).toBe('full-only');
    expect((screen.getByLabelText('Mode') as HTMLSelectElement).value).toBe('edit');
    expect((screen.getByRole('button', { name: 'Start fix' }) as HTMLButtonElement).disabled).toBe(true);
    view.unmount();
  });

  it('evicts unavailable providers from client fix-model cache on full and scoped updates', () => {
    const rpc = { call: vi.fn() };
    setCachedFixModels(rpc, providers);
    expect(getCachedFixModels(rpc, ['codex', 'claude'])?.map((p) => p.providerId)).toEqual(['codex', 'claude']);

    // Full-catalog refresh omits 'claude' -> evicted from both full and per-provider cache.
    setCachedFixModels(rpc, [providers[0]]);
    expect(getCachedFixModels(rpc, ['claude'])).toBeNull();
    expect(getCachedFixModels(rpc)?.map((p) => p.providerId)).toEqual(['codex']);

    // Scoped refresh requesting ['codex'] returns [] -> 'codex' is evicted.
    setCachedFixModels(rpc, [], ['codex']);
    expect(getCachedFixModels(rpc, ['codex'])).toBeNull();
  });

  it('downgrades Full safely when only Edit is available and never auto-escalates explicit Edit to Full', async () => {
    const view = mount();
    const mode = await screen.findByLabelText('Mode') as HTMLSelectElement;
    expect(mode.value).toBe('full');
    fireEvent.click(screen.getByLabelText('Show all models'));
    await waitFor(() => expect(within(screen.getByLabelText('Provider')).getByRole('option', { name: 'Edit only' })).toBeTruthy());
    fireEvent.change(screen.getByLabelText('Provider'), { target: { value: 'edit-only' } });
    expect((screen.getByLabelText('Mode') as HTMLSelectElement).value).toBe('edit');
    expect((screen.getByRole('button', { name: 'Start fix' }) as HTMLButtonElement).disabled).toBe(false);
    view.unmount();

    localStorage.setItem('codewink.fixAgent', JSON.stringify({ version: 2, providerId: 'full-only', model: 'c', permissionMode: 'edit' }));
    mount();
    await screen.findByLabelText('Mode');
    expect((screen.getByRole('button', { name: 'Start fix' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(screen.getByLabelText('Mode'), { target: { value: 'full' } });
    expect((screen.getByRole('button', { name: 'Start fix' }) as HTMLButtonElement).disabled).toBe(false);
  });

  it('does not claim to be loading after a failed catalog error is dismissed', async () => {
    mount(new Error('catalog down'));
    expect(await screen.findByText('catalog down')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss message' }));
    expect(screen.queryByText('Loading models…')).toBeNull();
    expect(screen.getByText('Models are not loaded. Use Refresh models to try again.')).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Refresh models' }) as HTMLButtonElement).disabled).toBe(false);
  });

  it('shows Loading models on the first render instead of a not-loaded message', () => {
    const call = vi.fn(() => new Promise(() => {}));
    render(<FixAgentPicker rpc={{ call }} defaults={[]} onRun={vi.fn()} onClose={vi.fn()} />);
    expect(screen.getByText('Loading models…')).toBeTruthy();
    expect(screen.queryByText(/Models are not loaded/)).toBeNull();
  });

  it('preserves reasoningLevel from configured defaults and supports manual Refresh models', async () => {
    const view = mount(providers, vi.fn(async () => {}), [{ providerId: 'codex', model: 'a', reasoningLevel: 'high' }]);
    await screen.findByLabelText('Mode');
    fireEvent.click(screen.getByRole('button', { name: 'Refresh models' }));
    await waitFor(() => expect(view.call).toHaveBeenCalledWith('availableFixModels', { providerIds: ['codex'], refresh: true }));
    fireEvent.click(screen.getByRole('button', { name: 'Start fix' }));
    await waitFor(() =>
      expect(view.onRun).toHaveBeenCalledWith({ providerId: 'codex', model: 'a', permissionMode: 'full', reasoningLevel: 'high' })
    );
  });

  it('keeps launch errors visible and retries the selected model without fallback', async () => {
    const run = vi.fn(async () => { throw new Error('Quota exceeded'); });
    mount(providers, run);
    fireEvent.change(await screen.findByLabelText('Mode'), { target: { value: 'full' } });
    fireEvent.click(screen.getByRole('button', { name: 'Start fix' }));
    expect(await screen.findByRole('alert')).toHaveProperty('textContent', 'Quota exceeded');
    expect(run).toHaveBeenCalledTimes(1);
    expect((screen.getByLabelText('Mode') as HTMLSelectElement).value).toBe('full');
    fireEvent.click(screen.getByRole('button', { name: 'Start fix' }));
    await waitFor(() => expect(run).toHaveBeenCalledTimes(2));
  });

  it('prevents launch with a remembered unavailable model', async () => {
    localStorage.setItem('codewink.fixAgent', JSON.stringify({ version: 2, providerId: 'codex', model: 'removed', permissionMode: 'full' }));
    mount();
    await screen.findByLabelText('Model');
    expect((screen.getByRole('button', { name: 'Start fix' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(screen.getByLabelText('Model'), { target: { value: 'a' } });
    expect((screen.getByRole('button', { name: 'Start fix' }) as HTMLButtonElement).disabled).toBe(false);
  });

  it.each([[], new Error('Model discovery failed')])('handles an empty or failed catalog', async (catalog) => {
    mount(catalog);
    await screen.findByText(catalog instanceof Error ? 'Model discovery failed' : 'No providers available. Configure a provider in Zana settings.');
    expect((screen.getByRole('button', { name: 'Start fix' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('supports cancellation with Escape without starting a thread', async () => {
    const view = mount();
    const dialog = await screen.findByRole('dialog');
    fireEvent.keyDown(dialog, { key: 'Escape' });
    expect(view.onClose).toHaveBeenCalledOnce();
    expect(view.onRun).not.toHaveBeenCalled();
  });
});
