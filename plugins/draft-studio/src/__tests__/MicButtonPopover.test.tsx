// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MicButton } from '../app/MicButton.tsx';
import { consumePendingStudioSettings } from '../app/historyNavigation.ts';
import type { RecordedAudio, RecordingSession } from '../app/recorder.ts';
import { resetSoundCueContext } from '../app/soundCues.ts';
import {
  AVAILABLE_MODELS_METHOD,
  DRAFT_STUDIO_PANEL_PATH,
  MODELS_UPDATED_EVENT,
  PREFERENCES_CHANGED_EVENT,
  SETTINGS_GET_METHOD,
  SETTINGS_UPDATE_METHOD,
  TRANSCRIBE_METHOD
} from '../shared/protocol.ts';

const realtimeListeners = new Map<string, Set<(payload: unknown) => void>>();

const fakes = vi.hoisted(() => ({
  updateText: vi.fn(),
  focus: vi.fn(),
  call: vi.fn(),
  toPluginPanel: vi.fn(),
  settingsValues: { showInProjects: true, composerMicEnabled: true } as Record<string, unknown>,
  composerView: null as {
    providerId?: string;
    familyId?: string;
    scope?: { kind?: string; projectId?: string | null; threadId?: string | null };
  } | null,
  zccContext: { projectId: null as string | null, threadId: null as string | null }
}));

vi.mock('@zana-ai/zcc-plugin-sdk/app', () => ({
  useComposer: () => ({ updateText: fakes.updateText, focus: fakes.focus }),
  useRpc: () => ({ call: fakes.call }),
  useSettings: () => ({ values: fakes.settingsValues, loading: false }),
  useComposerView: () => fakes.composerView,
  useZccContext: () => fakes.zccContext,
  useZccNavigate: () => ({ toPluginPanel: fakes.toPluginPanel }),
  useRealtime: (channel: string, handler: (payload: unknown) => void) => {
    let set = realtimeListeners.get(channel);
    if (!set) {
      set = new Set();
      realtimeListeners.set(channel, set);
    }
    set.add(handler);
  }
}));

function emitRealtime(channel: string, payload: unknown): void {
  const listeners = realtimeListeners.get(channel);
  if (!listeners) return;
  for (const fn of listeners) fn(payload);
}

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

function fakeSession(): RecordingSession {
  return {
    stop: vi.fn(async (): Promise<RecordedAudio> => ({ base64: 'YWJj', mimeType: 'audio/webm' })),
    cancel: vi.fn(() => undefined)
  };
}

beforeEach(() => {
  realtimeListeners.clear();
  consumePendingStudioSettings();
  fakes.settingsValues = { showInProjects: true, composerMicEnabled: true };
  fakes.composerView = null;
  fakes.zccContext = { projectId: null, threadId: null };
});

afterEach(() => {
  cleanup();
  realtimeListeners.clear();
  vi.clearAllMocks();
  resetSoundCueContext();
});

describe('MicButton split pill & text-improvement popover', () => {
  it('shows the active model in the split pill, lazily loads models on popover open, and closes on Escape / outside click', async () => {
    fakes.call.mockImplementation(async (method: string) => {
      if (method === SETTINGS_GET_METHOD) {
        return {
          cleanupEnabled: 'true',
          llmProvider: 'antigravity',
          llmModel: 'gemini-2.5-flash',
          tone: 'technical',
          sttProvider: 'local-whisper'
        };
      }
      if (method === AVAILABLE_MODELS_METHOD) return SAMPLE_MODELS;
      return {};
    });

    render(<MicButton />);
    const modeTrigger = screen.getByRole('button', { name: /text improvement settings/i });
    await waitFor(() => expect(modeTrigger.textContent).toContain('gemini-2.5-flash'));
    // Available models must NOT be fetched until the user opens the popover.
    expect(fakes.call).not.toHaveBeenCalledWith(AVAILABLE_MODELS_METHOD, expect.anything());
    expect(fakes.call).not.toHaveBeenCalledWith(AVAILABLE_MODELS_METHOD);

    // Open popover -> fetches available models and updates short label to human-readable name.
    fireEvent.click(modeTrigger);
    expect(screen.getByRole('dialog', { name: /dictation text improvement/i })).toBeTruthy();
    await waitFor(() => expect(modeTrigger.textContent).toContain('Gemini 2.5 Flash'));
    expect(screen.getByText('Speech: Local Whisper')).toBeTruthy();

    // Escape closes popover
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();

    // Reopen and click outside to close
    fireEvent.click(modeTrigger);
    expect(screen.getByRole('dialog')).toBeTruthy();
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('toggles Improve dictated text OFF/ON while remembering the chosen model and dimming dependent controls', async () => {
    fakes.call.mockImplementation(async (method: string, input?: unknown) => {
      if (method === SETTINGS_GET_METHOD) {
        return {
          cleanupEnabled: 'true',
          llmProvider: 'antigravity',
          llmModel: 'gemini-2.5-flash',
          tone: 'standard',
          sttProvider: 'system'
        };
      }
      if (method === AVAILABLE_MODELS_METHOD) return SAMPLE_MODELS;
      if (method === SETTINGS_UPDATE_METHOD) return input;
      return {};
    });

    render(<MicButton />);
    const modeTrigger = screen.getByRole('button', { name: /text improvement settings/i });
    await waitFor(() => expect(modeTrigger.textContent).toContain('gemini-2.5-flash'));

    fireEvent.click(modeTrigger);
    await waitFor(() => expect(modeTrigger.textContent).toContain('Gemini 2.5 Flash'));

    const toggle = screen.getByRole('switch', { name: /improve dictated text/i });
    const modelSelect = screen.getByLabelText(/cleanup model/i) as HTMLSelectElement;
    const toneSelect = screen.getByLabelText(/cleanup tone/i) as HTMLSelectElement;
    expect(toggle.getAttribute('aria-checked')).toBe('true');
    expect(modelSelect.disabled).toBe(false);
    expect(toneSelect.disabled).toBe(false);

    // Turn OFF -> saves cleanupEnabled: 'false' without erasing llmProvider/llmModel
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-checked')).toBe('false');
    expect(modeTrigger.textContent).toContain('Raw');
    expect(modelSelect.disabled).toBe(true);
    expect(toneSelect.disabled).toBe(true);
    expect(modelSelect.value).toBe('antigravity::gemini-2.5-flash');
    expect(fakes.call).toHaveBeenCalledWith(SETTINGS_UPDATE_METHOD, { cleanupEnabled: 'false' });

    // Turn back ON -> restores the remembered model
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-checked')).toBe('true');
    expect(modeTrigger.textContent).toContain('Gemini 2.5 Flash');
    expect(modelSelect.disabled).toBe(false);
    expect(fakes.call).toHaveBeenCalledWith(SETTINGS_UPDATE_METHOD, {
      cleanupEnabled: 'true',
      llmProvider: 'antigravity',
      llmModel: 'gemini-2.5-flash'
    });
  });

  it('persists model and tone changes, refreshes models, and navigates directly to Draft Studio Settings', async () => {
    fakes.call.mockImplementation(async (method: string, input?: unknown) => {
      if (method === SETTINGS_GET_METHOD) {
        return { cleanupEnabled: 'true', llmProvider: 'assistant', llmModel: 'assistant', tone: 'standard' };
      }
      if (method === AVAILABLE_MODELS_METHOD) return SAMPLE_MODELS;
      if (method === SETTINGS_UPDATE_METHOD) return input;
      return {};
    });

    render(<MicButton />);
    fireEvent.click(screen.getByRole('button', { name: /text improvement settings/i }));
    const modelSelect = (await screen.findByLabelText(/cleanup model/i)) as HTMLSelectElement;
    await screen.findByRole('option', { name: 'Gemini 2.5 Pro' });

    fireEvent.change(modelSelect, { target: { value: 'antigravity::gemini-2.5-pro' } });
    expect(fakes.call).toHaveBeenCalledWith(SETTINGS_UPDATE_METHOD, {
      llmProvider: 'antigravity',
      llmModel: 'gemini-2.5-pro'
    });

    const toneSelect = screen.getByLabelText(/cleanup tone/i) as HTMLSelectElement;
    fireEvent.change(toneSelect, { target: { value: 'grammar' } });
    expect(fakes.call).toHaveBeenCalledWith(SETTINGS_UPDATE_METHOD, { tone: 'grammar' });

    fireEvent.click(screen.getByRole('button', { name: /refresh models/i }));
    expect(fakes.call).toHaveBeenCalledWith(AVAILABLE_MODELS_METHOD, { refresh: true });

    fireEvent.click(screen.getByRole('button', { name: /open settings/i }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(consumePendingStudioSettings()).toBe(true);
    expect(fakes.toPluginPanel).toHaveBeenCalledWith(DRAFT_STUDIO_PANEL_PATH);
  });

  it('closes popover when starting dictation and shows mode-aware processing & completion copy for Raw vs Improved', async () => {
    let resolveTranscribe!: (value: unknown) => void;
    fakes.call.mockImplementation((method: string) => {
      if (method === SETTINGS_GET_METHOD) {
        return Promise.resolve({
          cleanupEnabled: 'false',
          llmProvider: 'antigravity',
          llmModel: 'gemini-2.5-flash',
          sttProvider: 'system'
        });
      }
      if (method === TRANSCRIBE_METHOD) {
        return new Promise((resolve) => {
          resolveTranscribe = resolve;
        });
      }
      return Promise.resolve({});
    });

    const session = fakeSession();
    render(<MicButton startSession={async () => session} />);
    const modeTrigger = screen.getByRole('button', { name: /text improvement settings/i });
    await waitFor(() => expect(modeTrigger.textContent).toContain('Raw'));

    // Open popover then immediately start dictation -> popover closes
    fireEvent.click(modeTrigger);
    expect(screen.getByRole('dialog')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Dictation' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    await screen.findByText(/listening/i);

    // Stop dictation -> Raw mode shows "Transcribing…" (not "& improving")
    fireEvent.click(screen.getByRole('button', { name: 'Dictation' }));
    const processingEl = await screen.findByText(/transcribing…/i);
    expect(processingEl.textContent).not.toContain('improving');

    await act(async () => {
      resolveTranscribe({
        ok: true,
        status: 'ok',
        rawText: 'raw hello',
        text: 'raw hello',
        sttProvider: 'system',
        llmProvider: 'none',
        llmModel: null
      });
    });
    expect(await screen.findByText('Added raw transcript.')).toBeTruthy();
  });

  it('syncs pill indicator and completion notice live when preferences or models update via realtime', async () => {
    fakes.call.mockImplementation(async (method: string) => {
      if (method === SETTINGS_GET_METHOD) {
        return { cleanupEnabled: 'true', llmProvider: 'assistant', llmModel: 'assistant' };
      }
      if (method === TRANSCRIBE_METHOD) {
        return {
          ok: true,
          status: 'ok',
          rawText: 'hi',
          text: 'Hi!',
          sttProvider: 'system',
          llmProvider: 'antigravity',
          llmModel: 'gemini-2.5-flash'
        };
      }
      return {};
    });

    const session = fakeSession();
    render(<MicButton startSession={async () => session} />);
    const modeTrigger = screen.getByRole('button', { name: /text improvement settings/i });
    expect(modeTrigger.textContent).toContain('Assistant');

    act(() => {
      emitRealtime(MODELS_UPDATED_EVENT, SAMPLE_MODELS);
      emitRealtime(PREFERENCES_CHANGED_EVENT, {
        cleanupEnabled: 'true',
        llmProvider: 'antigravity',
        llmModel: 'gemini-2.5-flash'
      });
    });
    expect(modeTrigger.textContent).toContain('Gemini 2.5 Flash');

    fireEvent.click(screen.getByRole('button', { name: 'Dictation' }));
    await screen.findByText(/listening/i);
    fireEvent.click(screen.getByRole('button', { name: 'Dictation' }));
    expect(await screen.findByText('Improved with Gemini 2.5 Flash.')).toBeTruthy();
  });

  it('ignores stale PREFERENCES_CHANGED_EVENT echoes while a local toggle save is in flight', async () => {
    const resolvers: Array<(v: unknown) => void> = [];
    fakes.call.mockImplementation((method: string) => {
      if (method === SETTINGS_GET_METHOD) {
        return Promise.resolve({ cleanupEnabled: 'true', llmProvider: 'assistant', llmModel: 'assistant' });
      }
      if (method === AVAILABLE_MODELS_METHOD) return Promise.resolve(SAMPLE_MODELS);
      if (method === SETTINGS_UPDATE_METHOD) {
        return new Promise((resolve) => {
          resolvers.push(resolve);
        });
      }
      return Promise.resolve({});
    });

    render(<MicButton />);
    const modeTrigger = screen.getByRole('button', { name: /text improvement settings/i });
    fireEvent.click(modeTrigger);
    const toggle = screen.getByRole('switch', { name: /improve dictated text/i });

    // Toggle OFF then immediately back ON before either RPC resolves.
    fireEvent.click(toggle);
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-checked')).toBe('true');

    // Stale echo from the first save arrives while the second save is still in flight.
    act(() => {
      emitRealtime(PREFERENCES_CHANGED_EVENT, {
        cleanupEnabled: 'false',
        llmProvider: 'assistant',
        llmModel: 'assistant'
      });
    });
    expect(toggle.getAttribute('aria-checked')).toBe('true');
    expect(modeTrigger.textContent).not.toContain('Raw');

    await act(async () => {
      resolvers[0]?.({ cleanupEnabled: 'false', llmProvider: 'assistant', llmModel: 'assistant' });
      resolvers[1]?.({ cleanupEnabled: 'true', llmProvider: 'assistant', llmModel: 'assistant' });
    });
    expect(toggle.getAttribute('aria-checked')).toBe('true');
  });

  it('rolls back and displays an inline popover error when saving a preference fails', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    fakes.call.mockImplementation(async (method: string) => {
      if (method === SETTINGS_GET_METHOD) {
        return { cleanupEnabled: 'true', llmProvider: 'assistant', llmModel: 'assistant' };
      }
      if (method === AVAILABLE_MODELS_METHOD) return SAMPLE_MODELS;
      if (method === SETTINGS_UPDATE_METHOD) throw new Error('network down');
      return {};
    });

    render(<MicButton />);
    fireEvent.click(screen.getByRole('button', { name: /text improvement settings/i }));
    const toggle = screen.getByRole('switch', { name: /improve dictated text/i });

    fireEvent.click(toggle);
    await waitFor(() => expect(toggle.getAttribute('aria-checked')).toBe('true'));
    expect(screen.getByRole('alert').textContent).toMatch(/could not update dictation setting/i);
    expect(warnSpy).toHaveBeenCalled();
    warnSpy.mockRestore();
  });

  it('retries AVAILABLE_MODELS_METHOD on popover reopen after an initial discovery failure', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    let attempts = 0;
    fakes.call.mockImplementation(async (method: string) => {
      if (method === SETTINGS_GET_METHOD) {
        return { cleanupEnabled: 'true', llmProvider: 'antigravity', llmModel: 'gemini-2.5-flash' };
      }
      if (method === AVAILABLE_MODELS_METHOD) {
        attempts++;
        if (attempts === 1) throw new Error('host busy');
        return SAMPLE_MODELS;
      }
      return {};
    });

    render(<MicButton />);
    const modeTrigger = screen.getByRole('button', { name: /text improvement settings/i });
    await waitFor(() => expect(modeTrigger.textContent).toContain('gemini-2.5-flash'));

    // First open fails -> shows error alert inside popover
    fireEvent.click(modeTrigger);
    expect((await screen.findByRole('alert')).textContent).toMatch(/could not load available models/i);
    expect(attempts).toBe(1);

    // Close and reopen -> automatically retries and loads models
    fireEvent.keyDown(document, { key: 'Escape' });
    fireEvent.click(modeTrigger);
    await waitFor(() => expect(attempts).toBe(2));
    await waitFor(() => expect(modeTrigger.textContent).toContain('Gemini 2.5 Flash'));
    expect(screen.queryByRole('alert')).toBeNull();
    warnSpy.mockRestore();
  });
});
