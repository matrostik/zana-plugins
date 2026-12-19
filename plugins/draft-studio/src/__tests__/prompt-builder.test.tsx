// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { DraftStudio, draftStorageKey } from '../app/DraftStudio.tsx';
import { resetSoundCueContext } from '../app/soundCues.ts';
import {
  HISTORY_LIST_METHOD,
  HISTORY_PROJECTS_METHOD,
  REPHRASE_METHOD,
  type HistoryEntry
} from '../shared/protocol.ts';

const fakes = vi.hoisted(() => ({
  updateText: vi.fn(),
  focus: vi.fn(),
  call: vi.fn(),
  toCompose: vi.fn(),
  toProject: vi.fn(),
  toPluginPanel: vi.fn(),
  toThread: vi.fn(),
  setPluginSettings: vi.fn(async () => undefined),
  settingsValues: { showInProjects: true, composerMicEnabled: true } as Record<string, unknown>
}));

vi.mock('@zana-ai/zcc-plugin-sdk/app', () => ({
  useComposer: () => ({ updateText: fakes.updateText, focus: fakes.focus }),
  useComposerView: () => ({ providerId: 'assistant', familyId: 'assistant' }),
  useRpc: () => ({ call: fakes.call }),
  useSettings: () => ({ values: fakes.settingsValues, loading: false }),
  setPluginSettings: fakes.setPluginSettings,
  useRealtime: vi.fn(),
  useZccNavigate: () => ({
    toCompose: fakes.toCompose,
    toProject: fakes.toProject,
    toPluginPanel: fakes.toPluginPanel,
    toThread: fakes.toThread
  })
}));

describe('DraftStudio AI prompt UI & History reload', () => {
  const storageMap = new Map<string, string>();
  const fakeLocalStorage = {
    getItem: (key: string) => storageMap.get(key) ?? null,
    setItem: (key: string, val: string) => { storageMap.set(key, val); },
    removeItem: (key: string) => { storageMap.delete(key); },
    clear: () => { storageMap.clear(); }
  };

  beforeEach(() => {
    storageMap.clear();
    fakes.settingsValues = { showInProjects: true, composerMicEnabled: true };
    Object.defineProperty(window, 'localStorage', { value: fakeLocalStorage, writable: true });
    Object.defineProperty(globalThis, 'localStorage', { value: fakeLocalStorage, writable: true });
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    storageMap.clear();
    resetSoundCueContext();
  });

  it('shows Prompt style chips, updates pipeline & CTA, sends promptStyle, and persists across reload', async () => {
    fakes.call.mockImplementation(async (method: string) => {
      if (method === REPHRASE_METHOD) {
        return { ok: true, text: '## Goal\nRefactor auth middleware.' };
      }
      if (method === 'draftStudio.status') {
        return { llmProvider: 'assistant', llmModel: 'assistant', sttProvider: 'system', sttKeyConfigured: true };
      }
      if (method === 'draftStudio.availableModels') {
        return [{ providerId: 'assistant', displayName: 'Zana Assistant', models: [{ id: 'assistant', label: 'Default' }] }];
      }
      return {};
    });

    const { unmount } = render(<DraftStudio projectId="proj-prompt" />);

    const transformGroup = screen.getByRole('radiogroup', { name: /^transform$/i });
    fireEvent.click(within(transformGroup).getByRole('radio', { name: /^Create an AI prompt/i }));

    const styleGroup = screen.getByRole('radiogroup', { name: /^prompt style$/i });
    expect(within(styleGroup).getAllByRole('radio')).toHaveLength(4);
    expect(within(styleGroup).getByRole('radio', { name: 'General' }).getAttribute('aria-checked')).toBe('true');

    fireEvent.click(within(styleGroup).getByRole('radio', { name: 'Coding / Agent' }));
    expect(screen.getByText(/Create an AI prompt · Coding \/ Agent/)).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/raw input text/i), {
      target: { value: 'refactor the auth middleware to support jwt rotation' }
    });
    fireEvent.click(screen.getByRole('button', { name: /create prompt/i }));

    expect(await screen.findByDisplayValue(/Refactor auth middleware\./)).toBeTruthy();
    expect(fakes.call).toHaveBeenCalledWith(REPHRASE_METHOD, expect.objectContaining({
      presetId: 'prompt',
      promptStyle: 'coding',
      tone: 'standard'
    }));

    const stored = JSON.parse(storageMap.get(draftStorageKey('proj-prompt')) ?? '{}');
    expect(stored.selectedPresetId).toBe('prompt');
    expect(stored.selectedPromptStyle).toBe('coding');

    unmount();
    render(<DraftStudio projectId="proj-prompt" />);
    const restoredStyles = screen.getByRole('radiogroup', { name: /^prompt style$/i });
    expect(within(restoredStyles).getByRole('radio', { name: 'Coding / Agent' }).getAttribute('aria-checked')).toBe('true');
  });

  it('uses a single Tab stop and arrow-key navigation for the Prompt style radio group', () => {
    fakes.call.mockResolvedValue({});
    render(<DraftStudio projectId="proj-kbd" />);

    const transformGroup = screen.getByRole('radiogroup', { name: /^transform$/i });
    fireEvent.click(within(transformGroup).getByRole('radio', { name: /^Create an AI prompt/i }));

    const styleGroup = screen.getByRole('radiogroup', { name: /^prompt style$/i });
    const [general, coding, structured, concise] = within(styleGroup).getAllByRole('radio') as HTMLButtonElement[];

    expect([general!.tabIndex, coding!.tabIndex, structured!.tabIndex, concise!.tabIndex]).toEqual([0, -1, -1, -1]);

    general!.focus();
    fireEvent.keyDown(general!, { key: 'ArrowRight' });
    expect(coding!.getAttribute('aria-checked')).toBe('true');
    expect(document.activeElement).toBe(coding);
    expect([general!.tabIndex, coding!.tabIndex, structured!.tabIndex, concise!.tabIndex]).toEqual([-1, 0, -1, -1]);

    fireEvent.keyDown(coding!, { key: 'End' });
    expect(concise!.getAttribute('aria-checked')).toBe('true');
    expect(document.activeElement).toBe(concise);

    fireEvent.keyDown(concise!, { key: 'ArrowRight' });
    expect(general!.getAttribute('aria-checked')).toBe('true');
    expect(document.activeElement).toBe(general);

    fireEvent.keyDown(general!, { key: 'ArrowLeft' });
    expect(concise!.getAttribute('aria-checked')).toBe('true');
    expect(document.activeElement).toBe(concise);

    fireEvent.keyDown(concise!, { key: 'Home' });
    expect(general!.getAttribute('aria-checked')).toBe('true');
    expect(document.activeElement).toBe(general);
  });

  it('restores presetId=prompt and exact promptStyle when loading a prompt entry from History', async () => {
    const promptHistoryEntry: HistoryEntry = {
      id: 'hist-prompt-1',
      kind: 'refinement',
      source: 'studio',
      createdAt: Date.now() - 10_000,
      projectId: 'proj-1',
      threadId: null,
      rawText: 'um make a structured extractor for receipts',
      outputText: '<objective>Extract receipt line items.</objective>',
      sttProvider: null,
      sttModel: null,
      llmProvider: 'assistant',
      llmModel: 'assistant',
      presetId: 'prompt',
      tone: 'standard',
      targetLanguage: null,
      promptStyle: 'structured',
      customPrompt: null,
      audioDurationMs: null,
      processingDurationMs: 280,
      refineNotice: null,
      starred: false
    };

    fakes.call.mockImplementation(async (method: string) => {
      if (method === HISTORY_LIST_METHOD) {
        return { entries: [promptHistoryEntry], total: 1, hasMore: false, historyEnabled: true, storageAvailable: true };
      }
      if (method === HISTORY_PROJECTS_METHOD) {
        return { projects: [{ id: 'proj-1', name: 'Workspace' }] };
      }
      return {};
    });

    render(<DraftStudio />);
    fireEvent.click(screen.getByRole('tab', { name: 'History' }));
    expect((await screen.findAllByText('AI prompt · Structured (XML)')).length).toBeGreaterThanOrEqual(1);

    fireEvent.click(await screen.findByRole('button', { name: 'Load into Studio' }));

    expect((await screen.findByLabelText(/raw input text/i) as HTMLTextAreaElement).value).toBe('um make a structured extractor for receipts');
    expect(screen.getByDisplayValue('<objective>Extract receipt line items.</objective>')).toBeTruthy();
    const styleGroup = screen.getByRole('radiogroup', { name: /^prompt style$/i });
    expect(within(styleGroup).getByRole('radio', { name: 'Structured (XML)' }).getAttribute('aria-checked')).toBe('true');
  });
});
