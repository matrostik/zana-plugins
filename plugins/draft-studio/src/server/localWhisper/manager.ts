import { availableParallelism } from 'node:os';
import { join } from 'node:path';
import { DraftStudioError } from '../errors.ts';
import type { FetchLike } from '../http.ts';
import { TranscriptionQueue, type LocalWhisperEndpoint } from '../stt/localWhisper.ts';
import {
  availableRuntimeArtifacts,
  findModel,
  MODEL_CATALOG,
  selectRuntimeArtifact,
  WHISPER_CPP_VERSION,
  type RuntimeArtifact
} from './artifacts.ts';
import type { DownloadProgress } from './download.ts';
import { cleanupLegacyRuntimes, findUsableRuntime, installRuntime } from './install.ts';
import { cleanupInterruptedDownloads, installModel, listInstalledModels, modelPath, removeModel } from './models.ts';
import { WhisperServerProcess } from './process.ts';
import type { LocalWhisperModelView, LocalWhisperStateView } from '../../shared/protocol.ts';

const ACTIVE_MODEL_KEY = 'localWhisper.activeModel';
const ACCELERATOR_KEY = 'localWhisper.accelerator';
/** whisper.cpp's own default; more threads rarely help small models and starve the UI. */
const MAX_THREADS = 4;
/** Reclaim RAM/VRAM after 15 minutes without dictations; next dictation restarts transparently. */
export const DEFAULT_IDLE_UNLOAD_MS = 15 * 60_000;

/** Shared with the app so the settings page and server agree on the shape. */
export type ModelView = LocalWhisperModelView;
export type LocalWhisperState = LocalWhisperStateView;

export interface ManagerDeps {
  root: string;
  target: { platform: string; arch: string };
  fetch?: FetchLike;
  process?: WhisperServerProcess;
  kv?: { get<T>(key: string): Promise<T | undefined>; set(key: string, value: unknown): Promise<void> };
  log: { warn(message: string): void; error(message: string): void };
  allowUnverified?: boolean;
  /** Idle timeout before stopping the background server; set to 0 to disable. */
  idleUnloadMs?: number;
}

interface Download {
  controller: AbortController;
  progress: number;
}

/**
 * Owns Local Whisper on this machine: runtime install, model downloads, and the server
 * process. Long operations run in the background and are reported through `getState()`, so
 * RPC calls return immediately and the settings page polls for progress.
 */
export class LocalWhisperManager implements LocalWhisperEndpoint {
  readonly queue = new TranscriptionQueue();
  private readonly availableArtifacts: RuntimeArtifact[];
  private artifact: RuntimeArtifact | null;
  private installedArtifact: RuntimeArtifact | null = null;
  private readonly unsupportedMessage: string | null;
  private readonly process: WhisperServerProcess;
  private readonly idleUnloadMs: number;
  private executable: string | null = null;
  private runtimeDownload: Download | null = null;
  private runtimeInstallPromise: Promise<void> | null = null;
  private switchingPromise: Promise<void> | null = null;
  private stoppingPromise: Promise<void> | null = null;
  private readonly modelDownloads = new Map<string, Download>();
  private installedModels = new Set<string>();
  private activeModelId: string | null = null;
  private starting: { modelId: string; promise: Promise<string> } | null = null;
  private lastError: LocalWhisperState['lastError'] = null;
  private idleTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(private readonly deps: ManagerDeps) {
    this.availableArtifacts = availableRuntimeArtifacts(deps.target, { allowUnverified: deps.allowUnverified });
    const selection = selectRuntimeArtifact(deps.target, { allowUnverified: deps.allowUnverified });
    this.artifact = selection.ok ? selection.artifact : null;
    this.unsupportedMessage = selection.ok ? null : selection.message;
    this.process = deps.process ?? new WhisperServerProcess({ fetch: deps.fetch });
    this.idleUnloadMs = deps.idleUnloadMs ?? DEFAULT_IDLE_UNLOAD_MS;
  }

  /** Reads what is already installed. Call once at startup, before any other method. */
  async init(): Promise<void> {
    await cleanupInterruptedDownloads(this.deps.root).catch((error) => this.logFailure('cleanup', error));
    const savedAccelerator = await this.deps.kv?.get<string>(ACCELERATOR_KEY).catch(() => undefined);
    if (typeof savedAccelerator === 'string') {
      const preferred = this.availableArtifacts.find((entry) => entry.accelerator === savedAccelerator);
      if (preferred) this.artifact = preferred;
    }
    if (this.artifact) {
      const found = await findUsableRuntime(this.deps.root, this.artifact);
      this.executable = found?.executable ?? null;
      this.installedArtifact = found?.artifact ?? null;
    }
    this.installedModels = new Set(await listInstalledModels(this.deps.root));
    const saved = await this.deps.kv?.get<string>(ACTIVE_MODEL_KEY).catch(() => undefined);
    this.activeModelId = typeof saved === 'string' && this.installedModels.has(saved) ? saved : null;
  }

  getState(): LocalWhisperState {
    const status = this.process.status;
    return {
      platform: this.unsupportedMessage ? { supported: false, message: this.unsupportedMessage } : { supported: true },
      runtime: {
        status: this.runtimeDownload ? 'installing' : this.executable ? 'installed' : 'not-installed',
        version: this.installedArtifact?.version ?? this.artifact?.version ?? WHISPER_CPP_VERSION,
        requirements: this.installedArtifact?.requirements ?? this.artifact?.requirements ?? [],
        ...(this.artifact ? { accelerator: this.artifact.accelerator } : {}),
        ...(this.availableArtifacts.length > 0
          ? { availableAccelerators: this.availableArtifacts.map((entry) => entry.accelerator) }
          : {}),
        ...(this.isUsingLegacyRuntime() ? { updateAvailable: true } : {}),
        ...(this.runtimeDownload ? { progress: this.runtimeDownload.progress } : {})
      },
      server: {
        state: status.state,
        ...('modelId' in status ? { modelId: status.modelId } : {}),
        ...(status.state === 'crashed' ? { exitCode: status.exitCode } : {})
      },
      activeModelId: this.activeModelId,
      models: MODEL_CATALOG.map((model) => this.modelView(model.id)),
      lastError: this.lastError
    };
  }

  /** Starts the runtime download in the background (also allows upgrading a legacy runtime). */
  installRuntime(): LocalWhisperState {
    const artifact = this.requireArtifact();
    if (
      (this.executable && !this.isUsingLegacyRuntime()) ||
      this.runtimeDownload ||
      this.runtimeInstallPromise ||
      this.switchingPromise
    ) {
      return this.getState();
    }
    const replacingLegacy = this.isUsingLegacyRuntime();
    return this.startRuntimeDownload(artifact, async (executable, signal) => {
      if (this.artifact?.sha256 !== artifact.sha256) return;
      if (replacingLegacy) {
        await this.queue.runMaintenance(async () => {
          if (signal.aborted || this.artifact?.sha256 !== artifact.sha256) return;
          await this.commitArtifactSwitch(artifact, artifact, executable, false);
          await cleanupLegacyRuntimes(this.deps.root, artifact, (error) => this.logFailure('cleanup-legacy', error));
        });
      } else {
        this.executable = executable;
        this.installedArtifact = artifact;
        await cleanupLegacyRuntimes(this.deps.root, artifact, (error) => this.logFailure('cleanup-legacy', error));
      }
    });
  }

  cancelRuntimeInstall(): LocalWhisperState {
    this.runtimeDownload?.controller.abort();
    return this.getState();
  }

  /**
   * Switches the compute backend (for example CPU vs Vulkan GPU on Windows x64).
   * If the target runtime is not installed yet, it is downloaded first so a failed or
   * cancelled download never breaks an already-working backend.
   */
  async setAccelerator(accelerator: unknown): Promise<LocalWhisperState> {
    this.requireArtifact();
    const next = this.availableArtifacts.find((entry) => entry.accelerator === accelerator);
    if (!next) {
      throw new DraftStudioError('LOCAL_RUNTIME_FAILED', 'Selected acceleration mode is not available on this computer.');
    }
    if (this.artifact?.accelerator === next.accelerator) return this.getState();
    if (this.queue.size > 0 || this.starting !== null || this.process.status.state === 'starting' || this.switchingPromise !== null) {
      throw new DraftStudioError('LOCAL_RUNTIME_FAILED', 'Wait for active transcriptions and startup to finish before switching acceleration.');
    }
    if (this.runtimeDownload !== null || this.runtimeInstallPromise !== null) {
      throw new DraftStudioError('LOCAL_RUNTIME_FAILED', 'Cancel or wait for the current runtime install before switching acceleration.');
    }

    let needsInstall = false;
    const switchTask = (async () => {
      if (this.stoppingPromise) await this.stoppingPromise.catch(() => undefined);
      const found = await findUsableRuntime(this.deps.root, next);
      if (!found) {
        needsInstall = true;
        return;
      }
      this.clearIdleTimer();
      await this.stopProcess();
      this.artifact = next;
      this.installedArtifact = found.artifact;
      this.executable = found.executable;
      this.lastError = null;
      await this.deps.kv?.set(ACCELERATOR_KEY, next.accelerator).catch((error) => this.logFailure('save-accelerator', error));
    })();

    this.switchingPromise = switchTask;
    try {
      await switchTask;
    } finally {
      if (this.switchingPromise === switchTask) this.switchingPromise = null;
    }

    if (needsInstall) {
      return this.installAcceleratorRuntime(next);
    }
    return this.getState();
  }

  /** Starts a model download in the background. Different models may download at once. */
  downloadModel(id: unknown): LocalWhisperState {
    this.requireArtifact();
    const model = requireModel(id);
    if (this.installedModels.has(model.id) || this.modelDownloads.has(model.id)) return this.getState();
    const download = this.beginDownload();
    this.modelDownloads.set(model.id, download);
    void installModel({ model, root: this.deps.root, fetch: this.deps.fetch, signal: download.controller.signal, onProgress: track(download) })
      .then(() => this.installedModels.add(model.id))
      .catch((error) => this.recordFailure('download-model', error))
      .finally(() => this.modelDownloads.delete(model.id));
    return this.getState();
  }

  cancelModelDownload(id: unknown): LocalWhisperState {
    this.modelDownloads.get(requireModel(id).id)?.controller.abort();
    return this.getState();
  }

  async removeModel(id: unknown): Promise<LocalWhisperState> {
    const model = requireModel(id);
    await removeModel(this.deps.root, model, this.activeModelId);
    this.installedModels.delete(model.id);
    return this.getState();
  }

  /**
   * Loads `id` and makes it active only once the server is running with it. If it fails to
   * load, the previous model is restarted so dictation keeps working.
   */
  async selectModel(id: unknown): Promise<LocalWhisperState> {
    const model = requireModel(id);
    if (!this.installedModels.has(model.id)) {
      throw new DraftStudioError('LOCAL_RUNTIME_FAILED', `Download ${model.label} before using it.`);
    }
    const previous = this.activeModelId;
    try {
      await this.startWith(model.id);
    } catch (error) {
      this.recordFailure('select-model', error);
      if (previous && previous !== model.id) await this.startWith(previous).catch((restartError) => this.logFailure('restart-previous', restartError));
      throw error;
    }
    this.activeModelId = model.id;
    this.lastError = null;
    await this.deps.kv?.set(ACTIVE_MODEL_KEY, model.id).catch((error) => this.logFailure('save-active-model', error));
    return this.getState();
  }

  async startServer(): Promise<LocalWhisperState> {
    await this.resolveBaseUrl();
    this.lastError = null;
    return this.getState();
  }

  async stopServer(): Promise<LocalWhisperState> {
    this.clearIdleTimer();
    await this.stopProcess();
    return this.getState();
  }

  /** Endpoint for transcription: starts the server with the active model if it isn't running. */
  async resolveBaseUrl(): Promise<string> {
    if (this.switchingPromise) await this.switchingPromise.catch(() => undefined);
    if (this.stoppingPromise) await this.stoppingPromise.catch(() => undefined);
    const status = this.process.status;
    if (status.state === 'running' && status.modelId === this.activeModelId) {
      this.touchActivity();
      return status.baseUrl;
    }
    if (!this.executable || !this.activeModelId) {
      throw new DraftStudioError('STT_FAILED', "Local Whisper isn't set up yet. Finish setup in Draft Studio settings.");
    }
    return this.startWith(this.activeModelId);
  }

  modelLabel(): string {
    return this.activeModelId ?? 'none';
  }

  /** Resets the idle unload timer when the server is running. */
  touchActivity(): void {
    this.clearIdleTimer();
    if (this.idleUnloadMs <= 0 || this.process.status.state !== 'running') return;
    this.idleTimer = setTimeout(() => {
      this.idleTimer = null;
      if (this.process.status.state !== 'running') return;
      if (this.queue.size > 0) {
        this.touchActivity();
        return;
      }
      void this.stopProcess().catch((error) => this.logFailure('idle-unload', error));
    }, this.idleUnloadMs);
    this.idleTimer.unref?.();
  }

  /** Stops the owned server and cancels downloads. Called when the plugin unloads. */
  async dispose(): Promise<void> {
    this.clearIdleTimer();
    this.runtimeDownload?.controller.abort();
    for (const download of this.modelDownloads.values()) download.controller.abort();
    await this.stopProcess();
  }

  private isUsingLegacyRuntime(): boolean {
    return this.installedArtifact !== null && this.artifact !== null && this.installedArtifact.sha256 !== this.artifact.sha256;
  }

  /** Tracks any in-flight process stop so callers wait for shutdown instead of reusing a dying server. */
  private stopProcess(): Promise<void> {
    if (this.stoppingPromise) return this.stoppingPromise;
    const promise = this.process.stop().finally(() => {
      if (this.stoppingPromise === promise) this.stoppingPromise = null;
    });
    this.stoppingPromise = promise;
    return promise;
  }

  private startRuntimeDownload(
    targetArtifact: RuntimeArtifact,
    onInstalled: (executable: string, signal: AbortSignal) => Promise<void>
  ): LocalWhisperState {
    if (this.runtimeDownload || this.runtimeInstallPromise) return this.getState();
    const download = this.beginDownload();
    this.runtimeDownload = download;
    const runPromise = installRuntime({
      artifact: targetArtifact,
      root: this.deps.root,
      fetch: this.deps.fetch,
      signal: download.controller.signal,
      onProgress: track(download)
    })
      .then(async (executable) => {
        if (download.controller.signal.aborted) return;
        await onInstalled(executable, download.controller.signal);
      })
      .catch((error) => this.recordFailure('install-runtime', error))
      .finally(() => {
        if (this.runtimeDownload === download) this.runtimeDownload = null;
        if (this.runtimeInstallPromise === runPromise) this.runtimeInstallPromise = null;
      });
    this.runtimeInstallPromise = runPromise;
    return this.getState();
  }

  private installAcceleratorRuntime(next: RuntimeArtifact): LocalWhisperState {
    return this.startRuntimeDownload(next, async (executable, signal) => {
      await this.queue.runMaintenance(async () => {
        if (signal.aborted) return;
        await this.commitArtifactSwitch(next, next, executable, true);
        await cleanupLegacyRuntimes(this.deps.root, next, (error) => this.logFailure('cleanup-legacy', error));
      });
    });
  }

  private async commitArtifactSwitch(
    artifact: RuntimeArtifact,
    installedArtifact: RuntimeArtifact,
    executable: string,
    persistAccelerator: boolean
  ): Promise<void> {
    const commitTask = (async () => {
      if (this.starting) await this.starting.promise.catch(() => undefined);
      this.clearIdleTimer();
      await this.stopProcess();
      this.artifact = artifact;
      this.installedArtifact = installedArtifact;
      this.executable = executable;
      this.lastError = null;
      if (persistAccelerator) {
        await this.deps.kv?.set(ACCELERATOR_KEY, artifact.accelerator).catch((error) => this.logFailure('save-accelerator', error));
      }
    })();
    this.switchingPromise = commitTask;
    try {
      await commitTask;
    } finally {
      if (this.switchingPromise === commitTask) this.switchingPromise = null;
    }
  }

  /**
   * Concurrent callers for the same model share one start, so a burst of dictations launches
   * one server. A different model waits for the current start to settle, then starts.
   */
  private startWith(modelId: string): Promise<string> {
    if (this.switchingPromise) {
      return this.switchingPromise.catch(() => undefined).then(() => this.startWith(modelId));
    }
    if (this.stoppingPromise) {
      return this.stoppingPromise.catch(() => undefined).then(() => this.startWith(modelId));
    }
    if (this.starting?.modelId === modelId) return this.starting.promise;
    if (this.starting) return this.starting.promise.catch(() => undefined).then(() => this.startWith(modelId));
    const artifact = this.requireArtifact();
    const installedArtifact = this.installedArtifact ?? artifact;
    const model = requireModel(modelId);
    const executable = this.executable;
    if (!executable) return Promise.reject(new DraftStudioError('LOCAL_RUNTIME_FAILED', 'Install the Local Whisper runtime first.'));
    const promise = this.launchOrFallback(artifact, installedArtifact, executable, model, modelId).finally(() => {
      if (this.starting?.promise === promise) this.starting = null;
    });
    this.starting = { modelId, promise };
    return promise;
  }

  private async launchOrFallback(
    artifact: RuntimeArtifact,
    installedArtifact: RuntimeArtifact,
    executable: string,
    model: ReturnType<typeof requireModel>,
    modelId: string
  ): Promise<string> {
    const startOptions = {
      executable,
      modelPath: modelPath(this.deps.root, model),
      modelId,
      runDirectory: join(this.deps.root, 'run'),
      threads: Math.max(1, Math.min(MAX_THREADS, availableParallelism())),
      requirements: installedArtifact.requirements,
      platform: this.deps.target.platform
    };
    try {
      const baseUrl = await this.process.start(startOptions);
      this.touchActivity();
      return baseUrl;
    } catch (error) {
      if (artifact.accelerator === 'vulkan' && shouldFallbackFromVulkan(error)) {
        const cpuArtifact = this.availableArtifacts.find((entry) => entry.accelerator === 'cpu');
        if (cpuArtifact) {
          const cpuFound = await findUsableRuntime(this.deps.root, cpuArtifact);
          if (cpuFound) {
            const baseUrl = await this.process.start({
              ...startOptions,
              executable: cpuFound.executable,
              requirements: cpuFound.artifact.requirements
            });
            this.deps.log.warn('Local Whisper Vulkan runtime failed to start; fell back to CPU.');
            this.artifact = cpuArtifact;
            this.installedArtifact = cpuFound.artifact;
            this.executable = cpuFound.executable;
            await this.deps.kv?.set(ACCELERATOR_KEY, 'cpu').catch((saveError) => this.logFailure('save-accelerator', saveError));
            this.touchActivity();
            return baseUrl;
          }
        }
      }
      throw error;
    }
  }

  private clearIdleTimer(): void {
    if (!this.idleTimer) return;
    clearTimeout(this.idleTimer);
    this.idleTimer = null;
  }

  private modelView(id: string): ModelView {
    const model = requireModel(id);
    const download = this.modelDownloads.get(id);
    return {
      id,
      label: model.label,
      sizeBytes: model.size,
      ...(model.memoryEstimate ? { memoryEstimate: model.memoryEstimate } : {}),
      recommended: model.recommended === true,
      status: this.installedModels.has(id) ? 'installed' : download ? 'downloading' : 'available',
      ...(download ? { progress: download.progress } : {})
    };
  }

  private beginDownload(): Download {
    this.lastError = null;
    return { controller: new AbortController(), progress: 0 };
  }

  private requireArtifact(): RuntimeArtifact {
    if (!this.artifact) throw new DraftStudioError('LOCAL_RUNTIME_FAILED', this.unsupportedMessage ?? 'Local Whisper is not available here.');
    return this.artifact;
  }

  /** Cancellation is a user choice, not an error, so it isn't shown. */
  private recordFailure(operation: string, error: unknown): void {
    this.logFailure(operation, error);
    if (error instanceof DraftStudioError && error.code === 'DOWNLOAD_CANCELLED') return;
    const known = error instanceof DraftStudioError;
    this.lastError = {
      operation,
      code: known ? error.code : 'INTERNAL',
      message: known ? error.userMessage : 'Something went wrong. See the Zana log for details.'
    };
  }

  /** Logs only codes and log-safe details, never raw error messages. */
  private logFailure(operation: string, error: unknown): void {
    const detail = error instanceof DraftStudioError ? error.detail ?? error.code : `unexpected ${error instanceof Error ? error.name : typeof error}`;
    this.deps.log.warn(`Local Whisper ${operation} failed: ${detail}`);
  }
}

function shouldFallbackFromVulkan(error: unknown): boolean {
  if (!(error instanceof DraftStudioError) || error.code !== 'LOCAL_RUNTIME_FAILED') return false;
  const detail = error.detail ?? '';
  return detail.includes('kind=gpu') || detail.includes('kind=missing-dependency');
}

function track(download: Download): (progress: DownloadProgress) => void {
  return ({ receivedBytes, totalBytes }) => {
    download.progress = totalBytes > 0 ? receivedBytes / totalBytes : 0;
  };
}

function requireModel(id: unknown) {
  const model = findModel(id);
  if (!model) throw new DraftStudioError('LOCAL_RUNTIME_FAILED', 'Unknown Local Whisper model.');
  return model;
}
