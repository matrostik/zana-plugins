import { copyFileSync, mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  defaultCommandRunner,
  isSalesforceAuthError,
  parseAliasListResult,
  probeSfCli,
  SalesforceApiError,
  SalesforceAuthError,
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

  it('retries GET requests on 429/502/503/504 honoring Retry-After and exposes SalesforceApiError details', async () => {
    const sleepCalls: number[] = [];
    const runner: CommandRunner = vi.fn(async (_cmd, args) => {
      if (args[0] === 'org' && args[1] === 'display') {
        return {
          exitCode: 0,
          stderr: '',
          stdout: JSON.stringify({ result: { instanceUrl: 'https://acme.my.salesforce.com', accessToken: 'tok-1' } })
        };
      }
      return { exitCode: 1, stdout: '', stderr: 'unexpected' };
    });

    let attempts = 0;
    const fetchImpl: FetchLike = vi.fn(async () => {
      attempts++;
      if (attempts === 1) {
        return {
          ok: false,
          status: 429,
          statusText: 'Too Many Requests',
          headers: { get: (n: string) => (n.toLowerCase() === 'retry-after' ? '2' : null) },
          text: async () => JSON.stringify([{ errorCode: 'REQUEST_LIMIT_EXCEEDED', message: 'Rate limited' }])
        };
      }
      if (attempts === 2) {
        return {
          ok: false,
          status: 503,
          statusText: 'Service Unavailable',
          text: async () => 'Temporarily unavailable'
        };
      }
      return {
        ok: true,
        status: 200,
        statusText: 'OK',
        text: async () => JSON.stringify({ ok: true })
      };
    });

    const transport = new SfSessionTransport({
      runner,
      fetchImpl,
      sleep: async (ms) => {
        sleepCalls.push(ms);
      },
      random: () => 0.5
    });

    const res = await transport.request<{ ok: boolean }>('d360-prod', {
      method: 'GET',
      path: '/services/data/v66.0/ssot/query-sql/qid-1'
    });
    expect(res.data.ok).toBe(true);
    expect(attempts).toBe(3);
    expect(sleepCalls[0]).toBe(2000);
    expect(sleepCalls[1]).toBe(1000);
  });

  it('retries POST only on 429 and fails immediately with SalesforceApiError on 503', async () => {
    const sleepCalls: number[] = [];
    const runner: CommandRunner = vi.fn(async (_cmd, args) => {
      if (args[0] === 'org' && args[1] === 'display') {
        return {
          exitCode: 0,
          stderr: '',
          stdout: JSON.stringify({ result: { instanceUrl: 'https://acme.my.salesforce.com', accessToken: 'tok-1' } })
        };
      }
      return { exitCode: 1, stdout: '', stderr: 'unexpected' };
    });

    let postCalls = 0;
    const fetchImpl: FetchLike = vi.fn(async () => {
      postCalls++;
      if (postCalls === 1) {
        return {
          ok: false,
          status: 429,
          statusText: 'Too Many Requests',
          headers: { get: (n: string) => (n.toLowerCase() === 'retry-after' ? '1' : null) },
          text: async (): Promise<string> => 'Throttle'
        };
      }
      return {
        ok: false,
        status: 503,
        statusText: 'Service Unavailable',
        text: async (): Promise<string> =>
          JSON.stringify([{ errorCode: 'SERVICE_UNAVAILABLE', message: 'Backend overloaded' }])
      };
    });

    const transport = new SfSessionTransport({
      runner,
      fetchImpl,
      sleep: async (ms) => {
        sleepCalls.push(ms);
      },
      random: () => 0.5
    });

    let caught: unknown;
    try {
      await transport.request('d360-prod', {
        method: 'POST',
        path: '/services/data/v66.0/ssot/query-sql',
        body: { sql: 'SELECT 1' }
      });
    } catch (err) {
      caught = err;
    }
    expect(caught).toBeInstanceOf(SalesforceApiError);
    expect((caught as SalesforceApiError).status).toBe(503);
    expect((caught as SalesforceApiError).errorCode).toBe('SERVICE_UNAVAILABLE');
    // 1st attempt returned 429 (retried), 2nd returned 503 (NOT retried for POST)
    expect(postCalls).toBe(2);
    expect(sleepCalls).toEqual([1000]);
  });

  it('parses CLI rest fallback errors into SalesforceApiError and retries GET on 429', async () => {
    const sleepCalls: number[] = [];
    let restCalls = 0;
    const runner: CommandRunner = vi.fn(async (_cmd, args) => {
      if (args[0] === 'org' && args[1] === 'display') {
        return {
          exitCode: 0,
          stderr: '',
          stdout: JSON.stringify({ result: { instanceUrl: 'https://acme.my.salesforce.com', accessToken: '[REDACTED]' } })
        };
      }
      if (args[0] === 'org' && args[1] === 'auth') {
        return { exitCode: 1, stdout: '', stderr: 'Unknown command' };
      }
      if (args[0] === 'api' && args[1] === 'request' && args[2] === 'rest') {
        restCalls++;
        if (restCalls === 1) {
          return {
            exitCode: 1,
            stdout: '',
            stderr: JSON.stringify({ statusCode: 429, message: 'HTTP 429 Too Many Requests' })
          };
        }
        return {
          exitCode: 1,
          stdout: JSON.stringify([{ errorCode: '42704', message: 'Query not found (404)' }]),
          stderr: ''
        };
      }
      return { exitCode: 1, stdout: '', stderr: 'unexpected' };
    });

    const transport = new SfSessionTransport({
      runner,
      sleep: async (ms) => { sleepCalls.push(ms); },
      random: () => 0.5
    });

    let caught: unknown;
    try {
      await transport.request('cli-org', { method: 'GET', path: '/services/data/v66.0/ssot/query-sql/qid-1' });
    } catch (err) {
      caught = err;
    }
    expect(caught).toBeInstanceOf(SalesforceApiError);
    expect((caught as SalesforceApiError).status).toBe(404);
    expect((caught as SalesforceApiError).errorCode).toBe('42704');
    expect(restCalls).toBe(2);
    expect(sleepCalls).toEqual([500]);
  });

  it('combines trimmed stdout/stderr and ignores incidental numbers like 503 or 404 without HTTP status context', async () => {
    const sleepCalls: number[] = [];
    let restCalls = 0;
    const runner: CommandRunner = vi.fn(async (_cmd, args) => {
      if (args[0] === 'org' && args[1] === 'display') {
        return { exitCode: 0, stderr: '', stdout: JSON.stringify({ result: { instanceUrl: 'https://acme.my.salesforce.com', accessToken: '[REDACTED]' } }) };
      }
      if (args[0] === 'org' && args[1] === 'auth') return { exitCode: 1, stdout: '', stderr: 'Unknown command' };
      if (args[0] === 'api' && args[1] === 'request' && args[2] === 'rest') {
        restCalls++;
        if (restCalls === 1) {
          // Whitespace-only stdout must NOT discard stderr containing HTTP 503 context
          return { exitCode: 1, stdout: '  \n', stderr: 'HTTP 503 Service Unavailable' };
        }
        // Bare numbers (503 / 404 / 502) without HTTP status context must stay status=500 and NOT retry
        return { exitCode: 1, stdout: 'query q-404 failed at row 503 offset=502', stderr: '' };
      }
      return { exitCode: 1, stdout: '', stderr: 'unexpected' };
    });

    const transport = new SfSessionTransport({
      runner,
      sleep: async (ms) => { sleepCalls.push(ms); },
      random: () => 0.5
    });

    let caught: unknown;
    try {
      await transport.request('cli-org', { method: 'GET', path: '/services/data/v66.0/ssot/query-sql/q-404' });
    } catch (err) {
      caught = err;
    }
    expect(caught).toBeInstanceOf(SalesforceApiError);
    expect((caught as SalesforceApiError).status).toBe(500);
    expect(restCalls).toBe(2);
    expect(sleepCalls).toEqual([500]);
  });

  it('enforces req.timeoutMs deadline across retry sleeps and follow-up attempts', async () => {
    let clock = 0;
    const sleepCalls: number[] = [];
    const runner: CommandRunner = vi.fn(async (_cmd, args) => {
      if (args[0] === 'org' && args[1] === 'display') {
        return { exitCode: 0, stderr: '', stdout: JSON.stringify({ result: { instanceUrl: 'https://acme.my.salesforce.com', accessToken: 'tok-1' } }) };
      }
      return { exitCode: 1, stdout: '', stderr: 'unexpected' };
    });

    let fetchAttempt = 0;
    const fetchImpl: FetchLike = vi.fn(async () => {
      fetchAttempt++;
      clock += 600;
      return {
        ok: false,
        status: 429,
        statusText: 'Too Many Requests',
        headers: { get: () => (fetchAttempt === 1 ? '0.4' : '5') },
        text: async () => 'Rate limited'
      };
    });

    const transport = new SfSessionTransport({
      runner,
      fetchImpl,
      now: () => clock,
      sleep: async (ms) => {
        sleepCalls.push(ms);
        clock += ms;
      }
    });

    // Total budget 1500ms: attempt 1 takes 600ms + sleeps 400ms (remaining 500ms); attempt 2 takes 600ms (elapsed 1600ms) -> abort retry immediately
    await expect(
      transport.request('d360-prod', { method: 'GET', path: '/services/data/v66.0/ssot/query-sql/qid-dl', timeoutMs: 1500 })
    ).rejects.toThrow(/Rate limited|429/);
    expect(fetchAttempt).toBe(2);
    expect(sleepCalls).toEqual([400]);
  });

  describe('credential failures', () => {
    function displayOk(): { exitCode: number; stdout: string; stderr: string } {
      return {
        exitCode: 0,
        stderr: '',
        stdout: JSON.stringify({ result: { instanceUrl: 'https://acme.my.salesforce.com', accessToken: 'tok' } })
      };
    }

    it('throws SalesforceAuthError pointing to "Refresh credentials" when a refreshed token is still rejected', async () => {
      const runner: CommandRunner = vi.fn(async (_cmd, args) =>
        args[0] === 'org' && args[1] === 'display' ? displayOk() : { exitCode: 1, stdout: '', stderr: 'unexpected' }
      );
      const fetchImpl: FetchLike = vi.fn(async () => ({
        ok: false,
        status: 401,
        statusText: 'Unauthorized',
        text: async () => '[{"errorCode":"INVALID_SESSION_ID"}]'
      }));
      const transport = new SfSessionTransport({ runner, fetchImpl });

      const err = await transport.request('d360-uat', { method: 'GET', path: '/services/data' }).catch((e) => e);
      expect(isSalesforceAuthError(err)).toBe(true);
      expect((err as SalesforceAuthError).orgKey).toBe('d360-uat');
      expect((err as Error).message).toMatch(/Salesforce session for "d360-uat" has expired.*Refresh credentials/);
      // Initial token + exactly one forced refresh.
      expect(fetchImpl).toHaveBeenCalledTimes(2);
    });

    it('classifies sf CLI REST fallback auth failures (expired refresh token) as SalesforceAuthError', async () => {
      const runner: CommandRunner = vi.fn(async (_cmd, args) => {
        if (args[0] === 'org' && args[1] === 'display') {
          return { exitCode: 1, stdout: '', stderr: 'Error authenticating with the refresh token due to: expired access/refresh token' };
        }
        if (args[0] === 'api') {
          return {
            exitCode: 1,
            stdout: JSON.stringify({ name: 'RefreshTokenAuthError', message: 'Error authenticating with the refresh token' }),
            stderr: ''
          };
        }
        return { exitCode: 1, stdout: '', stderr: 'unexpected' };
      });
      const transport = new SfSessionTransport({ runner, fetchImpl: vi.fn() as unknown as FetchLike });

      await expect(transport.request('d360-uat', { method: 'GET', path: '/services/data' })).rejects.toBeInstanceOf(
        SalesforceAuthError
      );
    });

    it('keeps non-auth CLI REST failures as plain SalesforceApiError', async () => {
      const runner: CommandRunner = vi.fn(async (_cmd, args) => {
        if (args[0] === 'org' && args[1] === 'display') return { exitCode: 1, stdout: '', stderr: 'boom' };
        return { exitCode: 1, stdout: JSON.stringify({ status: 403, message: 'Insufficient privileges' }), stderr: '' };
      });
      const transport = new SfSessionTransport({ runner, fetchImpl: vi.fn() as unknown as FetchLike });

      const err = await transport.request('d360-uat', { method: 'GET', path: '/services/data' }).catch((e) => e);
      expect(err).toBeInstanceOf(SalesforceApiError);
      expect(isSalesforceAuthError(err)).toBe(false);
    });

    it('loginOrgWeb reports the authenticated identity and omits --alias when none is given', async () => {
      const calls: string[][] = [];
      const runner: CommandRunner = vi.fn(async (_cmd, args) => {
        calls.push([...args]);
        if (args[0] === 'org' && args[1] === 'login') {
          return {
            exitCode: 0,
            stderr: '',
            stdout: JSON.stringify({ result: { username: 'dev@uat.example.com', orgId: '00D000000000001AAA' } })
          };
        }
        return { exitCode: 0, stderr: '', stdout: JSON.stringify({ result: { nonScratchOrgs: [] } }) };
      });
      const transport = new SfSessionTransport({ runner });

      const res = await transport.loginOrgWeb({ instanceUrl: 'https://acme--uat.sandbox.my.salesforce.com' });
      expect(res.identity).toEqual({ username: 'dev@uat.example.com', orgId: '00D000000000001AAA' });
      expect(calls[0]).toEqual([
        'org',
        'login',
        'web',
        '--json',
        '--instance-url',
        'https://acme--uat.sandbox.my.salesforce.com'
      ]);
    });

    it('setOrgAlias repoints an alias with sf alias set', async () => {
      const calls: string[][] = [];
      const runner: CommandRunner = vi.fn(async (_cmd, args) => {
        calls.push([...args]);
        return { exitCode: 0, stderr: '', stdout: JSON.stringify({ status: 0, result: [] }) };
      });
      const transport = new SfSessionTransport({ runner });

      await transport.setOrgAlias({ alias: 'd360-uat', username: 'other@uat.example.com' });
      expect(calls).toEqual([['alias', 'set', 'd360-uat=other@uat.example.com', '--json']]);
    });

    it('setOrgAlias rejects unsafe values and surfaces CLI failures', async () => {
      const runner: CommandRunner = vi.fn(async () => ({
        exitCode: 1,
        stderr: '',
        stdout: JSON.stringify({ status: 1, message: 'Alias set failed' })
      }));
      const transport = new SfSessionTransport({ runner });

      await expect(transport.setOrgAlias({ alias: 'a=b', username: 'u@x.com' })).rejects.toThrow(/alias/i);
      await expect(transport.setOrgAlias({ alias: 'uat', username: '--target-org' })).rejects.toThrow(/username/);
      await expect(transport.setOrgAlias({ alias: 'uat', username: 'u@x.com other=1' })).rejects.toThrow(/username/);
      expect(runner).not.toHaveBeenCalled();
      await expect(transport.setOrgAlias({ alias: 'uat', username: 'u@x.com' })).rejects.toThrow(/Alias set failed/);
    });

    it('parseAliasListResult accepts both alias and key shapes and skips junk', () => {
      expect(
        parseAliasListResult({
          result: [
            { alias: 'uat', value: 'dev@uat.example.com' },
            { key: ' old-uat ', value: 'dev@uat.example.com' },
            { alias: 'no-user' },
            null,
            'junk'
          ]
        })
      ).toEqual([
        { alias: 'uat', username: 'dev@uat.example.com' },
        { alias: 'old-uat', username: 'dev@uat.example.com' }
      ]);
      expect(parseAliasListResult({ result: 'nope' })).toEqual([]);
      expect(parseAliasListResult(null)).toEqual([]);
    });

    it('listAliases runs sf alias list and surfaces CLI failures', async () => {
      let exitCode = 0;
      const calls: string[][] = [];
      const runner: CommandRunner = vi.fn(async (_cmd, args) => {
        calls.push([...args]);
        return exitCode === 0
          ? { exitCode, stderr: '', stdout: JSON.stringify({ status: 0, result: [{ alias: 'uat', value: 'u@x.com' }] }) }
          : { exitCode, stderr: '', stdout: JSON.stringify({ status: 1, message: 'No aliases file' }) };
      });
      const transport = new SfSessionTransport({ runner });

      await expect(transport.listAliases()).resolves.toEqual([{ alias: 'uat', username: 'u@x.com' }]);
      expect(calls).toEqual([['alias', 'list', '--json']]);
      exitCode = 1;
      await expect(transport.listAliases()).rejects.toThrow(/No aliases file/);
    });
  });
});
