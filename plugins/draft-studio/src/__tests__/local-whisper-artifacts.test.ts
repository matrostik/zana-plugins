import { describe, expect, it } from 'vitest';
import {
  availableRuntimeArtifacts,
  defaultInstallRoot,
  findModel,
  LEGACY_RUNTIME_ARTIFACTS,
  legacyRuntimeArtifactsFor,
  MODEL_CATALOG,
  RUNTIME_ARTIFACTS,
  selectRuntimeArtifact
} from '../server/localWhisper/artifacts.ts';

const SHA256_PATTERN = /^[0-9a-f]{64}$/;

describe('pinned artifacts', () => {
  it('pins every download to https, an exact size, and a SHA-256', () => {
    for (const entry of [...RUNTIME_ARTIFACTS, ...LEGACY_RUNTIME_ARTIFACTS, ...MODEL_CATALOG]) {
      expect(new URL(entry.url).protocol).toBe('https:');
      expect(entry.url).not.toMatch(/\/(main|latest)\//);
      expect(Number.isInteger(entry.size) && entry.size > 0).toBe(true);
      expect(entry.sha256).toMatch(SHA256_PATTERN);
    }
  });

  it('has one runtime per platform, architecture, and accelerator, with a relative server entry', () => {
    const keys = RUNTIME_ARTIFACTS.map((entry) => `${entry.platform}-${entry.arch}-${entry.accelerator}`);
    expect(new Set(keys).size).toBe(keys.length);
    for (const entry of [...RUNTIME_ARTIFACTS, ...LEGACY_RUNTIME_ARTIFACTS]) {
      expect(entry.serverEntry).not.toMatch(/^[/\\]|\.\./);
      expect(entry.serverEntry).toMatch(/whisper-server[^/\\]*(\.exe)?$/);
    }
  });

  it('recognizes the previously pinned Windows x64 CPU runtime for seamless upgrades', () => {
    const winCpu = selectRuntimeArtifact({ platform: 'win32', arch: 'x64' });
    expect(winCpu.ok).toBe(true);
    if (winCpu.ok) {
      const legacy = legacyRuntimeArtifactsFor(winCpu.artifact);
      expect(legacy).toHaveLength(1);
      expect(legacy[0]).toMatchObject({ platform: 'win32', arch: 'x64', accelerator: 'cpu', version: 'v1.9.5' });
    }
    const winVulkan = selectRuntimeArtifact({ platform: 'win32', arch: 'x64' }, { accelerator: 'vulkan' });
    expect(winVulkan.ok).toBe(true);
    if (winVulkan.ok) {
      expect(legacyRuntimeArtifactsFor(winVulkan.artifact)).toEqual([]);
    }
  });

  it('offers only multilingual models with unique ids and a single recommendation', () => {
    const ids = MODEL_CATALOG.map((entry) => entry.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.some((id) => id.endsWith('.en'))).toBe(false);
    expect(MODEL_CATALOG.filter((entry) => entry.recommended).map((entry) => entry.id)).toEqual(['base']);
    expect(findModel('base')?.fileName).toBe('ggml-base.bin');
    expect(findModel('turbo-q5')?.fileName).toBe('ggml-large-v3-turbo-q5_0.bin');
    expect(findModel('large-q5')?.fileName).toBe('ggml-large-v3-q5_0.bin');
    expect(findModel('../etc/passwd')).toBeUndefined();
    expect(findModel(undefined)).toBeUndefined();
  });
});

describe('selectRuntimeArtifact', () => {
  it('selects verified targets for macOS, Windows x64, and Linux x64', () => {
    const darwinArm64 = selectRuntimeArtifact({ platform: 'darwin', arch: 'arm64' });
    expect(darwinArm64).toMatchObject({ ok: true, artifact: { verified: true, accelerator: 'metal' } });

    const darwinX64 = selectRuntimeArtifact({ platform: 'darwin', arch: 'x64' });
    expect(darwinX64).toMatchObject({ ok: true, artifact: { verified: true, accelerator: 'cpu' } });

    const winCpu = selectRuntimeArtifact({ platform: 'win32', arch: 'x64' });
    expect(winCpu).toMatchObject({ ok: true, artifact: { verified: true, accelerator: 'cpu' } });

    const winVulkan = selectRuntimeArtifact({ platform: 'win32', arch: 'x64' }, { accelerator: 'vulkan' });
    expect(winVulkan).toMatchObject({ ok: true, artifact: { verified: true, accelerator: 'vulkan' } });

    const linuxX64 = selectRuntimeArtifact({ platform: 'linux', arch: 'x64' });
    expect(linuxX64).toMatchObject({ ok: true, artifact: { verified: true, accelerator: 'cpu' } });
  });

  it('lists available verified accelerators per target', () => {
    expect(availableRuntimeArtifacts({ platform: 'win32', arch: 'x64' }).map((a) => a.accelerator)).toEqual(['cpu', 'vulkan']);
    expect(availableRuntimeArtifacts({ platform: 'darwin', arch: 'arm64' }).map((a) => a.accelerator)).toEqual(['metal']);
    expect(availableRuntimeArtifacts({ platform: 'linux', arch: 'arm64' })).toEqual([]);
  });

  it('refuses unverified targets unless explicitly allowed', () => {
    const refused = selectRuntimeArtifact({ platform: 'linux', arch: 'arm64' });
    expect(refused).toMatchObject({ ok: false, reason: 'unverified', message: expect.stringContaining('Linux arm64') });
    expect(selectRuntimeArtifact({ platform: 'linux', arch: 'arm64' }, { allowUnverified: true }).ok).toBe(true);
  });

  it('reports unknown targets and unsupported accelerators as unsupported', () => {
    expect(selectRuntimeArtifact({ platform: 'freebsd', arch: 'x64' })).toMatchObject({ ok: false, reason: 'unsupported' });
    expect(selectRuntimeArtifact({ platform: 'win32', arch: 'ia32' })).toMatchObject({ ok: false, reason: 'unsupported' });
    expect(selectRuntimeArtifact({ platform: 'darwin', arch: 'arm64' }, { accelerator: 'vulkan' })).toMatchObject({
      ok: false,
      reason: 'unsupported'
    });
  });
});

describe('defaultInstallRoot', () => {
  // node:path joins with the host separator; compare with forward slashes on every OS.
  const norm = (path: string) => path.split('\\').join('/');

  it('uses LOCALAPPDATA on Windows, with a fallback under the home folder', () => {
    expect(norm(defaultInstallRoot({ platform: 'win32', env: { LOCALAPPDATA: '/home-r/AppData/Local' }, homeDir: '/home-r' }))).toBe(
      '/home-r/AppData/Local/Zana/draft-studio/local-whisper'
    );
    expect(norm(defaultInstallRoot({ platform: 'win32', env: {}, homeDir: '/home-r' }))).toBe('/home-r/AppData/Local/Zana/draft-studio/local-whisper');
  });

  it('stays strictly per-user on Windows even with non-ASCII profile paths (never shared ProgramData)', () => {
    expect(
      norm(
        defaultInstallRoot({
          platform: 'win32',
          env: { LOCALAPPDATA: 'C:\\Users\\משתמש\\AppData\\Local', ProgramData: 'C:\\ProgramData' },
          homeDir: 'C:\\Users\\משתמש'
        })
      )
    ).toBe('C:/Users/משתמש/AppData/Local/Zana/draft-studio/local-whisper');
  });

  it('uses Application Support on macOS', () => {
    expect(norm(defaultInstallRoot({ platform: 'darwin', env: {}, homeDir: '/Users/r' }))).toBe(
      '/Users/r/Library/Application Support/Zana/draft-studio/local-whisper'
    );
  });

  it('uses XDG_DATA_HOME on Linux, defaulting to ~/.local/share', () => {
    expect(norm(defaultInstallRoot({ platform: 'linux', env: { XDG_DATA_HOME: '/data' }, homeDir: '/home/r' }))).toBe('/data/zana/draft-studio/local-whisper');
    expect(norm(defaultInstallRoot({ platform: 'linux', env: {}, homeDir: '/home/r' }))).toBe('/home/r/.local/share/zana/draft-studio/local-whisper');
  });
});
