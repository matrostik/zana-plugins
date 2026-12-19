// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { DraftStudio, draftStorageKey } from '../app/DraftStudio.tsx';
import { formatEntryKindLabel } from '../app/historyFormatters.ts';
import { parseSavedDraft } from '../app/studioFormatters.ts';
import { resetSoundCueContext } from '../app/soundCues.ts';
import { rephraseHandler } from '../server/handlers.ts';
import { recordRefinementHistory } from '../server/historyHandlers.ts';
import { createHistoryStore } from '../server/historyStore.ts';
import { buildSystemPrompt } from '../server/llm/prompts.ts';
import {
  ANTHROPIC_MESSAGES_URL,
  OPENAI_CHAT_URL,
  REASONING_TOKEN_HEADROOM,
  REFINE_MAX_OUTPUT_TOKENS,
  STRUCTURED_REFINE_MAX_OUTPUT_TOKENS
} from '../server/llm/providers.ts';
import { runRephrase, type PipelineLogger } from '../server/pipeline.ts';
import { normalizeSettings, type DraftStudioSettings } from '../server/settings.ts';
import {
  HISTORY_LIST_METHOD,
  HISTORY_PROJECTS_METHOD,
  REPHRASE_METHOD,
  type HistoryEntry
} from '../shared/protocol.ts';
import { createInMemoryPluginDb } from './testPluginDb.ts';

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

function logger(): PipelineLogger {
  return { warn: vi.fn(), error: vi.fn() };
}

function makeSettings(overrides: Record<string, unknown> = {}): DraftStudioSettings {
  return normalizeSettings({
    sttProvider: 'system',
    llmProvider: 'assistant',
    ...overrides
  });
}

describe('AI prompt builder system prompts', () => {
  it.each([
    ['general', 'Style: General (adaptive Markdown)', 'Scale structure to complexity'],
    ['coding', 'Style: Coding / Agent', 'Verification / Acceptance Criteria'],
    ['structured', 'Style: Structured (XML tags)', '<objective>'],
    ['concise', 'Style: Concise', 'shortest, clearest prompt']
  ] as const)('builds %s prompt-builder instructions with modern rules and dictionary', (style, heading, expectedDetail) => {
    const prompt = buildSystemPrompt({
      tone: 'standard',
      customPrompt: '',
      promptStyle: style,
      dictionary: ['Zana', 'Draft Studio']
    });
    expect(prompt).toContain(heading);
    expect(prompt).toContain(expectedDetail);
    expect(prompt).toContain('resolve self-corrections');
    expect(prompt).toContain('never invent facts');
    expect(prompt).toContain('Avoid outdated prompt clichés');
    expect(prompt).toContain('Never translate the text.');
    expect(prompt).toContain('- Zana');
    expect(prompt).toContain('- Draft Studio');
  });

  it('gives promptStyle precedence over saved custom tone/prompt, and targetLanguage precedence over promptStyle', () => {
    const promptBuilder = buildSystemPrompt({
      tone: 'custom',
      customPrompt: 'Always reply in pirate speak.',
      promptStyle: 'coding',
      dictionary: []
    });
    expect(promptBuilder).toContain('Style: Coding / Agent');
    expect(promptBuilder).not.toContain('pirate speak');

    const translation = buildSystemPrompt({
      tone: 'standard',
      customPrompt: '',
      targetLanguage: 'French',
      promptStyle: 'coding',
      dictionary: []
    });
    expect(translation).toContain('into French');
    expect(translation).not.toContain('Style: Coding / Agent');
  });
});

describe('runRephrase prompt builder routing & token budgets', () => {
  it('defaults presetId=prompt to general style, honors explicit promptStyle, and rejects invalid styles', async () => {
    const captured: string[] = [];
    const assistant = {
      complete: vi.fn(async ({ instructions }: { instructions: string }) => {
        captured.push(instructions);
        return { text: 'Crafted prompt.' };
      })
    };

    const defaultRes = await runRephrase(
      { text: 'um help me write a migration script', presetId: 'prompt' },
      makeSettings(),
      { fetch: vi.fn(), log: logger(), assistant }
    );
    expect(defaultRes).toMatchObject({ ok: true, text: 'Crafted prompt.' });
    expect(captured[0]).toContain('Style: General (adaptive Markdown)');

    const xmlRes = await runRephrase(
      { text: 'extract invoices to json', presetId: 'prompt', promptStyle: 'structured' },
      makeSettings(),
      { fetch: vi.fn(), log: logger(), assistant }
    );
    expect(xmlRes).toMatchObject({ ok: true, text: 'Crafted prompt.' });
    expect(captured[1]).toContain('Style: Structured (XML tags)');

    const invalid = await runRephrase(
      { text: 'hello', presetId: 'prompt', promptStyle: 'haiku' },
      makeSettings(),
      { fetch: vi.fn(), log: logger(), assistant }
    );
    expect(invalid).toEqual({ ok: false, code: 'INVALID_REQUEST', message: 'Unsupported prompt style.' });
  });

  it('applies higher structured output token budget for prompt and spec transforms across direct providers', async () => {
    const capturedBodies: Array<{ url: string; body: Record<string, unknown> }> = [];
    const fetchImpl = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
      const url = String(input);
      capturedBodies.push({ url, body: JSON.parse(String(init?.body)) as Record<string, unknown> });
      if (url.startsWith(OPENAI_CHAT_URL)) {
        return Response.json({ choices: [{ message: { content: 'Prompt text.' } }] });
      }
      if (url.startsWith(ANTHROPIC_MESSAGES_URL)) {
        return Response.json({ content: [{ type: 'text', text: 'Prompt text.' }] });
      }
      return Response.json({ candidates: [{ content: { parts: [{ text: 'Prompt text.' }] } }] });
    });

    await runRephrase(
      { text: 'draft', presetId: 'prompt', promptStyle: 'coding' },
      makeSettings({ llmProvider: 'openai', llmModel: 'gpt-4.1-mini', openaiApiKey: 'sk-test' }),
      { fetch: fetchImpl as never, log: logger() }
    );
    expect(capturedBodies[0]!.body.max_completion_tokens).toBe(STRUCTURED_REFINE_MAX_OUTPUT_TOKENS);

    await runRephrase(
      { text: 'draft', presetId: 'improve', tone: 'standard' },
      makeSettings({ llmProvider: 'openai', llmModel: 'gpt-4.1-mini', openaiApiKey: 'sk-test' }),
      { fetch: fetchImpl as never, log: logger() }
    );
    expect(capturedBodies[1]!.body.max_completion_tokens).toBe(REFINE_MAX_OUTPUT_TOKENS);

    await runRephrase(
      { text: 'draft', presetId: 'spec', instruction: 'Create a spec.' },
      makeSettings({ llmProvider: 'anthropic', anthropicApiKey: 'ak-test' }),
      { fetch: fetchImpl as never, log: logger() }
    );
    expect(capturedBodies[2]!.body.max_tokens).toBe(STRUCTURED_REFINE_MAX_OUTPUT_TOKENS);

    await runRephrase(
      { text: 'draft', presetId: 'prompt', promptStyle: 'structured' },
      makeSettings({ llmProvider: 'google', googleApiKey: 'gk-test' }),
      { fetch: fetchImpl as never, log: logger() }
    );
    expect((capturedBodies[3]!.body.generationConfig as { maxOutputTokens: number }).maxOutputTokens).toBe(
      STRUCTURED_REFINE_MAX_OUTPUT_TOKENS + REASONING_TOKEN_HEADROOM
    );
  });
});

describe('AI prompt history persistence & labels', () => {
  it('stores promptStyle in history, coalesces dictation -> prompt refinement, and formats badges', () => {
    const db = createInMemoryPluginDb();
    let seq = 0;
    const store = createHistoryStore(db, {
      createId: () => `hist-${++seq}`,
      now: () => 1_700_000_000_000
    });

    const dictated = store.record({
      kind: 'dictation',
      source: 'studio',
      rawText: 'um build a dark mode toggle',
      outputText: 'um build a dark mode toggle',
      sttProvider: 'system'
    });

    const savedId = recordRefinementHistory(
      {
        text: 'um build a dark mode toggle',
        presetId: 'prompt',
        promptStyle: 'coding',
        tone: 'standard',
        historyEntryId: dictated.id
      },
      {
        ok: true,
        rawText: 'um build a dark mode toggle',
        text: '## Goal\nImplement a dark mode toggle.',
        llmProvider: 'assistant',
        llmModel: 'assistant',
        durationMs: 320
      },
      makeSettings({ historyEnabled: true }),
      { historyStore: store, log: logger() }
    );

    expect(savedId).toBe(dictated.id);
    const updated = store.getById(dictated.id)!;
    expect(updated).toMatchObject({
      kind: 'dictation_cleanup',
      presetId: 'prompt',
      promptStyle: 'coding'
    });
    expect(formatEntryKindLabel(updated)).toBe('Dictation + AI prompt · Coding / Agent');

    const standalone: HistoryEntry = {
      ...updated,
      kind: 'refinement',
      sttProvider: null,
      promptStyle: 'structured'
    };
    expect(formatEntryKindLabel(standalone)).toBe('AI prompt · Structured (XML)');
    expect(formatEntryKindLabel({ ...standalone, promptStyle: null })).toBe('AI prompt');
  });

  it('records the effective transform in history when request options override presetId', async () => {
    const db = createInMemoryPluginDb();
    let seq = 0;
    const store = createHistoryStore(db, {
      createId: () => `eff-${++seq}`,
      now: () => 1_700_000_000_000
    });
    const capturedInstructions: string[] = [];
    const assistant = {
      complete: vi.fn(async ({ instructions }: { instructions: string }) => {
        capturedInstructions.push(instructions);
        return { text: 'Transformed output.' };
      })
    };
    const handlerDeps = {
      readSettings: async () => ({ llmProvider: 'assistant', historyEnabled: true }),
      fetch: vi.fn() as never,
      log: logger(),
      assistant,
      historyStore: store
    };

    // presetId='spec' + promptStyle='coding' runs the prompt builder and stores presetId='prompt'
    const promptRes = await rephraseHandler(
      { text: 'write a migration', presetId: 'spec', promptStyle: 'coding' },
      handlerDeps
    );
    expect(promptRes).toMatchObject({ ok: true, historyEntryId: 'eff-1' });
    expect(capturedInstructions[0]).toContain('Style: Coding / Agent');
    expect(store.getById('eff-1')).toMatchObject({
      presetId: 'prompt',
      promptStyle: 'coding',
      targetLanguage: null
    });

    // presetId='spec' + targetLanguage='Spanish' + promptStyle='coding' runs translation and stores presetId='translate'
    const translateRes = await rephraseHandler(
      { text: 'hello world', presetId: 'spec', targetLanguage: 'Spanish', promptStyle: 'coding' },
      handlerDeps
    );
    expect(translateRes).toMatchObject({ ok: true, historyEntryId: 'eff-2' });
    expect(capturedInstructions[1]).toContain('into Spanish');
    expect(store.getById('eff-2')).toMatchObject({
      presetId: 'translate',
      targetLanguage: 'es',
      promptStyle: null
    });
  });

  it('persists and validates selectedPromptStyle in parseSavedDraft', () => {
    const valid = parseSavedDraft(JSON.stringify({
      selectedPresetId: 'prompt',
      selectedPromptStyle: 'structured'
    }));
    expect(valid.selectedPresetId).toBe('prompt');
    expect(valid.selectedPromptStyle).toBe('structured');

    const invalid = parseSavedDraft(JSON.stringify({
      selectedPresetId: 'prompt',
      selectedPromptStyle: 'unknown-style'
    }));
    expect(invalid.selectedPresetId).toBe('prompt');
    expect(invalid.selectedPromptStyle).toBe('general');
  });
});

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
