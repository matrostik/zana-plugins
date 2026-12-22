import { describe, expect, it, vi } from 'vitest';
import { PREFERENCES_CHANGED_EVENT, SETTINGS_UPDATE_METHOD } from '../shared/protocol.ts';
import { statusFromSettings, transcribeHandler, rephraseHandler } from '../server/handlers.ts';
import { executeRephrase, runDictation } from '../server/pipeline.ts';
import { normalizeSettings } from '../server/settings.ts';
import { createSettingsStore } from '../server/settingsStore.ts';
import registerDraftStudio from '../../server.ts';

function fakeLog() {
  return { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() };
}

describe('cleanupEnabled server behavior', () => {
  it('normalizes cleanupEnabled separately from llmProvider while supporting legacy llmProvider="none"', () => {
    expect(normalizeSettings({}).cleanupEnabled).toBe(true);
    expect(normalizeSettings({ cleanupEnabled: 'false', llmProvider: 'openai', llmModel: 'gpt-5-nano' })).toMatchObject({
      cleanupEnabled: false,
      llmProvider: 'openai',
      llmModel: 'gpt-5-nano'
    });
    expect(normalizeSettings({ llmProvider: 'none' })).toMatchObject({
      cleanupEnabled: false,
      llmProvider: 'none'
    });
  });

  it('persists cleanupEnabled in settingsStore without erasing remembered llmProvider/llmModel', async () => {
    const map = new Map<string, unknown>();
    const kv = {
      get: async (k: string) => map.get(k),
      set: async (k: string, v: unknown) => {
        map.set(k, v);
      }
    };
    const store = createSettingsStore(kv, async () => ({}));
    await store.update({ llmProvider: 'antigravity', llmModel: 'gemini-2.5-flash', cleanupEnabled: 'true' });
    expect(await store.readPublic()).toMatchObject({
      cleanupEnabled: 'true',
      llmProvider: 'antigravity',
      llmModel: 'gemini-2.5-flash'
    });

    await store.update({ cleanupEnabled: 'false' });
    expect(await store.readPublic()).toMatchObject({
      cleanupEnabled: 'false',
      llmProvider: 'antigravity',
      llmModel: 'gemini-2.5-flash'
    });
  });

  it('skips LLM cleanup in runDictation when cleanupEnabled is false while executeRephrase still runs', async () => {
    const assistant = {
      complete: vi.fn(async () => ({ text: 'Refined output.' }))
    };
    const fetch = vi.fn(async () => Response.json({ text: 'raw spoken words' })) as unknown as typeof globalThis.fetch;
    const settings = normalizeSettings({
      sttProvider: 'system',
      cleanupEnabled: 'false',
      llmProvider: 'assistant',
      llmModel: 'assistant'
    });

    const dictation = await runDictation(
      { buffer: Buffer.from('audio'), mimeType: 'audio/webm', fileName: 'clip.webm' },
      settings,
      { fetch, log: fakeLog(), serverUrl: 'http://127.0.0.1:8780', assistant }
    );
    expect(dictation).toMatchObject({
      ok: true,
      status: 'ok',
      rawText: 'raw spoken words',
      text: 'raw spoken words',
      llmProvider: 'none',
      llmModel: null
    });
    expect(assistant.complete).not.toHaveBeenCalled();

    // Explicit Draft Studio rephrase still executes even when auto-cleanup is OFF
    const rephrase = await executeRephrase({ text: 'raw spoken words' }, settings, { fetch, log: fakeLog(), assistant });
    expect(rephrase.response).toMatchObject({
      ok: true,
      text: 'Refined output.',
      llmProvider: 'assistant'
    });
    expect(assistant.complete).toHaveBeenCalledTimes(1);
  });

  it('reports cleanupEnabled=false in statusFromSettings and skips cleanup in transcribeHandler while preserving rephraseHandler', async () => {
    expect(
      statusFromSettings({ cleanupEnabled: 'false', llmProvider: 'antigravity', llmModel: 'gemini-2.5-flash' })
    ).toMatchObject({
      cleanupEnabled: false,
      llmProvider: 'antigravity'
    });

    const assistant = { complete: vi.fn(async () => ({ text: 'Polished.' })) };
    const fetch = vi.fn(async () => Response.json({ text: 'plain transcript' })) as unknown as typeof globalThis.fetch;
    const readSettings = async () => ({
      sttProvider: 'system',
      cleanupEnabled: 'false',
      llmProvider: 'assistant',
      llmModel: 'assistant'
    });

    const transcribeRes = await transcribeHandler(
      { audio: Buffer.from('abc').toString('base64'), mimeType: 'audio/webm' },
      { readSettings, fetch, log: fakeLog(), serverUrl: 'http://127.0.0.1:8780', assistant }
    );
    expect(transcribeRes).toMatchObject({ ok: true, status: 'ok', text: 'plain transcript', llmProvider: 'none', llmModel: null });
    expect(assistant.complete).not.toHaveBeenCalled();

    const rephraseRes = await rephraseHandler(
      { text: 'draft' },
      { readSettings, fetch, log: fakeLog(), assistant }
    );
    expect(rephraseRes).toMatchObject({ ok: true, text: 'Polished.' });
    expect(assistant.complete).toHaveBeenCalledTimes(1);
  });

  it('publishes PREFERENCES_CHANGED_EVENT when SETTINGS_UPDATE_METHOD is called', async () => {
    const rpcHandlers = new Map<string, (input?: unknown) => Promise<unknown>>();
    const kvData = new Map<string, unknown>();
    const publish = vi.fn();

    await registerDraftStudio(
      {
        settings: {
          define: () => ({
            get: async () => ({}),
            onChange: () => () => undefined
          })
        },
        storage: {
          kv: {
            get: async (k: string) => kvData.get(k),
            set: async (k: string, v: unknown) => {
              kvData.set(k, v);
            }
          }
        },
        rpc: {
          method: (method: string, handler: (input?: unknown) => Promise<unknown>) => {
            rpcHandlers.set(method, handler);
          }
        },
        realtime: { publish },
        log: fakeLog(),
        ui: {},
        sdk: {}
      } as never,
      { localWhisper: null, historyStore: null, threadRunner: null }
    );

    const updateHandler = rpcHandlers.get(SETTINGS_UPDATE_METHOD);
    expect(updateHandler).toBeDefined();
    const updated = await updateHandler!({
      cleanupEnabled: 'false',
      llmProvider: 'antigravity',
      llmModel: 'gemini-2.5-flash'
    });
    expect(updated).toMatchObject({
      cleanupEnabled: 'false',
      llmProvider: 'antigravity',
      llmModel: 'gemini-2.5-flash'
    });
    expect(publish).toHaveBeenCalledWith(
      PREFERENCES_CHANGED_EVENT,
      expect.objectContaining({
        cleanupEnabled: 'false',
        llmProvider: 'antigravity',
        llmModel: 'gemini-2.5-flash'
      })
    );
  });
});
