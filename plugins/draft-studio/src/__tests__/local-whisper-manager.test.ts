import { mkdir, mkdtemp, rm, stat, truncate, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  findModel,
  LEGACY_RUNTIME_ARTIFACTS,
  selectRuntimeArtifact,
  type ModelArtifact,
  type RuntimeArtifact
} from '../server/localWhisper/artifacts.ts';
import { runtimeDirectory, serverExecutable } from '../server/localWhisper/install.ts';
import { LocalWhisperManager } from '../server/localWhisper/manager.ts';
import { modelPath } from '../server/localWhisper/models.ts';
import type { ServerStatus, StartOptions, WhisperServerProcess } from '../server/localWhisper/process.ts';
import { DraftStudioError } from '../server/errors.ts';

const TARGET = { platform: 'win32', arch: 'x64' };
const ARTIFACT = (selectRuntimeArtifact(TARGET) as { ok: true; artifact: RuntimeArtifact }).artifact;
const VULKAN_ARTIFACT = (selectRuntimeArtifact(TARGET, { accelerator: 'vulkan' }) as { ok: true; artifact: RuntimeArtifact }).artifact;
const LEGACY_WIN_CPU = LEGACY_RUNTIME_ARTIFACTS[0];
const base = findModel('base') as ModelArtifact;
const tiny = findModel('tiny') as ModelArtifact;

/** Stands in for WhisperServerProcess. `failModels` and `failExecutables` simulate startup failures. */
class FakeProcess {
  status: ServerStatus = { state: 'stopped' };
  starts: string[] = [];
  startedExecutables: string[] = [];
  failModels = new Set<string>();
  failExecutables = new Map<string, string>();
  delayMs = 0;
  stopDelayMs = 0;
  async start(options: StartOptions): Promise<string> {
    this.starts.push(options.modelId);
    this.startedExecutables.push(options.executable);
    this.status = { state: 'starting', modelId: options.modelId };
    if (this.delayMs) await new Promise((resolve) => setTimeout(resolve, this.delayMs));
    const failKind = this.failExecutables.get(options.executable);
    if (failKind) {
      this.status = { state: 'stopped' };
      throw new DraftStudioError('LOCAL_RUNTIME_FAILED', `Failed (${failKind})`, { detail: `Local Whisper startup failed (kind=${failKind})` });
    }
    if (this.failModels.has(options.modelId)) {
      this.status = { state: 'stopped' };
      throw new DraftStudioError('LOCAL_RUNTIME_FAILED', "The selected model couldn't be loaded.", { detail: 'kind=model' });
    }
    const baseUrl = `http://127.0.0.1:4${this.starts.length.toString().padStart(4, '0')}`;
    this.status = { state: 'running', modelId: options.modelId, baseUrl };
    return baseUrl;
  }
  stop = vi.fn(async () => {
    if (this.stopDelayMs) await new Promise((resolve) => setTimeout(resolve, this.stopDelayMs));
    this.status = { state: 'stopped' };
  });
}

let root: string;
let fake: FakeProcess;
let kvValues: Map<string, unknown>;
const log = { warn: vi.fn(), error: vi.fn() };
const kv = {
  get: async <T,>(key: string) => kvValues.get(key) as T | undefined,
  set: async (key: string, value: unknown) => void kvValues.set(key, value)
};

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'ds-manager-'));
  fake = new FakeProcess();
  kvValues = new Map();
  log.warn.mockClear();
});
afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

async function placeRuntime(artifact: RuntimeArtifact = ARTIFACT) {
  const executable = serverExecutable(root, artifact);
  await mkdir(dirname(executable), { recursive: true });
  await writeFile(executable, 'server');
  await writeFile(join(runtimeDirectory(root, artifact), 'installed.json'), JSON.stringify({ sha256: artifact.sha256 }));
  return executable;
}

async function placeModel(model: ModelArtifact) {
  const path = modelPath(root, model);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, '');
  await truncate(path, model.size);
}

async function manager(target = TARGET, fetchImpl?: typeof fetch, extra: { idleUnloadMs?: number } = {}) {
  const instance = new LocalWhisperManager({ root, target, process: fake as unknown as WhisperServerProcess, kv, log, fetch: fetchImpl, ...extra });
  await instance.init();
  return instance;
}

const until = async (check: () => boolean) => {
  for (let i = 0; i < 200 && !check(); i += 1) await new Promise((resolve) => setTimeout(resolve, 5));
};

describe('LocalWhisperManager state', () => {
  it('starts empty on a fresh machine with accelerator metadata', async () => {
    const state = (await manager()).getState();
    expect(state).toMatchObject({
      platform: { supported: true },
      runtime: { status: 'not-installed', version: '0.0.12', accelerator: 'cpu', availableAccelerators: ['cpu', 'vulkan'] },
      server: { state: 'stopped' },
      activeModelId: null,
      lastError: null
    });
    expect(state.models.find((m) => m.id === 'base')).toMatchObject({ status: 'available', recommended: true, sizeBytes: base.size });
  });

  it('reports Metal acceleration on macOS arm64', async () => {
    const state = (await manager({ platform: 'darwin', arch: 'arm64' })).getState();
    expect(state).toMatchObject({
      platform: { supported: true },
      runtime: { status: 'not-installed', version: '0.0.12', accelerator: 'metal', availableAccelerators: ['metal'] }
    });
  });

  it('restores the installed runtime, models, and saved active model', async () => {
    await placeRuntime();
    await placeModel(base);
    kvValues.set('localWhisper.activeModel', 'base');
    const state = (await manager()).getState();
    expect(state.runtime.status).toBe('installed');
    expect(state.runtime.updateAvailable).toBeUndefined();
    expect(state.activeModelId).toBe('base');
    expect(state.models.find((m) => m.id === 'base')?.status).toBe('installed');
  });

  it('keeps an existing v1.9.5 Windows x64 CPU runtime usable and allows upgrading to the pinned runtime', async () => {
    const legacyExe = await placeRuntime(LEGACY_WIN_CPU);
    await placeModel(base);
    kvValues.set('localWhisper.activeModel', 'base');
    const hanging = vi.fn(
      (_url: string, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => init?.signal?.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' }))))
    );
    const instance = await manager(TARGET, hanging as unknown as typeof fetch);
    expect(instance.getState().runtime).toMatchObject({ status: 'installed', version: 'v1.9.5', accelerator: 'cpu', updateAvailable: true });
    await instance.resolveBaseUrl();
    expect(fake.startedExecutables).toEqual([legacyExe]);

    // Triggering installRuntime starts downloading the replacement instead of returning early.
    const upgrading = instance.installRuntime();
    expect(upgrading.runtime.status).toBe('installing');
    await until(() => hanging.mock.calls.length > 0);
    expect(hanging).toHaveBeenCalledTimes(1);
    instance.cancelRuntimeInstall();
    await until(() => instance.getState().runtime.status === 'installed');
    // Legacy runtime remains usable and intact on disk after cancellation.
    expect(instance.getState().runtime).toMatchObject({ status: 'installed', version: 'v1.9.5', updateAvailable: true });
    expect((await stat(runtimeDirectory(root, LEGACY_WIN_CPU))).isDirectory()).toBe(true);
  });

  it('commits a legacy upgrade even when the transcription queue is full and removes legacy files only after stopping the old server', async () => {
    const legacyExe = await placeRuntime(LEGACY_WIN_CPU);
    await placeModel(base);
    kvValues.set('localWhisper.activeModel', 'base');
    const instance = await manager();
    await instance.resolveBaseUrl();
    expect(fake.startedExecutables).toEqual([legacyExe]);

    // Fill the transcription queue to capacity (3 pending) while the legacy server is active.
    let releaseFirst!: () => void;
    const q1 = instance.queue.run(() => new Promise<void>((resolve) => (releaseFirst = resolve)));
    const q2 = instance.queue.run(async () => undefined);
    const q3 = instance.queue.run(async () => undefined);
    expect(instance.queue.size).toBe(3);

    // Pre-stage the verified replacement so installRuntime resolves immediately and waits on runMaintenance.
    const newExe = await placeRuntime(ARTIFACT);
    instance.installRuntime();
    await new Promise((resolve) => setTimeout(resolve, 15));

    // Legacy server is still running and legacy directory still exists while queued dictations are active.
    expect(fake.stop).not.toHaveBeenCalled();
    expect((await stat(runtimeDirectory(root, LEGACY_WIN_CPU))).isDirectory()).toBe(true);

    releaseFirst();
    await Promise.all([q1, q2, q3]);
    await until(() => instance.getState().runtime.updateAvailable === undefined && instance.getState().runtime.status === 'installed');

    // Old server was stopped, replacement committed without queue-full error, and legacy folder was cleaned up.
    expect(fake.stop).toHaveBeenCalledTimes(1);
    expect(instance.getState().lastError).toBeNull();
    expect(instance.getState().runtime).toMatchObject({ status: 'installed', version: ARTIFACT.version });
    await expect(stat(runtimeDirectory(root, LEGACY_WIN_CPU))).rejects.toMatchObject({ code: 'ENOENT' });

    await instance.resolveBaseUrl();
    expect(fake.startedExecutables).toEqual([legacyExe, newExe]);
  });

  it('ignores installRuntime calls while an accelerator switch is in progress', async () => {
    await placeRuntime(LEGACY_WIN_CPU);
    await placeRuntime(VULKAN_ARTIFACT);
    await placeModel(base);
    const fetchSpy = vi.fn();
    const instance = await manager(TARGET, fetchSpy as unknown as typeof fetch);
    await instance.selectModel('base');
    fake.stopDelayMs = 40;

    const switching = instance.setAccelerator('vulkan');
    const midSwitchState = instance.installRuntime();
    expect(midSwitchState.runtime.status).not.toBe('installing');
    await switching;
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(instance.getState().runtime).toMatchObject({ status: 'installed', accelerator: 'vulkan' });
  });

  it('ignores a saved active model that is no longer installed', async () => {
    kvValues.set('localWhisper.activeModel', 'small');
    expect((await manager()).getState().activeModelId).toBeNull();
  });

  it('reports unsupported platforms and refuses to install there', async () => {
    const instance = await manager({ platform: 'freebsd', arch: 'x64' });
    expect(instance.getState().platform).toEqual({ supported: false, message: expect.stringContaining('freebsd x64') });
    expect(() => instance.installRuntime()).toThrow(expect.objectContaining({ code: 'LOCAL_RUNTIME_FAILED' }));
    expect(() => instance.downloadModel('base')).toThrow(expect.objectContaining({ code: 'LOCAL_RUNTIME_FAILED' }));
  });
});

describe('LocalWhisperManager downloads', () => {
  it('shows a failed model download as an error and returns the model to available', async () => {
    const wrongBytes = vi.fn(async () => new Response('not the model'));
    const instance = await manager(TARGET, wrongBytes as unknown as typeof fetch);
    expect(instance.downloadModel('tiny').models.find((m) => m.id === 'tiny')?.status).toBe('downloading');
    await until(() => instance.getState().lastError !== null);
    expect(instance.getState().lastError).toMatchObject({ operation: 'download-model', code: 'DOWNLOAD_INTEGRITY' });
    expect(instance.getState().models.find((m) => m.id === 'tiny')?.status).toBe('available');
    expect(log.warn).toHaveBeenCalledWith(expect.stringContaining('download-model failed'));
  });

  it('cancels a download without reporting an error', async () => {
    const hanging = vi.fn(
      (_url: string, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => init?.signal?.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' }))))
    );
    const instance = await manager(TARGET, hanging as unknown as typeof fetch);
    instance.downloadModel('tiny');
    await until(() => hanging.mock.calls.length > 0);
    instance.cancelModelDownload('tiny');
    await until(() => instance.getState().models.find((m) => m.id === 'tiny')?.status === 'available');
    expect(instance.getState().lastError).toBeNull();
  });

  it('does not start a second download of the same model', async () => {
    const hanging = vi.fn(() => new Promise<Response>(() => undefined));
    const instance = await manager(TARGET, hanging as unknown as typeof fetch);
    instance.downloadModel('tiny');
    instance.downloadModel('tiny');
    await until(() => hanging.mock.calls.length > 0);
    expect(hanging).toHaveBeenCalledTimes(1);
  });

  it('rejects unknown model ids', async () => {
    const instance = await manager();
    expect(() => instance.downloadModel('../../etc/passwd')).toThrow('Unknown Local Whisper model.');
  });
});

describe('LocalWhisperManager models, acceleration, and server', () => {
  it('activates a model only after it loads, and saves the choice', async () => {
    await placeRuntime();
    await placeModel(base);
    const instance = await manager();
    const state = await instance.selectModel('base');
    expect(state).toMatchObject({ activeModelId: 'base', server: { state: 'running', modelId: 'base' } });
    expect(kvValues.get('localWhisper.activeModel')).toBe('base');
  });

  it('switches to Vulkan when installed and falls back to CPU on GPU errors when CPU is installed', async () => {
    const cpuExe = await placeRuntime(ARTIFACT);
    const vulkanExe = await placeRuntime(VULKAN_ARTIFACT);
    await placeModel(base);
    const instance = await manager();
    const switched = await instance.setAccelerator('vulkan');
    expect(switched.runtime).toMatchObject({ status: 'installed', accelerator: 'vulkan' });
    expect(kvValues.get('localWhisper.accelerator')).toBe('vulkan');

    fake.failExecutables.set(vulkanExe, 'gpu');
    const state = await instance.selectModel('base');
    expect(state).toMatchObject({ activeModelId: 'base', runtime: { accelerator: 'cpu' }, server: { state: 'running', modelId: 'base' } });
    expect(fake.startedExecutables).toEqual([vulkanExe, cpuExe]);
    expect(kvValues.get('localWhisper.accelerator')).toBe('cpu');
  });

  it('preserves the working CPU runtime if switching to an uninstalled Vulkan runtime fails or is cancelled', async () => {
    await placeRuntime(ARTIFACT);
    await placeModel(base);
    const wrongBytes = vi.fn(async () => new Response('corrupt-vulkan-zip'));
    const instance = await manager(TARGET, wrongBytes as unknown as typeof fetch);
    await instance.selectModel('base');

    const switching = await instance.setAccelerator('vulkan');
    // Still on CPU while Vulkan downloads; server keeps running and kv is not overwritten yet.
    expect(switching.runtime).toMatchObject({ status: 'installing', accelerator: 'cpu' });
    expect(kvValues.get('localWhisper.accelerator')).toBeUndefined();
    expect(instance.getState().server.state).toBe('running');

    await until(() => instance.getState().runtime.status === 'installed');
    expect(instance.getState().runtime).toMatchObject({ status: 'installed', accelerator: 'cpu' });
    expect(instance.getState().lastError).toMatchObject({ operation: 'install-runtime', code: 'DOWNLOAD_INTEGRITY' });
    expect(kvValues.get('localWhisper.accelerator')).toBeUndefined();
    await expect(instance.resolveBaseUrl()).resolves.toMatch(/^http:\/\/127\.0\.0\.1:/);
  });

  it('does not overwrite Vulkan selection when CPU runtime is not installed or when failure is a timeout', async () => {
    const vulkanExe = await placeRuntime(VULKAN_ARTIFACT);
    await placeModel(base);
    kvValues.set('localWhisper.accelerator', 'vulkan');
    const instance = await manager();

    // GPU error with no CPU runtime installed must keep Vulkan selected instead of switching to not-installed CPU.
    fake.failExecutables.set(vulkanExe, 'gpu');
    await expect(instance.selectModel('base')).rejects.toMatchObject({ code: 'LOCAL_RUNTIME_FAILED' });
    expect(instance.getState().runtime).toMatchObject({ status: 'installed', accelerator: 'vulkan' });
    expect(kvValues.get('localWhisper.accelerator')).toBe('vulkan');

    // Even once CPU is installed, a timeout must not silently abandon Vulkan.
    await placeRuntime(ARTIFACT);
    fake.failExecutables.set(vulkanExe, 'timeout');
    await expect(instance.selectModel('base')).rejects.toMatchObject({ code: 'LOCAL_RUNTIME_FAILED' });
    expect(instance.getState().runtime).toMatchObject({ status: 'installed', accelerator: 'vulkan' });
    expect(kvValues.get('localWhisper.accelerator')).toBe('vulkan');
  });

  it('keeps Vulkan selected if CPU fallback start also fails', async () => {
    const cpuExe = await placeRuntime(ARTIFACT);
    const vulkanExe = await placeRuntime(VULKAN_ARTIFACT);
    await placeModel(base);
    kvValues.set('localWhisper.accelerator', 'vulkan');
    const instance = await manager();

    fake.failExecutables.set(vulkanExe, 'gpu');
    fake.failExecutables.set(cpuExe, 'exit');
    await expect(instance.selectModel('base')).rejects.toMatchObject({ code: 'LOCAL_RUNTIME_FAILED' });
    expect(instance.getState().runtime).toMatchObject({ status: 'installed', accelerator: 'vulkan' });
    expect(kvValues.get('localWhisper.accelerator')).toBe('vulkan');
  });

  it('refuses to switch acceleration while starting, transcribing, or installing a runtime', async () => {
    await placeRuntime(ARTIFACT);
    await placeRuntime(VULKAN_ARTIFACT);
    await placeModel(base);
    const instance = await manager();

    // While server startup is in flight
    fake.delayMs = 40;
    const startingPromise = instance.selectModel('base');
    await expect(instance.setAccelerator('vulkan')).rejects.toMatchObject({
      code: 'LOCAL_RUNTIME_FAILED',
      userMessage: expect.stringContaining('Wait for active transcriptions and startup')
    });
    await startingPromise;
    fake.delayMs = 0;

    // While a transcription is queued
    let releaseTask!: () => void;
    const activeTask = instance.queue.run(() => new Promise<void>((resolve) => (releaseTask = resolve)));
    await expect(instance.setAccelerator('vulkan')).rejects.toMatchObject({
      code: 'LOCAL_RUNTIME_FAILED',
      userMessage: expect.stringContaining('Wait for active transcriptions and startup')
    });
    releaseTask();
    await activeTask;

    // While a runtime download is in progress
    const hanging = vi.fn(
      (_url: string, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => init?.signal?.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' }))))
    );
    const freshRoot = await mkdtemp(join(tmpdir(), 'ds-manager-dl-'));
    try {
      const installing = new LocalWhisperManager({ root: freshRoot, target: TARGET, process: fake as unknown as WhisperServerProcess, kv, log, fetch: hanging as unknown as typeof fetch });
      await installing.init();
      installing.installRuntime();
      await until(() => hanging.mock.calls.length > 0);
      await expect(installing.setAccelerator('vulkan')).rejects.toMatchObject({
        code: 'LOCAL_RUNTIME_FAILED',
        userMessage: expect.stringContaining('current runtime install')
      });
      await installing.dispose();
    } finally {
      await rm(freshRoot, { recursive: true, force: true });
    }
  });

  it('rejects unavailable accelerators', async () => {
    const instance = await manager({ platform: 'darwin', arch: 'arm64' });
    await expect(instance.setAccelerator('vulkan')).rejects.toMatchObject({ code: 'LOCAL_RUNTIME_FAILED' });
  });

  it('keeps the previous model when the new one fails to load, and restarts it', async () => {
    await placeRuntime();
    await placeModel(base);
    await placeModel(tiny);
    const instance = await manager();
    await instance.selectModel('base');
    fake.failModels.add('tiny');
    await expect(instance.selectModel('tiny')).rejects.toMatchObject({ code: 'LOCAL_RUNTIME_FAILED' });
    expect(instance.getState()).toMatchObject({ activeModelId: 'base', server: { state: 'running', modelId: 'base' }, lastError: { operation: 'select-model' } });
    expect(fake.starts).toEqual(['base', 'tiny', 'base']);
    expect(kvValues.get('localWhisper.activeModel')).toBe('base');
  });

  it('refuses to select a model that is not downloaded', async () => {
    await placeRuntime();
    const instance = await manager();
    await expect(instance.selectModel('small')).rejects.toMatchObject({ userMessage: 'Download Small before using it.' });
    expect(fake.starts).toEqual([]);
  });

  it('refuses to remove the active model but removes others', async () => {
    await placeRuntime();
    await placeModel(base);
    await placeModel(tiny);
    const instance = await manager();
    await instance.selectModel('base');
    await expect(instance.removeModel('base')).rejects.toMatchObject({ code: 'LOCAL_RUNTIME_FAILED' });
    const state = await instance.removeModel('tiny');
    expect(state.models.find((m) => m.id === 'tiny')?.status).toBe('available');
  });

  it('starts the server on demand for transcription, once for concurrent requests', async () => {
    await placeRuntime();
    await placeModel(base);
    kvValues.set('localWhisper.activeModel', 'base');
    const instance = await manager();
    fake.delayMs = 20;
    const urls = await Promise.all([instance.resolveBaseUrl(), instance.resolveBaseUrl(), instance.resolveBaseUrl()]);
    expect(new Set(urls).size).toBe(1);
    expect(fake.starts).toEqual(['base']);
    await expect(instance.resolveBaseUrl()).resolves.toBe(urls[0]);
    expect(fake.starts).toEqual(['base']);
    expect(instance.modelLabel()).toBe('base');
  });

  it('unloads the server automatically after being idle and waits for in-flight shutdown before restarting', async () => {
    await placeRuntime();
    await placeModel(base);
    kvValues.set('localWhisper.activeModel', 'base');
    fake.stopDelayMs = 30;
    const instance = await manager(TARGET, undefined, { idleUnloadMs: 15 });
    const firstUrl = await instance.resolveBaseUrl();
    expect(instance.getState().server.state).toBe('running');

    // Wait until idle unload invokes stop(), while process.status is still 'running' during stopDelayMs.
    await until(() => fake.stop.mock.calls.length === 1);
    expect(fake.status.state).toBe('running');

    // A dictation arriving mid-shutdown must wait for stop() to finish and restart cleanly on a new server.
    const secondUrl = await instance.resolveBaseUrl();
    expect(secondUrl).not.toBe(firstUrl);
    expect(fake.starts).toEqual(['base', 'base']);
    await instance.dispose();
  });

  it('restarts after a crash when transcription needs it', async () => {
    await placeRuntime();
    await placeModel(base);
    kvValues.set('localWhisper.activeModel', 'base');
    const instance = await manager();
    await instance.resolveBaseUrl();
    fake.status = { state: 'crashed', modelId: 'base', exitCode: 134 };
    expect(instance.getState().server).toEqual({ state: 'crashed', modelId: 'base', exitCode: 134 });
    await instance.resolveBaseUrl();
    expect(fake.starts).toEqual(['base', 'base']);
  });

  it('explains that setup is unfinished when nothing is installed', async () => {
    const instance = await manager();
    await expect(instance.resolveBaseUrl()).rejects.toMatchObject({ code: 'STT_FAILED', userMessage: expect.stringContaining('Finish setup') });
  });

  it('stops its server on dispose', async () => {
    await placeRuntime();
    await placeModel(base);
    const instance = await manager();
    await instance.selectModel('base');
    await instance.dispose();
    expect(fake.stop).toHaveBeenCalled();
    expect(instance.getState().server.state).toBe('stopped');
  });
});
