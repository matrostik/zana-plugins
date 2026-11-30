import { copyFileSync, mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  defaultCommandRunner,
  probeSfCli,
  SfSessionTransport,
  type CommandRunner,
  type FetchLike
} from '../server/sf-transport.ts';

describe('SfSessionTransport', () => {
  const tempDirs: string[] = [];

  afterEach(() => {
    for (const dir of tempDirs.splice(0)) {
      rmSync(dir, { recursive: true, force: true });
    }
    vi.unstubAllEnvs();
  });

  it.skipIf(process.platform !== 'win32')('launches the Salesforce npm CLI directly and preserves literal arguments', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'd360-sf-shim-'));
    tempDirs.push(dir);
    const shim = join(dir, 'sf.cmd');
    const entry = join(dir, 'node_modules', '@salesforce', 'cli', 'bin');
    mkdirSync(entry, { recursive: true });
    writeFileSync(shim, '@exit /b 17\r\n');
    writeFileSync(join(entry, 'run.js'), 'console.log(JSON.stringify(process.argv.slice(2)));');
    const args = ['org with spaces', 'a & b', '{"sql":"SELECT 1"}'];
    const result = await defaultCommandRunner(shim, args);
    expect(result.exitCode).toBe(0);
    expect(JSON.parse(result.stdout)).toEqual(args);
  });

  it.skipIf(process.platform !== 'win32')('resolves Windows installer client/bin/run.js (without extensionless run) and quoted paths', async () => {
    const root = mkdtempSync(join(tmpdir(), 'd360-sf-win-'));
    tempDirs.push(root);
    const binDir = join(root, 'bin');
    const clientBinDir = join(root, 'client', 'bin');
    mkdirSync(binDir, { recursive: true });
    mkdirSync(clientBinDir, { recursive: true });
    const shim = join(binDir, 'sf.cmd');
    writeFileSync(shim, '@exit /b 17\r\n');
    copyFileSync(process.execPath, join(clientBinDir, 'node.exe'));
    writeFileSync(join(clientBinDir, 'run.js'), 'console.log(JSON.stringify(process.argv.slice(2)));');

    expect(probeSfCli(`"${shim}"`)).toEqual({
      available: true,
      command: shim,
      resolvedPath: shim
    });

    const args = ['org', 'list', '--skip-connection-status', '--json'];
    const result = await defaultCommandRunner(`"${shim}"`, args);
    expect(result.exitCode).toBe(0);
    expect(JSON.parse(result.stdout)).toEqual(args);
  });

  it.skipIf(process.platform !== 'win32')('discovers Windows installer sf.cmd from standard ProgramFiles location when omitted from PATH', () => {
    const programFiles = mkdtempSync(join(tmpdir(), 'd360-pf-'));
    const emptyLocalAppData = mkdtempSync(join(tmpdir(), 'd360-lad-'));
    tempDirs.push(programFiles, emptyLocalAppData);

    const sfBin = join(programFiles, 'sf', 'bin');
    const sfClientBin = join(programFiles, 'sf', 'client', 'bin');
    mkdirSync(sfBin, { recursive: true });
    mkdirSync(sfClientBin, { recursive: true });
    const shim = join(sfBin, 'sf.cmd');
    writeFileSync(shim, '@exit /b 0\r\n');
    copyFileSync(process.execPath, join(sfClientBin, 'node.exe'));
    writeFileSync(join(sfClientBin, 'run.js'), '');

    vi.stubEnv('PATH', '');
    vi.stubEnv('ProgramFiles', programFiles);
    vi.stubEnv('ProgramFiles(x86)', '');
    vi.stubEnv('LOCALAPPDATA', emptyLocalAppData);
    vi.stubEnv('APPDATA', '');

    const status = probeSfCli('sf');
    expect(status).toEqual({
      available: true,
      command: 'sf',
      resolvedPath: shim
    });
  });

  it('reports unavailable CLI status when executable cannot be resolved', () => {
    const missing = join(tmpdir(), 'definitely-missing-sf-binary-12345');
    const status = probeSfCli(missing);
    expect(status.available).toBe(false);
    expect(status.resolvedPath).toBeNull();
    expect(status.error).toMatch(/was not found/i);
  });

  it('uses --skip-connection-status in listOrgs and falls back when older CLI rejects the flag', async () => {
    const calls: string[][] = [];
    const runner: CommandRunner = vi.fn(async (_cmd, args) => {
      calls.push([...args]);
      if (args.includes('--skip-connection-status')) {
        return {
          exitCode: 2,
          stdout: '',
          stderr: 'Error: Nonexistent flag: --skip-connection-status'
        };
      }
      return {
        exitCode: 0,
        stderr: '',
        stdout: JSON.stringify({
          result: { sandboxes: [{ alias: 'legacy-uat', username: 'u@legacy.example.com', isSandbox: true }] }
        })
      };
    });

    const transport = new SfSessionTransport({ runner });
    const orgs = await transport.listOrgs();
    expect(calls).toEqual([
      ['org', 'list', '--skip-connection-status', '--json'],
      ['org', 'list', '--json']
    ]);
    expect(orgs).toHaveLength(1);
    expect(orgs[0].alias).toBe('legacy-uat');
  });

  it('discovers and classifies orgs (prod, sandbox, scratch, devhub) and detects .sf/config.json', async () => {
    const projectDir = mkdtempSync(join(tmpdir(), 'd360-sf-proj-'));
    tempDirs.push(projectDir);
    mkdirSync(join(projectDir, '.sf'));
    writeFileSync(join(projectDir, '.sf', 'config.json'), JSON.stringify({ 'target-org': 'd360-uat' }), 'utf8');

    const runner: CommandRunner = vi.fn(async (_cmd, args) => {
      if (args[0] === 'org' && args[1] === 'list') {
        return {
          exitCode: 0,
          stderr: '',
          stdout: JSON.stringify({
            result: {
              nonScratchOrgs: [
                {
                  alias: 'd360-prod',
                  username: 'admin@prod.example.com',
                  instanceUrl: 'https://acme.my.salesforce.com',
                  isDefaultUsername: false
                },
                {
                  alias: 'd360-uat',
                  username: 'dev@uat.example.com',
                  instanceUrl: 'https://acme--uat.sandbox.my.salesforce.com',
                  isDefaultUsername: true
                }
              ],
              scratchOrgs: [
                {
                  alias: 'd360-scratch',
                  username: 'scratch@example.com',
                  instanceUrl: 'https://s1.scratch.my.salesforce.com',
                  isScratch: true
                }
              ],
              devHubs: [
                {
                  alias: 'my-devhub',
                  username: 'hub@example.com',
                  instanceUrl: 'https://hub.my.salesforce.com',
                  isDevHub: true
                }
              ]
            }
          })
        };
      }
      return { exitCode: 1, stdout: '', stderr: 'unexpected' };
    });

    const transport = new SfSessionTransport({ runner, defaultApiVersion: () => 'v65.0' });
    expect(transport.detectProjectDefaultOrg(projectDir)).toBe('d360-uat');
    expect(transport.detectProjectDefaultOrg(null)).toBeNull();

    const orgs = await transport.listOrgs(projectDir);
    expect(orgs.map((o) => o.alias)).toEqual(['d360-uat', 'd360-prod', 'd360-scratch', 'my-devhub']);
    expect(orgs.find((o) => o.alias === 'd360-prod')?.isProd).toBe(true);
    expect(orgs.find((o) => o.alias === 'd360-uat')?.environment).toBe('sandbox');
    expect(orgs.find((o) => o.alias === 'd360-uat')?.isProd).toBe(false);
    expect(orgs.find((o) => o.alias === 'd360-scratch')?.environment).toBe('scratch');
    expect(orgs.find((o) => o.alias === 'my-devhub')?.environment).toBe('devhub');
  });

  it('acquires token via sf org auth show-access-token when sf org display is redacted, caches in memory, and refreshes once on 401', async () => {
    let clock = 1_000_000;
    let tokenCounter = 0;

    const runner: CommandRunner = vi.fn(async (_cmd, args) => {
      if (args[0] === 'org' && args[1] === 'display') {
        return {
          exitCode: 0,
          stderr: '',
          stdout: JSON.stringify({
            result: {
              instanceUrl: 'https://acme--uat.sandbox.my.salesforce.com/',
              accessToken: '[REDACTED]'
            }
          })
        };
      }
      if (args[0] === 'org' && args[1] === 'auth' && args[2] === 'show-access-token') {
        tokenCounter++;
        return {
          exitCode: 0,
          stderr: '',
          stdout: JSON.stringify({ result: { accessToken: `tok-${tokenCounter}` } })
        };
      }
      return { exitCode: 1, stdout: '', stderr: 'unexpected' };
    });

    let fetchCalls = 0;
    const fetchImpl: FetchLike = vi.fn(async (url, init) => {
      fetchCalls++;
      if (fetchCalls === 1) {
        expect(init?.headers?.Authorization).toBe('Bearer tok-1');
        expect(url).toBe('https://acme--uat.sandbox.my.salesforce.com/services/data/v65.0/ssot/data-spaces');
        return { ok: true, status: 200, statusText: 'OK', text: async () => JSON.stringify({ dataSpaces: [{ name: 'default' }] }) };
      }
      if (fetchCalls === 2) {
        // Cached token reused, returns 401 to trigger refresh
        expect(init?.headers?.Authorization).toBe('Bearer tok-1');
        return { ok: false, status: 401, statusText: 'Unauthorized', text: async () => 'Session expired' };
      }
      // Retry after refresh must use tok-2
      expect(init?.headers?.Authorization).toBe('Bearer tok-2');
      return { ok: true, status: 200, statusText: 'OK', text: async () => JSON.stringify({ ok: true }) };
    });

    const transport = new SfSessionTransport({
      runner,
      fetchImpl,
      now: () => clock
    });

    const first = await transport.request<{ dataSpaces: Array<{ name: string }> }>('d360-uat', {
      method: 'GET',
      path: '/services/data/v65.0/ssot/data-spaces'
    });
    expect(first.transportMode).toBe('native-fetch');
    expect(first.data.dataSpaces[0].name).toBe('default');
    expect(tokenCounter).toBe(1);

    // Second request uses cache, hits 401, refreshes once, and succeeds
    clock += 1000;
    const second = await transport.request<{ ok: boolean }>('d360-uat', {
      method: 'POST',
      path: '/services/data/v65.0/ssot/query-sql',
      body: { sql: 'SELECT 1' }
    });
    expect(second.data.ok).toBe(true);
    expect(tokenCounter).toBe(2);
    expect(fetchCalls).toBe(3);

    transport.clearSessionCache('d360-uat');
  });

  it('coalesces concurrent session acquisitions for the same orgKey into a single sf org display call', async () => {
    let displayCalls = 0;
    let releaseDisplay!: () => void;
    const gate = new Promise<void>((resolve) => {
      releaseDisplay = resolve;
    });

    const runner: CommandRunner = vi.fn(async (_cmd, args) => {
      if (args[0] === 'org' && args[1] === 'display') {
        displayCalls++;
        await gate;
        return {
          exitCode: 0,
          stderr: '',
          stdout: JSON.stringify({
            result: {
              instanceUrl: 'https://acme.my.salesforce.com',
              accessToken: 'shared-tok-1'
            }
          })
        };
      }
      return { exitCode: 1, stdout: '', stderr: 'unexpected' };
    });

    const fetchImpl: FetchLike = vi.fn(async (url) => ({
      ok: true,
      status: 200,
      statusText: 'OK',
      text: async () => JSON.stringify({ url })
    }));

    const transport = new SfSessionTransport({ runner, fetchImpl });

    const reqs = [
      transport.request('d360-prod', { method: 'GET', path: '/services/data/v65.0/ssot/metadata' }),
      transport.request('d360-prod', { method: 'GET', path: '/services/data/v65.0/ssot/data-lake-objects' }),
      transport.request('d360-prod', { method: 'GET', path: '/services/data/v65.0/ssot/calculated-insights' })
    ];

    releaseDisplay();
    const results = await Promise.all(reqs);

    expect(displayCalls).toBe(1);
    expect(fetchImpl).toHaveBeenCalledTimes(3);
    expect(results).toHaveLength(3);
  });

  it('automatically falls back to sf api request rest when token export is unavailable', async () => {
    const runner: CommandRunner = vi.fn(async (_cmd, args) => {
      if (args[0] === 'org' && args[1] === 'display') {
        return {
          exitCode: 0,
          stderr: '',
          stdout: JSON.stringify({ result: { instanceUrl: 'https://acme.my.salesforce.com', accessToken: '[REDACTED]' } })
        };
      }
      if (args[0] === 'org' && args[1] === 'auth') {
        return { exitCode: 1, stdout: '', stderr: 'Unknown command show-access-token' };
      }
      if (args[0] === 'api' && args[1] === 'request' && args[2] === 'rest') {
        return { exitCode: 0, stderr: '', stdout: JSON.stringify({ data: [{ id: 'rec-1' }] }) };
      }
      if (args[0] === 'org' && args[1] === 'list') {
        return {
          exitCode: 0,
          stderr: '',
          stdout: JSON.stringify({
            result: { nonScratchOrgs: [{ alias: 'locked-org', username: 'u@locked.com' }] }
          })
        };
      }
      return { exitCode: 1, stdout: '', stderr: 'unexpected' };
    });

    const fetchImpl: FetchLike = vi.fn(async () => {
      throw new Error('fetch should not be called in fallback mode');
    });

    const transport = new SfSessionTransport({ runner, fetchImpl });
    const res = await transport.request<{ data: Array<{ id: string }> }>('locked-org', {
      method: 'POST',
      path: '/services/data/v65.0/ssot/query-sql',
      body: { sql: 'SELECT 1' }
    });
    expect(res.transportMode).toBe('sf-cli-rest');
    expect(res.data.data[0].id).toBe('rec-1');

    // Subsequent listOrgs reports sf-cli-rest mode for that org
    const orgs = await transport.listOrgs();
    expect(orgs[0].transportMode).toBe('sf-cli-rest');
  });

  it('rejects flag-like aliases, non-http instance URLs, and flag-like org keys', async () => {
    const runner = vi.fn();
    const transport = new SfSessionTransport({ runner });

    await expect(transport.loginOrg({ alias: '--help' })).rejects.toThrow(/Invalid org alias/i);
    await expect(transport.loginOrg({ alias: 'bad alias' })).rejects.toThrow(/Invalid org alias/i);
    await expect(transport.loginOrg({ instanceUrl: '--target-org' })).rejects.toThrow(/Invalid Salesforce instance URL/i);
    await expect(transport.loginOrg({ instanceUrl: 'javascript:alert(1)' })).rejects.toThrow(/http: or https:/i);
    await expect(transport.request('-target', { method: 'GET', path: '/services/data/v65.0/ssot/metadata' })).rejects.toThrow(/Invalid target/i);
    expect(runner).not.toHaveBeenCalled();
  });

  it('formats Salesforce REST API error responses and supports loginOrg', async () => {
    const runner: CommandRunner = vi.fn(async (_cmd, args) => {
      if (args[0] === 'org' && args[1] === 'login') {
        expect(args).toContain('--alias');
        expect(args).toContain('new-org');
        expect(args).toContain('--instance-url');
        expect(args).toContain('https://test.salesforce.com');
        return { exitCode: 0, stdout: '{}', stderr: '' };
      }
      if (args[0] === 'org' && args[1] === 'list') {
        return {
          exitCode: 0,
          stderr: '',
          stdout: JSON.stringify({
            result: { sandboxes: [{ alias: 'new-org', username: 'u@test.com', isSandbox: true }] }
          })
        };
      }
      if (args[0] === 'org' && args[1] === 'display') {
        return {
          exitCode: 0,
          stderr: '',
          stdout: JSON.stringify({
            result: { instanceUrl: 'https://test.salesforce.com', accessToken: 'direct-tok' }
          })
        };
      }
      return { exitCode: 1, stdout: '', stderr: 'fail' };
    });

    const fetchImpl: FetchLike = vi.fn(async () => ({
      ok: false,
      status: 400,
      statusText: 'Bad Request',
      text: async () => JSON.stringify([{ errorCode: 'MALFORMED_QUERY', message: 'Unexpected token' }])
    }));

    const transport = new SfSessionTransport({ runner, fetchImpl });
    const loggedIn = await transport.loginOrg({
      alias: 'new-org',
      instanceUrl: 'https://test.salesforce.com'
    });
    expect(loggedIn).toHaveLength(1);
    expect(loggedIn[0].alias).toBe('new-org');

    await expect(
      transport.request('new-org', { method: 'GET', path: '/services/data/v65.0/ssot/metadata' })
    ).rejects.toThrow(/MALFORMED_QUERY: Unexpected token/);
  });

  it('supports logoutOrg and validates orgKey', async () => {
    let remaining = [{ alias: 'old-uat', username: 'u@uat.example.com', isSandbox: true }];
    const runner: CommandRunner = vi.fn(async (_cmd, args) => {
      if (args[0] === 'org' && args[1] === 'logout') {
        expect(args).toEqual(['org', 'logout', '--target-org', 'old-uat', '--no-prompt', '--json']);
        remaining = [];
        return { exitCode: 0, stdout: '{}', stderr: '' };
      }
      if (args[0] === 'org' && args[1] === 'list') {
        return { exitCode: 0, stderr: '', stdout: JSON.stringify({ result: { sandboxes: remaining } }) };
      }
      return { exitCode: 1, stdout: '', stderr: 'fail' };
    });

    const transport = new SfSessionTransport({ runner });
    await expect(transport.logoutOrg({ orgKey: '' })).rejects.toThrow(/required/i);
    await expect(transport.logoutOrg({ orgKey: '--all' })).rejects.toThrow(/Invalid target/i);
    await expect(transport.logoutOrg({ orgKey: 'bad key' })).rejects.toThrow(/Invalid target/i);

    const orgsAfter = await transport.logoutOrg({ orgKey: 'old-uat' });
    expect(orgsAfter).toEqual([]);
  });

  it('recovers from 401 via sf api request rest when sf org display returns the same stale token and evicts cached session', async () => {
    let displayCalls = 0;
    let cliRestCalls = 0;
    let tokenValue = 'stale-tok';

    const runner: CommandRunner = vi.fn(async (_cmd, args) => {
      if (args[0] === 'org' && args[1] === 'display') {
        displayCalls++;
        return {
          exitCode: 0,
          stderr: '',
          stdout: JSON.stringify({
            result: { instanceUrl: 'https://omni.my.salesforce.com', accessToken: tokenValue }
          })
        };
      }
      if (args[0] === 'api' && args[1] === 'request' && args[2] === 'rest') {
        cliRestCalls++;
        // Simulate jsforce refreshing the token on disk during sf api request rest
        tokenValue = 'refreshed-tok';
        return {
          exitCode: 0,
          stderr: '',
          stdout: JSON.stringify({ dataSpaces: [{ name: 'default', label: 'Default' }] })
        };
      }
      return { exitCode: 1, stdout: '', stderr: 'unexpected' };
    });

    let fetchCalls = 0;
    const fetchImpl: FetchLike = vi.fn(async (_url, init) => {
      fetchCalls++;
      if (init?.headers?.Authorization === 'Bearer stale-tok') {
        return {
          ok: false,
          status: 401,
          statusText: 'Unauthorized',
          text: async () => JSON.stringify([{ errorCode: 'INVALID_SESSION_ID', message: 'Session expired or invalid' }])
        };
      }
      return {
        ok: true,
        status: 200,
        statusText: 'OK',
        text: async () => JSON.stringify({ ok: true })
      };
    });

    const transport = new SfSessionTransport({ runner, fetchImpl });

    // First call hits 401 with stale-tok; sf org display returns same stale-tok; sf api request rest recovers.
    const first = await transport.request<{ dataSpaces: Array<{ name: string }> }>('omni', {
      method: 'GET',
      path: '/services/data/v68.0/ssot/data-spaces'
    });
    expect(first.transportMode).toBe('sf-cli-rest');
    expect(first.data.dataSpaces[0].name).toBe('default');
    expect(cliRestCalls).toBe(1);
    expect(fetchCalls).toBe(1); // Did not waste a duplicate fetch with the identical stale token

    // Next call re-acquires the newly refreshed token via sf org display and succeeds over native fetch.
    const second = await transport.request<{ ok: boolean }>('omni', {
      method: 'GET',
      path: '/services/data/v68.0/ssot/metadata'
    });
    expect(second.transportMode).toBe('native-fetch');
    expect(second.data.ok).toBe(true);
    expect(displayCalls).toBe(3);
  });

  it('preserves Salesforce 401 error details and instructs re-authentication when CLI recovery also fails', async () => {
    const runner: CommandRunner = vi.fn(async (_cmd, args) => {
      if (args[0] === 'org' && args[1] === 'display') {
        return {
          exitCode: 0,
          stderr: '',
          stdout: JSON.stringify({
            result: { instanceUrl: 'https://omni.my.salesforce.com', accessToken: 'dead-tok' }
          })
        };
      }
      if (args[0] === 'api' && args[1] === 'request' && args[2] === 'rest') {
        return {
          exitCode: 1,
          stdout: JSON.stringify({ message: 'RefreshTokenAuthError: expired access/refresh token' }),
          stderr: ''
        };
      }
      return { exitCode: 1, stdout: '', stderr: 'unexpected' };
    });

    const fetchImpl: FetchLike = vi.fn(async () => ({
      ok: false,
      status: 401,
      statusText: 'Unauthorized',
      text: async () => JSON.stringify([{ errorCode: 'INVALID_SESSION_ID', message: 'Session expired or invalid' }])
    }));

    const transport = new SfSessionTransport({ runner, fetchImpl });

    await expect(
      transport.request('omni', { method: 'GET', path: '/services/data/v68.0/ssot/data-spaces' })
    ).rejects.toThrow(/Session for "omni" is unauthorized \(401\).*INVALID_SESSION_ID: Session expired or invalid.*Re-authenticate/i);
  });
});
