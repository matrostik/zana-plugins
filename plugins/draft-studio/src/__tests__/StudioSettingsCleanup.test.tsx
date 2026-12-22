// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { DraftStudio } from '../app/DraftStudio.tsx';
import { StudioSettings } from '../app/StudioSettings.tsx';
import { consumePendingStudioSettings, requestPendingStudioSettings } from '../app/historyNavigation.ts';
import {
  AVAILABLE_MODELS_METHOD,
  PREFERENCES_CHANGED_EVENT,
  SETTINGS_GET_METHOD,
  SETTINGS_UPDATE_METHOD,
  STATUS_METHOD
} from '../shared/protocol.ts';

const realtimeListeners = new Map<string, Set<(payload: unknown) => void>>();

const sdkFakes = vi.hoisted(() => ({
  call: vi.fn(),
  settingsValues: { showInProjects: true, composerMicEnabled: true } as Record<string, unknown>
}));

vi.mock('@zana-ai/zcc-plugin-sdk/app', () => ({
  useComposer: () => ({ updateText: vi.fn(), focus: vi.fn() }),
  useRpc: () => ({ call: sdkFakes.call }),
  useSettings: () => ({ values: sdkFakes.settingsValues, loading: false }),
  useComposerView: () => null,
  useZccContext: () => ({ projectId: null, threadId: null }),
  useZccNavigate: () => ({ toPluginPanel: vi.fn(), toCompose: vi.fn() }),
  useRealtime: (channel: string, handler: (payload: unknown) => void) => {
    let set = realtimeListeners.get(channel);
    if (!set) {
      set = new Set();
      realtimeListeners.set(channel, set);
    }
    set.add(handler);
  }
}));

const SAMPLE_MODELS = [
  {
    providerId: 'assistant',
    displayName: 'Zana Assistant',
    models: [{ id: 'assistant', label: 'Default Assistant (Host Agent)' }]
  },
  {
    providerId: 'antigravity',
    displayName: 'Antigravity',
    models: [
      { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash' },
      { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro' }
    ]
  }
];

function emitRealtime(channel: string, payload: unknown): void {
  const listeners = realtimeListeners.get(channel);
  if (!listeners) return;
  for (const fn of listeners) fn(payload);
}

beforeEach(() => {
  realtimeListeners.clear();
  consumePendingStudioSettings();
  sdkFakes.call.mockReset();
});

afterEach(() => {
  cleanup();
  realtimeListeners.clear();
  vi.clearAllMocks();
});

describe('StudioSettings Draft Studio cleanup controls', () => {
  it('renders Improve dictated text switch and Cleanup model grouped picker, remembers model across OFF/ON, and disables dependent controls when OFF', async () => {
    const call = vi.fn(async (method: string) => {
      if (method === SETTINGS_GET_METHOD) {
        return {
          cleanupEnabled: 'true',
          llmProvider: 'antigravity',
          llmModel: 'gemini-2.5-flash',
          tone: 'custom',
          customPrompt: 'Keep terse.'
        };
      }
      if (method === AVAILABLE_MODELS_METHOD) return SAMPLE_MODELS;
      if (method === STATUS_METHOD) return { sttProvider: 'system', sttKeyConfigured: true, availableSttProviders: ['system'] };
      return {};
    });

    render(<StudioSettings rpc={{ call }} onBack={vi.fn()} />);

    const improveSwitch = await screen.findByRole('switch', { name: /improve dictated text/i });
    const modelSelect = screen.getByRole('combobox', { name: /cleanup model/i }) as HTMLSelectElement;
    const toneSelect = screen.getByLabelText(/cleanup tone/i) as HTMLSelectElement;
    const customInput = (await screen.findByLabelText(/custom cleanup instructions/i)) as HTMLTextAreaElement;
    const refreshBtn = screen.getByRole('button', { name: /refresh cleanup models/i }) as HTMLButtonElement;

    await waitFor(() => expect(modelSelect.value).toBe('antigravity::gemini-2.5-flash'));
    expect(improveSwitch.getAttribute('aria-checked')).toBe('true');
    expect(modelSelect.disabled).toBe(false);
    expect(toneSelect.disabled).toBe(false);
    expect(customInput.disabled).toBe(false);

    // Switch cleanup model
    fireEvent.change(modelSelect, { target: { value: 'antigravity::gemini-2.5-pro' } });
    expect(call).toHaveBeenCalledWith(
      SETTINGS_UPDATE_METHOD,
      expect.objectContaining({
        llmProvider: 'antigravity',
        llmModel: 'gemini-2.5-pro'
      })
    );

    // Refresh models
    fireEvent.click(refreshBtn);
    expect(call).toHaveBeenCalledWith(AVAILABLE_MODELS_METHOD, { refresh: true });

    // Toggle OFF -> dims & disables model, tone, custom instructions, refresh; preserves llmProvider & llmModel
    fireEvent.click(improveSwitch);
    expect(improveSwitch.getAttribute('aria-checked')).toBe('false');
    expect(modelSelect.disabled).toBe(true);
    expect(toneSelect.disabled).toBe(true);
    expect(customInput.disabled).toBe(true);
    expect(refreshBtn.disabled).toBe(true);
    expect(modelSelect.value).toBe('antigravity::gemini-2.5-pro');
    expect(call).toHaveBeenCalledWith(
      SETTINGS_UPDATE_METHOD,
      expect.objectContaining({
        cleanupEnabled: 'false',
        llmProvider: 'antigravity',
        llmModel: 'gemini-2.5-pro'
      })
    );

    // Toggle ON -> restores enabled controls and sends remembered model
    fireEvent.click(improveSwitch);
    expect(improveSwitch.getAttribute('aria-checked')).toBe('true');
    expect(modelSelect.disabled).toBe(false);
    expect(call).toHaveBeenCalledWith(
      SETTINGS_UPDATE_METHOD,
      expect.objectContaining({
        cleanupEnabled: 'true',
        llmProvider: 'antigravity',
        llmModel: 'gemini-2.5-pro'
      })
    );

    // Reset Draft Studio section -> restores defaults
    const studioSection = document.getElementById('ds-sec-studio')!;
    fireEvent.click(within(studioSection).getByRole('button', { name: 'Reset' }));
    expect(call).toHaveBeenCalledWith(
      SETTINGS_UPDATE_METHOD,
      expect.objectContaining({
        cleanupEnabled: 'true',
        llmProvider: 'assistant',
        llmModel: 'assistant',
        tone: 'standard',
        customPrompt: ''
      })
    );
  });

  it('syncs cleanupEnabled and model live when PREFERENCES_CHANGED_EVENT arrives', async () => {
    const call = vi.fn(async (method: string) => {
      if (method === SETTINGS_GET_METHOD) {
        return { cleanupEnabled: 'true', llmProvider: 'assistant', llmModel: 'assistant' };
      }
      if (method === AVAILABLE_MODELS_METHOD) return SAMPLE_MODELS;
      return {};
    });

    render(<StudioSettings rpc={{ call }} onBack={vi.fn()} />);
    const improveSwitch = await screen.findByRole('switch', { name: /improve dictated text/i });
    await waitFor(() => expect(improveSwitch.getAttribute('aria-checked')).toBe('true'));

    act(() => {
      emitRealtime(PREFERENCES_CHANGED_EVENT, {
        cleanupEnabled: 'false',
        llmProvider: 'antigravity',
        llmModel: 'gemini-2.5-flash'
      });
    });

    expect(improveSwitch.getAttribute('aria-checked')).toBe('false');
    const modelSelect = screen.getByRole('combobox', { name: /cleanup model/i }) as HTMLSelectElement;
    expect(modelSelect.value).toBe('antigravity::gemini-2.5-flash');
    expect(modelSelect.disabled).toBe(true);
  });

  it('ignores stale PREFERENCES_CHANGED_EVENT echoes while typing custom cleanup instructions', async () => {
    const resolvers: Array<(value: unknown) => void> = [];
    const call = vi.fn((method: string) => {
      if (method === SETTINGS_GET_METHOD) {
        return Promise.resolve({
          cleanupEnabled: 'true',
          llmProvider: 'assistant',
          llmModel: 'assistant',
          tone: 'custom',
          customPrompt: 'Hi'
        });
      }
      if (method === AVAILABLE_MODELS_METHOD) return Promise.resolve(SAMPLE_MODELS);
      if (method === SETTINGS_UPDATE_METHOD) {
        return new Promise((resolve) => {
          resolvers.push(resolve);
        });
      }
      return Promise.resolve({});
    });

    render(<StudioSettings rpc={{ call }} onBack={vi.fn()} />);
    const customInput = (await screen.findByLabelText(/custom cleanup instructions/i)) as HTMLTextAreaElement;
    await waitFor(() => expect(customInput.value).toBe('Hi'));

    // Rapid typing fires two saves before either settles.
    fireEvent.change(customInput, { target: { value: 'Hi!' } });
    fireEvent.change(customInput, { target: { value: 'Hi!!' } });
    expect(customInput.value).toBe('Hi!!');

    // Echo from save #1 arrives while save #2 is still in flight -> must NOT clobber typed text.
    act(() => {
      emitRealtime(PREFERENCES_CHANGED_EVENT, {
        cleanupEnabled: 'true',
        tone: 'custom',
        customPrompt: 'Hi!'
      });
    });
    expect(customInput.value).toBe('Hi!!');

    await act(async () => {
      resolvers[0]?.({});
      resolvers[1]?.({});
    });
    expect(customInput.value).toBe('Hi!!');
  });

  it('surfaces an inline error under Cleanup model when model discovery fails and clears it on refresh', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    let attempts = 0;
    const call = vi.fn(async (method: string) => {
      if (method === SETTINGS_GET_METHOD) {
        return { cleanupEnabled: 'true', llmProvider: 'assistant', llmModel: 'assistant' };
      }
      if (method === AVAILABLE_MODELS_METHOD) {
        attempts++;
        if (attempts === 1) throw new Error('timeout');
        return SAMPLE_MODELS;
      }
      return {};
    });

    render(<StudioSettings rpc={{ call }} onBack={vi.fn()} />);
    const studioSection = document.getElementById('ds-sec-studio')!;
    const alert = await within(studioSection).findByRole('alert');
    expect(alert.textContent).toMatch(/could not load available models/i);

    fireEvent.click(screen.getByRole('button', { name: /refresh cleanup models/i }));
    await waitFor(() => expect(within(studioSection).queryByRole('alert')).toBeNull());
    expect(attempts).toBe(2);
    warnSpy.mockRestore();
  });
});

describe('DraftStudio pending Settings navigation and legacy cleanup preservation', () => {
  it('opens directly to Settings when requestPendingStudioSettings is queued before mount or triggered live', async () => {
    sdkFakes.call.mockImplementation(async (method: string) => {
      if (method === SETTINGS_GET_METHOD) return { cleanupEnabled: 'true' };
      if (method === AVAILABLE_MODELS_METHOD) return SAMPLE_MODELS;
      if (method === STATUS_METHOD) return { sttProvider: 'system', sttKeyConfigured: true, availableSttProviders: ['system'] };
      return {};
    });

    // Queued before mount
    requestPendingStudioSettings();
    const view = render(<DraftStudio />);
    expect(await screen.findByRole('heading', { name: 'Settings' })).toBeTruthy();

    // Return to Studio, then trigger live navigation event
    fireEvent.click(screen.getByRole('button', { name: /back to studio/i }));
    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Settings' })).toBeNull());

    act(() => {
      requestPendingStudioSettings();
    });
    expect(await screen.findByRole('heading', { name: 'Settings' })).toBeTruthy();
    view.unmount();
  });

  it('preserves cleanupEnabled="false" when a legacy llmProvider="none" user changes the refinement model in Inspector', async () => {
    sdkFakes.call.mockImplementation(async (method: string) => {
      if (method === SETTINGS_GET_METHOD) return { llmProvider: 'none' };
      if (method === AVAILABLE_MODELS_METHOD) return SAMPLE_MODELS;
      if (method === STATUS_METHOD) {
        return {
          sttProvider: 'system',
          sttKeyConfigured: true,
          cleanupEnabled: false,
          llmProvider: 'none',
          availableSttProviders: ['system']
        };
      }
      return {};
    });

    render(<DraftStudio />);
    const autoCleanCheckbox = (await screen.findByRole('checkbox', { name: /auto-cleanup mic dictations/i })) as HTMLInputElement;
    await waitFor(() => expect(autoCleanCheckbox.checked).toBe(false));

    const modelSelect = (await screen.findByRole('combobox', { name: /refinement model/i })) as HTMLSelectElement;
    await screen.findByRole('option', { name: 'Gemini 2.5 Pro' });

    fireEvent.change(modelSelect, { target: { value: 'antigravity::gemini-2.5-pro' } });
    expect(sdkFakes.call).toHaveBeenCalledWith(SETTINGS_UPDATE_METHOD, {
      cleanupEnabled: 'false',
      llmProvider: 'antigravity',
      llmModel: 'gemini-2.5-pro'
    });
  });
});
