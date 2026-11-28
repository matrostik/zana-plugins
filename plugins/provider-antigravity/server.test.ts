import './src/test-environment.js';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createFakePluginHost } from '@zana-ai/zcc-plugin-sdk/testing';
import plugin from './server.js';
import * as nativeRuntime from './src/native-runtime.js';
import * as nativeAuth from './src/native-auth.js';
import { isAuthExplicitlyCleared } from './src/gemini-home.js';
import { PINNED_NATIVE_ACP_VERSION } from './src/native-runtime.js';

const tempDirs: string[] = [];
function makeTempDir(prefix: string): string {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

/** A custom runtime executable with platform companion files, so it resolves as installed on all platforms. */
function fakeRuntime(): string {
  const dir = makeTempDir('fake-agy-');
  const isWin = process.platform === 'win32';
  const executable = join(dir, isWin ? 'agy_acp_server.exe' : 'agy_acp_server.par');
  writeFileSync(executable, 'exe');
  writeFileSync(join(dir, 'localharness_external.exe'), 'harness');
  writeFileSync(join(dir, 'localharness_external'), 'harness');
  return executable;
}

const missingRuntime = 'C:/nonexistent/agy_acp_server.exe';

afterEach(() => {
  while (tempDirs.length > 0) {
    try {
      rmSync(tempDirs.pop()!, { recursive: true, force: true });
    } catch {
      // Ignore cleanup errors
    }
  }
  vi.restoreAllMocks();
});

describe('antigravity provider plugin', () => {
  it('returns freshly discovered models without depending on the host catalog SDK', async () => {
    const probe = vi.spyOn(nativeAuth, 'getNativeCatalog').mockResolvedValue({ state: 'session_ready',
      models: [{ id: 'fresh', name: 'Fresh' }], modes: [], checkedAt: Date.now() } as any);
    const login = vi.spyOn(nativeAuth, 'startNativeAcpSignIn');
    const refresh = vi.fn(async () => ({ models: [], selectedOnlyModels: [] }));
    const { zcc, harness } = createFakePluginHost({ pluginId: 'provider-antigravity', loadProviderModels: refresh } as any);
    plugin(zcc);
    harness.setSettings({ nativeExecutable: fakeRuntime() });
    expect(await harness.callRpc('auth:recover')).toMatchObject({ ready: true, models: [{ id: 'fresh' }] });
    expect(probe).toHaveBeenCalledWith(expect.objectContaining({ forceRefresh: false }));
    expect(login).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
    await harness.dispose();
  });

  it('returns the model catalog verified during sign-in even when the host catalog SDK is unavailable', async () => {
    vi.spyOn(nativeAuth, 'startNativeAcpSignIn').mockResolvedValue({ state: 'session_ready', models: [{ id: 'new', name: 'New model' }], modes: [] } as any);
    const refresh = vi.fn(async () => { throw new Error('Host unavailable'); });
    const { zcc, harness } = createFakePluginHost({ pluginId: 'provider-antigravity', loadProviderModels: refresh } as any);
    plugin(zcc);
    harness.setSettings({ nativeExecutable: fakeRuntime() });
    await expect(harness.callRpc('auth:login')).resolves.toMatchObject({ ready: true, models: [{ id: 'new' }] });
    expect(refresh).not.toHaveBeenCalled();
    await harness.dispose();
  });

  it('shares concurrent native recovery independently of a stale host catalog error', async () => {
    let finish!: (value: any) => void;
    const probe = vi.spyOn(nativeAuth, 'getNativeCatalog').mockImplementation(() => new Promise(resolve => { finish = resolve; }));
    const refresh = vi.fn(async () => ({ models: [], selectedOnlyModels: [], modelLoadError: { code: 'provider_unavailable', detail: 'Bridge offline' } }));
    const { zcc, harness } = createFakePluginHost({ pluginId: 'provider-antigravity', loadProviderModels: refresh } as any);
    plugin(zcc);
    harness.setSettings({ nativeExecutable: fakeRuntime() });
    const requests = Promise.all([harness.callRpc('auth:recover', { forceRefresh: true }), harness.callRpc('auth:recover')]);
    await vi.waitFor(() => expect(finish).toBeDefined());
    finish({ state: 'session_ready', models: [], modes: [], checkedAt: Date.now() });
    const results = await requests;
    expect(probe).toHaveBeenCalledTimes(1);
    expect(probe).toHaveBeenCalledWith(expect.objectContaining({ forceRefresh: true }));
    expect(refresh).not.toHaveBeenCalled();
    expect(results[0]).toMatchObject({ ready: true });
    expect(results[0].error).toBeUndefined();
    await harness.dispose();
  });

  it('chains a forced catalog refresh when a forced recovery call arrives while unforced recovery is in flight', async () => {
    let finishUnforced!: (value: any) => void;
    let finishForced!: (value: any) => void;
    const probe = vi.spyOn(nativeAuth, 'getNativeCatalog')
      .mockImplementationOnce(() => new Promise(resolve => { finishUnforced = resolve; }))
      .mockImplementationOnce(() => new Promise(resolve => { finishForced = resolve; }));
    const { zcc, harness } = createFakePluginHost({ pluginId: 'provider-antigravity' });
    plugin(zcc);
    harness.setSettings({ nativeExecutable: fakeRuntime() });

    const unforcedReq = harness.callRpc('auth:recover');
    await vi.waitFor(() => expect(finishUnforced).toBeDefined());

    const forcedReq = harness.callRpc('auth:recover', { forceRefresh: true });

    finishUnforced({ state: 'session_ready', models: [{ id: 'stale' }], modes: [], checkedAt: 1000, catalogStale: true });
    const unforcedResult = await unforcedReq;
    expect(unforcedResult).toMatchObject({ models: [{ id: 'stale' }] });

    await vi.waitFor(() => expect(finishForced).toBeDefined());
    expect(probe).toHaveBeenCalledTimes(2);
    expect(probe).toHaveBeenNthCalledWith(1, expect.objectContaining({ forceRefresh: false }));
    expect(probe).toHaveBeenNthCalledWith(2, expect.objectContaining({ forceRefresh: true }));

    finishForced({ state: 'session_ready', models: [{ id: 'fresh' }], modes: [], checkedAt: 2000, catalogStale: false });
    const forcedResult = await forcedReq;
    expect(forcedResult).toMatchObject({ models: [{ id: 'fresh' }] });

    await harness.dispose();
  });

  it('keeps failed background recovery noninteractive and permits a later retry', async () => {
    const probe = vi.spyOn(nativeAuth, 'getNativeCatalog')
      .mockRejectedValueOnce(new Error('Network unavailable'))
      .mockResolvedValue({ state: 'sign_in_required', models: [], modes: [] } as any);
    const login = vi.spyOn(nativeAuth, 'startNativeAcpSignIn');
    const refresh = vi.fn();
    const { zcc, harness } = createFakePluginHost({ pluginId: 'provider-antigravity', loadProviderModels: refresh } as any);
    plugin(zcc);
    harness.setSettings({ nativeExecutable: fakeRuntime() });
    await expect(harness.callRpc('auth:recover')).rejects.toThrow('Network unavailable');
    expect(await harness.callRpc('auth:recover')).toMatchObject({ ready: false, state: 'sign_in_required' });
    expect(probe).toHaveBeenCalledTimes(2);
    expect(login).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
    await harness.dispose();
  });

  it('registers the Antigravity Native ACP provider without hardcoded fallback catalog', async () => {
    const { zcc, harness } = createFakePluginHost({ pluginId: 'provider-antigravity' });
    plugin(zcc);

    expect(harness.providers).toHaveLength(1);
    const provider = harness.providers[0]!;
    expect(provider).toMatchObject({
      id: 'antigravity',
      displayName: 'Antigravity',
      icon: './icons/antigravity-composer.svg',
      family: 'acp',
      experimental_nativeSkillRoots: {
        project: [{ path: '.agents/skills', ancestors: true }]
      },
      experimental_resolvesNativeRoots: true,
      capabilities: {
        fork: 'none',
        permissionModes: ['accept-edits', 'full'],
        supportsManualCompaction: false
      }
    });
    expect(provider.capabilities.reasoningLevels).toEqual(['low', 'medium', 'high']);
    expect(provider.models?.scope).toBe('host');
    expect(provider.composerActions).toContain('plan');
    expect(provider.maintenance?.usage).toBe(true);
    expect(provider.models?.fallback).toBeUndefined();
    expect(harness.settings).toHaveProperty('authMethod');
    expect(harness.settings).toHaveProperty('nativeExecutable');
    await harness.dispose();
  });

  it('derives Native ACP launch options with sanitized GEMINI_HOME and thinking_level reasoning', async () => {
    const { zcc, harness } = createFakePluginHost({ pluginId: 'provider-antigravity' });
    plugin(zcc);

    const result = harness.providers[0]!.deriveProviderOptions!({
      projectId: 'project-1',
      threadId: 'thread-1',
      permissionMode: 'accept-edits',
      settings: {
        authMethod: 'oauth-personal',
        nativeExecutable: '  C:/custom/agy_acp_server.exe  '
      }
    }) as any;

    expect(result.acpDialect).toBe('generic');
    expect(result.antigravityAuthMethod).toBe('oauth-personal');
    expect(result.parameterizedModelPicker).toBe(true);
    expect(result.acpLaunchSpec.command).toContain('agy_acp_server.exe');
    expect(result.acpLaunchSpec.command).not.toMatch(/^\s|\s$/);
    expect(result.acpLaunchSpec.env.BROWSER).toBe('echo');
    expect(result.acpLaunchSpec.env.GEMINI_HOME).toBeTruthy();
    expect(result.acpLaunchSpec.env.AGY_ACP_AUTH_METHOD).toBe('oauth-personal');
    expect(result.acpLaunchSpec.nativeReasoning).toEqual({
      configId: 'thinking_level',
      supportedLevels: ['low', 'medium', 'high'],
      defaultLevel: 'medium'
    });
    await harness.dispose();
  });

  it('derives launch options with GEMINI_API_KEY when gemini-api-key auth method is selected', async () => {
    vi.stubEnv('GEMINI_API_KEY', 'test-gemini-key');
    try {
      const { zcc, harness } = createFakePluginHost({ pluginId: 'provider-antigravity' });
      plugin(zcc);
      const result = harness.providers[0]!.deriveProviderOptions!({
        projectId: 'project-1',
        threadId: 'thread-1',
        permissionMode: 'accept-edits',
        settings: { authMethod: 'gemini-api-key' }
      }) as any;
      expect(result.antigravityAuthMethod).toBe('gemini-api-key');
      expect(result.acpLaunchSpec.env.GEMINI_API_KEY).toBe('test-gemini-key');
      await harness.dispose();
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it('reports doctor:status from cached readiness without spawning a live probe by default', async () => {
    const probe = vi.spyOn(nativeAuth, 'probeNativeAcpReadiness');
    const { zcc, harness } = createFakePluginHost({ pluginId: 'provider-antigravity' });
    plugin(zcc);
    harness.setSettings({ nativeExecutable: fakeRuntime() });

    const status = (await harness.callRpc('doctor:status')) as any;
    expect(status).toMatchObject({ installed: true, state: 'sign_in_required', authMethod: 'oauth-personal',
      pinnedVersion: PINNED_NATIVE_ACP_VERSION, pendingAuthUrl: null });
    expect(typeof status.credentialId).toBe('string');
    expect(probe).not.toHaveBeenCalled();
    await harness.dispose();
  });

  it('reports a missing runtime for doctor:status, even when a live probe is requested', async () => {
    const probe = vi.spyOn(nativeAuth, 'probeNativeAcpReadiness');
    const { zcc, harness } = createFakePluginHost({ pluginId: 'provider-antigravity' });
    plugin(zcc);
    harness.setSettings({ nativeExecutable: missingRuntime });

    const status = (await harness.callRpc('doctor:status', { probeNative: true, forceRefresh: true })) as any;
    expect(status).toMatchObject({ installed: false, state: 'runtime_missing', models: [] });
    expect(status.error).toMatch(/not installed|archive is incomplete/);
    expect(probe).not.toHaveBeenCalled();
    await harness.dispose();
  });

  it('runs a live probe for doctor:status when requested', async () => {
    const probe = vi.spyOn(nativeAuth, 'probeNativeAcpReadiness').mockResolvedValue({
      state: 'session_ready', agentVersion: '1.4.3', protocolVersion: 1, advertisedAuthMethods: [], selectedAuthMethod: 'oauth-personal',
      configuredAuthType: 'oauth-personal', models: [{ id: 'gemini', name: 'Gemini' }], modes: [], tierName: 'Pro', checkedAt: 1
    });
    const { zcc, harness } = createFakePluginHost({ pluginId: 'provider-antigravity' });
    plugin(zcc);
    harness.setSettings({ nativeExecutable: fakeRuntime() });

    const status = (await harness.callRpc('doctor:status', { probeNative: true, forceRefresh: true })) as any;
    expect(status).toMatchObject({ ready: true, models: [{ id: 'gemini' }], tierName: 'Pro' });
    expect(probe).toHaveBeenCalledWith(expect.objectContaining({ forceRefresh: true }));
    await harness.dispose();
  });

  it('handles auth:login when uninstalled and throws appropriate guidance error', async () => {
    const { zcc, harness } = createFakePluginHost({ pluginId: 'provider-antigravity' });
    plugin(zcc);
    harness.setSettings({ nativeExecutable: missingRuntime });

    await expect(harness.callRpc('auth:login')).rejects.toThrow(/Native ACP runtime is not installed/i);
    await harness.dispose();
  });

  it('exposes the OAuth URL only while sign-in is pending', async () => {
    let finishSignIn!: () => void;
    vi.spyOn(nativeAuth, 'startNativeAcpSignIn').mockImplementation(async (options: any) => {
      options.onAuthUrl?.('https://accounts.google.com/o/oauth2/auth?test=1');
      await new Promise<void>(resolve => { finishSignIn = resolve; });
      return { state: 'session_ready', models: [], modes: [] } as any;
    });
    const { zcc, harness } = createFakePluginHost({ pluginId: 'provider-antigravity' });
    plugin(zcc);
    harness.setSettings({ nativeExecutable: fakeRuntime() });

    const login = harness.callRpc('auth:login', { authMethod: 'oauth-personal' });
    await vi.waitFor(() => expect(finishSignIn).toBeDefined());
    expect(((await harness.callRpc('doctor:status')) as any).pendingAuthUrl).toBe('https://accounts.google.com/o/oauth2/auth?test=1');
    finishSignIn();
    expect(((await login) as any).pendingAuthUrl).toBeNull();
    expect(((await harness.callRpc('doctor:status')) as any).pendingAuthUrl).toBeNull();
    await harness.dispose();
  });

  it('rejects concurrent login requesting a different authMethod while deduplicating matching authMethod', async () => {
    let finishSignIn!: (value: any) => void;
    const signIn = vi.spyOn(nativeAuth, 'startNativeAcpSignIn').mockImplementation(
      () => new Promise(resolve => { finishSignIn = resolve; })
    );
    const { zcc, harness } = createFakePluginHost({ pluginId: 'provider-antigravity' });
    plugin(zcc);
    harness.setSettings({ nativeExecutable: fakeRuntime() });

    const login1 = harness.callRpc('auth:login', { authMethod: 'oauth-personal' });
    await vi.waitFor(() => expect(finishSignIn).toBeDefined());

    // Concurrent call with SAME authMethod shares in-flight promise
    const loginSame = harness.callRpc('auth:login', { authMethod: 'oauth-personal' });

    // Concurrent call with DIFFERENT authMethod is rejected
    await expect(
      harness.callRpc('auth:login', { authMethod: 'oauth-business' })
    ).rejects.toThrow('Cannot start sign-in for "oauth-business" while sign-in for "oauth-personal" is in progress.');

    // Original calls succeed
    finishSignIn({ state: 'session_ready', models: [{ id: 'model-1' }], modes: [] });
    const res1 = await login1;
    const resSame = await loginSame;
    expect(res1).toMatchObject({ ready: true, authMethod: 'oauth-personal' });
    expect(resSame).toBe(res1);
    expect(signIn).toHaveBeenCalledTimes(1);

    await harness.dispose();
  });

  it('surfaces a failed sign-in and clears the pending OAuth URL', async () => {
    vi.spyOn(nativeAuth, 'startNativeAcpSignIn').mockImplementation(async (options: any) => {
      options.onAuthUrl?.('https://accounts.google.com/o/oauth2/auth?test=2');
      return { state: 'sign_in_required', error: 'Sign-in cancelled', models: [], modes: [] } as any;
    });
    const { zcc, harness } = createFakePluginHost({ pluginId: 'provider-antigravity' });
    plugin(zcc);
    harness.setSettings({ nativeExecutable: fakeRuntime() });

    await expect(harness.callRpc('auth:login')).rejects.toThrow('Sign-in cancelled');
    expect(((await harness.callRpc('doctor:status')) as any).pendingAuthUrl).toBeNull();
    await harness.dispose();
  });

  it('signs out by clearing the configured auth type', async () => {
    const { zcc, harness } = createFakePluginHost({ pluginId: 'provider-antigravity' });
    plugin(zcc);
    harness.setSettings({ nativeExecutable: fakeRuntime() });

    const status = (await harness.callRpc('auth:logout')) as any;
    expect(status).toMatchObject({ installed: true, authenticated: false, state: 'sign_in_required' });
    expect(isAuthExplicitlyCleared()).toBe(true);
    await harness.dispose();
  });

  it('invalidates cached readiness after runtime:install and runtime:rollback', async () => {
    vi.spyOn(nativeRuntime, 'installNativeAcpRuntime').mockResolvedValue({ installed: true } as any);
    vi.spyOn(nativeRuntime, 'rollbackNativeAcpRuntime').mockReturnValue({ installed: true } as any);
    const clear = vi.spyOn(nativeAuth, 'clearCachedNativeReadiness');
    const { zcc, harness } = createFakePluginHost({ pluginId: 'provider-antigravity' });
    plugin(zcc);

    expect(await harness.callRpc('runtime:install')).toHaveProperty('state');
    expect(await harness.callRpc('runtime:rollback')).toHaveProperty('state');
    expect(clear).toHaveBeenCalledTimes(2);
    await harness.dispose();
  });

  it('checks usage against the configured runtime, trims its override, and forwards forceRefresh', async () => {
    const query = vi.spyOn(nativeAuth, 'queryNativeUsage').mockResolvedValue({ supported: true, usage: {
      status: 'ok', planLabel: 'Pro', accountEmail: null, checkedAt: 1, source: 'native-acp-/usage', windows: []
    } });
    const executable = fakeRuntime();
    const { zcc, harness } = createFakePluginHost({ pluginId: 'provider-antigravity' });
    plugin(zcc);
    harness.setSettings({ authMethod: 'agent-platform', nativeExecutable: `  ${executable}  ` });

    expect(((await harness.callRpc('usage:status')) as any).usage.planLabel).toBe('Pro');
    expect(query).toHaveBeenCalledWith(expect.objectContaining({
      command: executable,
      authMethod: 'agent-platform',
      forceRefresh: false
    }));

    await harness.callRpc('usage:status', { forceRefresh: true });
    expect(query).toHaveBeenLastCalledWith(expect.objectContaining({
      command: executable,
      authMethod: 'agent-platform',
      forceRefresh: true
    }));
    await harness.dispose();
  });
});
