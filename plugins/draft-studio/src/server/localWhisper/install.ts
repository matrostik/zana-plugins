import { chmod, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { DraftStudioError } from '../errors.ts';
import type { FetchLike } from '../http.ts';
import { legacyRuntimeArtifactsFor, type RuntimeArtifact } from './artifacts.ts';
import { downloadVerified, type DownloadProgress } from './download.ts';
import { extractArchive, systemTar, type RunCommand } from './extract.ts';

/** Written last, so its presence means the runtime folder is complete. */
const INSTALL_MARKER = 'installed.json';

export interface RuntimeInstallOptions {
  artifact: RuntimeArtifact;
  /** App-private root from `defaultInstallRoot`. */
  root: string;
  fetch?: FetchLike;
  signal?: AbortSignal;
  onProgress?: (progress: DownloadProgress) => void;
  run?: RunCommand;
  env?: Record<string, string | undefined>;
  /** Free-space probe passed to the download. Injected in tests. */
  freeBytes?: (directory: string) => Promise<number>;
}

export interface UsableRuntime {
  executable: string;
  artifact: RuntimeArtifact;
  /** True when reusing a previously pinned runtime version until the replacement is installed. */
  legacy: boolean;
}

export function runtimeDirectory(root: string, artifact: RuntimeArtifact): string {
  const suffix = artifact.accelerator && artifact.accelerator !== 'cpu' ? `-${artifact.accelerator}` : '';
  return join(root, 'runtime', `${artifact.version}-${artifact.platform}-${artifact.arch}${suffix}`);
}

export function serverExecutable(root: string, artifact: RuntimeArtifact): string {
  return join(runtimeDirectory(root, artifact), ...artifact.serverEntry.split('/'));
}

/**
 * Returns the server path if this exact artifact is fully installed. The marker must
 * name the same SHA-256, so a changed pin triggers a reinstall.
 */
export async function installedRuntime(root: string, artifact: RuntimeArtifact): Promise<string | null> {
  try {
    const marker = JSON.parse(await readFile(join(runtimeDirectory(root, artifact), INSTALL_MARKER), 'utf8'));
    if (marker?.sha256 !== artifact.sha256) return null;
    const executable = serverExecutable(root, artifact);
    return (await stat(executable)).isFile() ? executable : null;
  } catch {
    return null;
  }
}

/**
 * Finds the current pinned runtime if installed, or falls back to a verified legacy runtime
 * for the same target and accelerator so existing users keep dictating across upgrades.
 */
export async function findUsableRuntime(root: string, artifact: RuntimeArtifact): Promise<UsableRuntime | null> {
  const current = await installedRuntime(root, artifact);
  if (current) return { executable: current, artifact, legacy: false };
  for (const legacy of legacyRuntimeArtifactsFor(artifact)) {
    const executable = await installedRuntime(root, legacy);
    if (executable) return { executable, artifact: legacy, legacy: true };
  }
  return null;
}

/**
 * Removes superseded legacy runtime folders for `artifact` once its replacement is committed
 * and any running legacy server process has been stopped.
 */
export async function cleanupLegacyRuntimes(
  root: string,
  artifact: RuntimeArtifact,
  onError?: (error: unknown) => void
): Promise<void> {
  const currentDir = runtimeDirectory(root, artifact);
  for (const legacy of legacyRuntimeArtifactsFor(artifact)) {
    const legacyDir = runtimeDirectory(root, legacy);
    if (legacyDir === currentDir) continue;
    try {
      await rm(legacyDir, { recursive: true, force: true });
    } catch (error) {
      onError?.(error);
    }
  }
}

/**
 * Downloads, verifies, and unpacks the runtime, returning the server executable path.
 * Callers must not run two installs of the same artifact at once; the manager serializes them.
 * Already-installed runtimes are reused. The downloaded archive is deleted after a
 * successful install.
 */
export async function installRuntime(options: RuntimeInstallOptions): Promise<string> {
  const { artifact, root } = options;
  const existing = await installedRuntime(root, artifact);
  if (existing) return existing;

  const archivePath = join(root, 'downloads', basename(new URL(artifact.url).pathname));
  try {
    await downloadVerified({ file: artifact, destination: archivePath, fetch: options.fetch, signal: options.signal, onProgress: options.onProgress, freeBytes: options.freeBytes });
    const directory = runtimeDirectory(root, artifact);
    const tar = systemTar(process.platform, options.env ?? process.env);
    await extractArchive({ archivePath, destination: directory, tar, run: options.run });

    const executable = serverExecutable(root, artifact);
    if (!(await stat(executable).then((s) => s.isFile(), () => false))) {
      await rm(directory, { recursive: true, force: true });
      throw new DraftStudioError('DOWNLOAD_INTEGRITY', 'The runtime package is missing its server program.', {
        detail: `Local Whisper archive has no ${artifact.serverEntry}`
      });
    }
    if (artifact.platform !== 'win32') await chmod(executable, 0o755);
    const marker = { version: artifact.version, accelerator: artifact.accelerator, sha256: artifact.sha256, installedAt: new Date().toISOString() };
    await writeFile(join(directory, INSTALL_MARKER), JSON.stringify(marker, null, 2));
    return executable;
  } finally {
    await rm(archivePath, { force: true }).catch(() => undefined);
  }
}
