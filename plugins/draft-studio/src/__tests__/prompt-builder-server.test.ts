import { describe, expect, it, vi } from 'vitest';
import { formatEntryKindLabel } from '../app/historyFormatters.ts';
import { parseSavedDraft } from '../app/studioFormatters.ts';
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
import type { HistoryEntry } from '../shared/protocol.ts';
import { createInMemoryPluginDb } from './testPluginDb.ts';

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
