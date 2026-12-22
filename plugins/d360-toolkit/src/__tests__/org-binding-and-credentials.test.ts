import { describe, expect, it } from 'vitest';
import createPlugin from '../../server.ts';
import {
  SalesforceApiError,
  SalesforceAuthError,
  type ConnectRequest,
  type ConnectResponse,
  type SfTransport,
  type SfWebLoginResult
} from '../server/sf-transport.ts';
import type { ProjectWorkbenchState, RefreshCredentialsResult, SfOrgSummary } from '../shared/types.ts';
import { createFakeHost } from './fake-host.ts';

const UAT_ORG: SfOrgSummary = {
  alias: 'd360-uat',
  username: 'dev@uat.example.com',
  orgId: '00D000000000001AAA',
  instanceUrl: 'https://acme--uat.sandbox.my.salesforce.com',
  environment: 'sandbox',
  isProd: false,
  apiVersion: 'v65.0',
  defaultDataspace: 'default'
};

type RequestHandler = (orgKey: string, req: ConnectRequest) => ConnectResponse | Promise<ConnectResponse>;

function ok<T>(data: T): ConnectResponse<T> {
  return { status: 200, data, byteLength: 10, latencyMs: 1, transportMode: 'native-fetch' };
}

const defaultHandler: RequestHandler = (_org, req) =>
  req.path.includes('/ssot/data-spaces') ? ok({ dataSpaces: [{ name: 'default', label: 'Default' }] }) : ok([]);

function createTransport(options: {
  handler?: RequestHandler;
  detectedOrg?: string | null;
  login?: (opts: { alias?: string; instanceUrl?: string }) => SfWebLoginResult['identity'];
} = {}) {
  const orgs: SfOrgSummary[] = [{ ...UAT_ORG }];
  const cleared: string[] = [];
  const logins: Array<{ alias?: string; instanceUrl?: string }> = [];
  const aliasSets: Array<{ alias: string; username: string }> = [];
  const cliAliases: Array<{ alias: string; username: string }> = [];
  const calls = { listAliases: 0, listOrgs: 0, failListOrgs: false };
  const transport: SfTransport & {
    calls: typeof calls;
    orgs: SfOrgSummary[];
    cleared: string[];
    logins: typeof logins;
    aliasSets: typeof aliasSets;
    cliAliases: typeof cliAliases;
  } = {
    calls,
    orgs,
    cleared,
    logins,
    aliasSets,
    cliAliases,
    async listOrgs() {
      calls.listOrgs += 1;
      if (calls.failListOrgs) throw new Error('sf CLI unavailable');
      return orgs;
    },
    async loginOrg() {
      return orgs;
    },
    async loginOrgWeb(opts) {
      logins.push({ alias: opts.alias, instanceUrl: opts.instanceUrl });
      return { identity: options.login ? options.login(opts) : null, orgs };
    },
    async logoutOrg() {
      return orgs;
    },
    async request<T = unknown>(orgKey: string, req: ConnectRequest): Promise<ConnectResponse<T>> {
      return (await (options.handler ?? defaultHandler)(orgKey, req)) as ConnectResponse<T>;
    },
    detectProjectDefaultOrg(projectPath: string | null) {
      if (!projectPath) return null;
      return options.detectedOrg === undefined ? 'd360-uat' : options.detectedOrg;
    },
    clearSessionCache(orgKey?: string) {
      cleared.push(orgKey ?? '*');
    },
    async setOrgAlias(opts) {
      await new Promise((resolve) => setTimeout(resolve, 5));
      aliasSets.push({ alias: opts.alias, username: opts.username });
    },
    async listAliases() {
      calls.listAliases += 1;
      return [...cliAliases, ...orgs.filter((o) => o.alias).map((o) => ({ alias: o.alias!, username: o.username }))];
    }
  };
  return transport;
}

const PROJECTS = [
  { id: 'proj-a', name: 'Loyalty Journeys', path: '/repos/a' },
  { id: 'proj-b', name: 'Web Personalization', path: '/repos/b' },
  { id: 'proj-c', name: 'Churn Model QA', path: '/repos/c' }
];

async function setup(transport: SfTransport, projects = PROJECTS) {
  const host = createFakeHost({ projects });
  const plugin = await createPlugin(host.zcc, { transport, sleep: async () => {} });
  return Object.assign(host, { store: plugin.store });
}

/** Query history is the evidence that a pre-upgrade project really used an org. */
function recordQuery(store: Awaited<ReturnType<typeof setup>>['store'], projectId: string, orgKey: string) {
  store.recordHistory({
    projectId,
    orgKey,
    dataspace: 'default',
    sql: 'SELECT 1',
    status: 'FINISHED',
    rowCount: 1,
    latencyMs: 1
  });
}

const BROKEN = (org: string): never => {
  throw new SalesforceAuthError(org);
};

async function stageMismatch(
  host: Awaited<ReturnType<typeof setup>>,
  orgKey = 'd360-uat',
  projectId: string | undefined = 'proj-a'
) {
  const res = await host.callRpc<RefreshCredentialsResult>('orgs.refreshCredentials', {
    orgKey,
    projectId,
    allowInteractive: true
  });
  if (res.outcome !== 'identity-mismatch') throw new Error(`expected a mismatch, got ${res.outcome}`);
  return res;
}

describe('explicit project org binding', () => {
  it('suggests the .sf target-org without binding it, and agent tools refuse to guess', async () => {
    const host = await setup(createTransport());

    const wb = await host.callRpc<ProjectWorkbenchState>('workbench.load', { projectId: 'proj-a' });
    expect(wb.binding.orgKey).toBeNull();
    expect(wb.binding.detectedSfDefaultOrg).toBe('d360-uat');

    await expect(
      host.agentTools.get('d360_query_sql')!.execute({ sql: 'SELECT 1' }, { projectId: 'proj-a' })
    ).rejects.toThrow(/No Salesforce org is bound to this project \(detected sf target-org "d360-uat"/);

    const cli = await host.runCli('d360', ['dataspaces'], { projectId: 'proj-a' });
    expect(cli.exitCode).toBe(1);
    expect(cli.stderr).toMatch(/No Salesforce org is bound/);
  });

  it('still honours an explicit org argument on an unbound project', async () => {
    const host = await setup(createTransport());
    const res = (await host.agentTools.get('d360_list_dataspaces')!.execute(
      { org: 'd360-uat' },
      { projectId: 'proj-a' }
    )) as { org: string };
    expect(res.org).toBe('d360-uat');
  });

  it('omits the detected-org hint when no .sf config exists', async () => {
    const host = await setup(createTransport({ detectedOrg: null }));
    await expect(
      host.agentTools.get('d360_list_dataspaces')!.execute({}, { projectId: 'proj-a' })
    ).rejects.toThrow(/^No Salesforce org is bound to this project\. Open D360 Toolkit/);
  });

  it('migrates a pre-existing project whose history used the detected org, exactly once', async () => {
    const host = await setup(createTransport());
    // Simulates a project used before the upgrade (implicit .sf fallback): it ran a query on the org.
    recordQuery(host.store, 'proj-a', 'd360-uat');

    const wb = await host.callRpc<ProjectWorkbenchState>('workbench.load', { projectId: 'proj-a' });
    expect(wb.binding.orgKey).toBe('d360-uat');
    expect(host.logs.some((l) => l.level === 'info' && l.message.includes('persisted previously implicit'))).toBe(true);

    // An explicit unbind afterwards must stick — the migration never re-runs.
    await host.callRpc('orgs.bindProject', { projectId: 'proj-a', orgKey: null });
    const wb2 = await host.callRpc<ProjectWorkbenchState>('workbench.load', { projectId: 'proj-a' });
    expect(wb2.binding.orgKey).toBeNull();
  });

  it('retries the migration when the project path could not be resolved yet', async () => {
    const pathless = PROJECTS.map((p) => (p.id === 'proj-a' ? { ...p, path: null as unknown as string } : p));
    const host = await setup(createTransport(), pathless);
    recordQuery(host.store, 'proj-a', 'd360-uat');

    const first = await host.callRpc<ProjectWorkbenchState>('workbench.load', { projectId: 'proj-a' });
    expect(first.binding.orgKey).toBeNull();

    // Once the host reports the path, the one-time migration still runs.
    host.projects.splice(0, 1, { ...PROJECTS[0] });
    const second = await host.callRpc<ProjectWorkbenchState>('workbench.load', { projectId: 'proj-a' });
    expect(second.binding.orgKey).toBe('d360-uat');
  });

  it('migrates on a cold start when history was recorded under the username of the detected alias', async () => {
    const host = await setup(createTransport());
    recordQuery(host.store, 'proj-a', 'dev@uat.example.com');

    const wb = await host.callRpc<ProjectWorkbenchState>('workbench.load', { projectId: 'proj-a' });
    expect(wb.binding.orgKey).toBe('d360-uat');
  });

  it('retries the migration when the sf CLI cannot resolve the detected alias yet', async () => {
    const transport = createTransport();
    transport.calls.failListOrgs = true;
    const host = await setup(transport);
    recordQuery(host.store, 'proj-a', 'dev@uat.example.com');

    expect((await host.callRpc<ProjectWorkbenchState>('workbench.load', { projectId: 'proj-a' })).binding.orgKey).toBeNull();
    transport.calls.failListOrgs = false;
    expect((await host.callRpc<ProjectWorkbenchState>('workbench.load', { projectId: 'proj-a' })).binding.orgKey).toBe(
      'd360-uat'
    );
  });

  it('does not migrate a project that only has (auto-created) SQL tabs or history on another org', async () => {
    const host = await setup(createTransport());
    await host.callRpc('workbench.saveTab', { projectId: 'proj-a', title: 'Untitled.sql', sql: '' });
    recordQuery(host.store, 'proj-b', 'some-other-org');

    expect((await host.callRpc<ProjectWorkbenchState>('workbench.load', { projectId: 'proj-a' })).binding.orgKey).toBeNull();
    expect((await host.callRpc<ProjectWorkbenchState>('workbench.load', { projectId: 'proj-b' })).binding.orgKey).toBeNull();
  });

  it('does not migrate brand-new projects, even after they gain artifacts', async () => {
    const host = await setup(createTransport());
    await host.callRpc('workbench.load', { projectId: 'proj-b' });
    await host.callRpc('workbench.saveTab', { projectId: 'proj-b', title: 'New.sql', sql: 'SELECT 1' });
    const wb = await host.callRpc<ProjectWorkbenchState>('workbench.load', { projectId: 'proj-b' });
    expect(wb.binding.orgKey).toBeNull();
  });

  it('reports other projects sharing an org (by alias or username), excluding the current project', async () => {
    const host = await setup(createTransport());
    await host.callRpc('orgs.bindProject', { projectId: 'proj-a', orgKey: 'd360-uat' });
    await host.callRpc('orgs.bindProject', { projectId: 'proj-b', orgKey: 'dev@uat.example.com' });
    await host.callRpc('orgs.bindProject', { projectId: 'proj-c', orgKey: 'd360-uat' });

    const realList = host.zcc.sdk.projects.list;
    let listCalls = 0;
    host.zcc.sdk.projects.list = async () => {
      listCalls++;
      return realList();
    };
    const orgs = await host.callRpc<SfOrgSummary[]>('orgs.list', { projectId: 'proj-a' });
    // One call resolves proj-a's path, one bulk call names every sharing project (no N+1).
    expect(listCalls).toBe(2);
    expect(orgs[0].usedByProjects).toEqual([
      { id: 'proj-c', name: 'Churn Model QA' },
      { id: 'proj-b', name: 'Web Personalization' }
    ]);

    await host.callRpc('orgs.bindProject', { projectId: 'proj-c', orgKey: null });
    const after = await host.callRpc<SfOrgSummary[]>('orgs.list', { projectId: 'proj-a' });
    expect(after[0].usedByProjects).toEqual([{ id: 'proj-b', name: 'Web Personalization' }]);
  });

  it('counts projects bound through a second CLI alias of the same username', async () => {
    const transport = createTransport();
    transport.cliAliases.push({ alias: 'uat-old', username: 'dev@uat.example.com' });
    const host = await setup(transport);
    await host.callRpc('orgs.bindProject', { projectId: 'proj-b', orgKey: 'uat-old' });

    const orgs = await host.callRpc<SfOrgSummary[]>('orgs.list', { projectId: 'proj-a' });
    expect(orgs[0].usedByProjects).toEqual([{ id: 'proj-b', name: 'Web Personalization' }]);
  });
});

describe('orgs.refreshCredentials', () => {
  it('refreshes silently when the CLI can mint a new token', async () => {
    const transport = createTransport();
    const host = await setup(transport);

    const res = await host.callRpc<RefreshCredentialsResult>('orgs.refreshCredentials', {
      orgKey: 'd360-uat',
      projectId: 'proj-a',
      allowInteractive: true
    });
    expect(res).toEqual({ outcome: 'refreshed', orgKey: 'd360-uat' });
    expect(transport.cleared).toEqual(expect.arrayContaining(['d360-uat', 'dev@uat.example.com']));
    expect(transport.logins).toHaveLength(0);
  });

  it('never opens a browser login unless allowInteractive is set', async () => {
    const transport = createTransport({
      handler: () => {
        throw new SalesforceAuthError('d360-uat');
      }
    });
    const host = await setup(transport);

    await expect(host.callRpc('orgs.refreshCredentials', { orgKey: 'd360-uat' })).rejects.toThrow(
      /Refresh credentials/
    );
    expect(transport.logins).toHaveLength(0);
  });

  it('re-authenticates in the browser (instance URL kept, alias untouched) when the session is broken', async () => {
    let broken = true;
    const transport = createTransport({
      handler: (org, req) => {
        if (broken) throw new SalesforceAuthError(org);
        return defaultHandler(org, req);
      },
      login: () => {
        broken = false;
        return { username: 'dev@uat.example.com', orgId: '00D000000000001' };
      }
    });
    const host = await setup(transport);

    const res = await host.callRpc<RefreshCredentialsResult>('orgs.refreshCredentials', {
      orgKey: 'd360-uat',
      allowInteractive: true
    });
    expect(res).toEqual({ outcome: 'reauthenticated', orgKey: 'd360-uat' });
    // No --alias: the alias is only repointed after the identity check (see confirmCredentialIdentity).
    expect(transport.logins).toEqual([
      { alias: undefined, instanceUrl: 'https://acme--uat.sandbox.my.salesforce.com' }
    ]);
    expect(transport.aliasSets).toHaveLength(0);
  });

  it('flags a re-login as a different user without repointing the alias until confirmed', async () => {
    const transport = createTransport({
      handler: BROKEN,
      login: () => ({ username: 'other.user@uat.example.com', orgId: '00D000000000001AAA' })
    });
    const host = await setup(transport);
    await host.callRpc('orgs.bindProject', { projectId: 'proj-b', orgKey: 'd360-uat' });

    const res = await stageMismatch(host);
    expect(res).toMatchObject({
      expected: { username: 'dev@uat.example.com' },
      actual: { username: 'other.user@uat.example.com' },
      sharedWith: [{ id: 'proj-b', name: 'Web Personalization' }]
    });
    expect(res.confirmationId).toEqual(expect.any(String));
    expect(transport.aliasSets).toHaveLength(0);

    const clearedBefore = transport.cleared.length;
    await expect(
      host.callRpc('orgs.confirmCredentialIdentity', {
        orgKey: 'd360-uat',
        confirmationId: res.confirmationId,
        projectId: 'proj-a'
      })
    ).resolves.toEqual({ orgKey: 'd360-uat', previousOrgKey: 'd360-uat', reboundProjectIds: [] });
    expect(transport.aliasSets).toEqual([{ alias: 'd360-uat', username: 'other.user@uat.example.com' }]);
    expect(transport.cleared.length).toBeGreaterThan(clearedBefore);

    // The confirmation is one-time.
    await expect(
      host.callRpc('orgs.confirmCredentialIdentity', {
        orgKey: 'd360-uat',
        confirmationId: res.confirmationId,
        projectId: 'proj-a'
      })
    ).rejects.toThrow(/no longer pending/);
  });

  it('rejects a confirmation superseded by a newer login of the same org', async () => {
    const users = ['first@uat.example.com', 'second@uat.example.com'];
    const transport = createTransport({ handler: BROKEN, login: () => ({ username: users.shift()! }) });
    const host = await setup(transport);

    const first = await stageMismatch(host, 'd360-uat', 'proj-a');
    const second = await stageMismatch(host, 'd360-uat', 'proj-b');

    await expect(
      host.callRpc('orgs.confirmCredentialIdentity', {
        orgKey: 'd360-uat',
        confirmationId: first.confirmationId,
        projectId: 'proj-a'
      })
    ).rejects.toThrow(/no longer pending/);
    expect(transport.aliasSets).toHaveLength(0);

    // Only the project that started the current login may confirm it.
    await expect(
      host.callRpc('orgs.confirmCredentialIdentity', {
        orgKey: 'd360-uat',
        confirmationId: second.confirmationId,
        projectId: 'proj-a'
      })
    ).rejects.toThrow(/started from another project/);
    await host.callRpc('orgs.confirmCredentialIdentity', {
      orgKey: 'd360-uat',
      confirmationId: second.confirmationId,
      projectId: 'proj-b'
    });
    expect(transport.aliasSets).toEqual([{ alias: 'd360-uat', username: 'second@uat.example.com' }]);
  });

  it('discards a staged login on Dismiss and on Remove', async () => {
    const transport = createTransport({ handler: BROKEN, login: () => ({ username: 'other@uat.example.com' }) });
    const host = await setup(transport);

    const dismissed = await stageMismatch(host);
    await expect(
      host.callRpc('orgs.dismissCredentialIdentity', { orgKey: 'd360-uat', confirmationId: dismissed.confirmationId })
    ).resolves.toEqual({ dismissed: true, heldOrgKeys: [] });
    await expect(
      host.callRpc('orgs.confirmCredentialIdentity', {
        orgKey: 'd360-uat',
        confirmationId: dismissed.confirmationId,
        projectId: 'proj-a'
      })
    ).rejects.toThrow(/no longer pending/);

    const removed = await stageMismatch(host);
    await host.callRpc('orgs.disconnect', { orgKey: 'd360-uat', projectId: 'proj-a' });
    await expect(
      host.callRpc('orgs.confirmCredentialIdentity', {
        orgKey: 'd360-uat',
        confirmationId: removed.confirmationId,
        projectId: 'proj-a'
      })
    ).rejects.toThrow(/no longer pending/);
    expect(transport.aliasSets).toHaveLength(0);
  });

  it('expires a staged login that was never confirmed', async () => {
    let now = 1_000;
    const transport = createTransport({ handler: BROKEN, login: () => ({ username: 'other@uat.example.com' }) });
    const host = createFakeHost({ projects: PROJECTS });
    await createPlugin(host.zcc, { transport, sleep: async () => {}, now: () => now });

    const res = await host.callRpc<Extract<RefreshCredentialsResult, { outcome: 'identity-mismatch' }>>(
      'orgs.refreshCredentials',
      { orgKey: 'd360-uat', projectId: 'proj-a', allowInteractive: true }
    );
    now += 16 * 60 * 1000;
    await expect(
      host.callRpc('orgs.confirmCredentialIdentity', {
        orgKey: 'd360-uat',
        confirmationId: res.confirmationId,
        projectId: 'proj-a'
      })
    ).rejects.toThrow(/no longer pending/);
  });

  it('"Try again" goes straight to the browser and still compares against the original user', async () => {
    const users = ['other.user@uat.example.com', 'dev@uat.example.com'];
    let probes = 0;
    const transport = createTransport({
      handler: (org) => {
        probes++;
        throw new SalesforceAuthError(org);
      },
      login: () => ({ username: users.shift()!, orgId: '00D000000000001AAA' })
    });
    const host = await setup(transport);

    const first = await host.callRpc<RefreshCredentialsResult>('orgs.refreshCredentials', {
      orgKey: 'd360-uat',
      allowInteractive: true
    });
    expect(first.outcome).toBe('identity-mismatch');
    const probesAfterFirst = probes;

    const retry = await host.callRpc<RefreshCredentialsResult>('orgs.refreshCredentials', {
      orgKey: 'd360-uat',
      allowInteractive: true,
      forceInteractive: true
    });
    expect(retry).toEqual({ outcome: 'reauthenticated', orgKey: 'd360-uat' });
    expect(probes).toBe(probesAfterFirst);
    expect(transport.logins).toHaveLength(2);
    expect(transport.aliasSets).toHaveLength(0);
  });

  it('reuses the remembered instance URL when the org has dropped out of sf org list', async () => {
    const transport = createTransport({ handler: BROKEN, login: () => ({ username: 'dev@uat.example.com' }) });
    const host = await setup(transport);
    await host.callRpc('orgs.list', { projectId: 'proj-a' });
    transport.orgs.splice(0); // auth file removed

    const res = await host.callRpc<RefreshCredentialsResult>('orgs.refreshCredentials', {
      orgKey: 'd360-uat',
      projectId: 'proj-a',
      allowInteractive: true
    });
    expect(res.outcome).toBe('reauthenticated');
    expect(transport.logins).toEqual([{ alias: undefined, instanceUrl: 'https://acme--uat.sandbox.my.salesforce.com' }]);
  });

  it('treats an unknown previous identity as a mismatch the user must confirm', async () => {
    const transport = createTransport({
      handler: (org) => {
        throw new SalesforceAuthError(org);
      },
      login: () => ({ username: 'someone@uat.example.com' })
    });
    transport.listOrgs = async () => [];
    const host = await setup(transport);

    const res = await host.callRpc<RefreshCredentialsResult>('orgs.refreshCredentials', {
      orgKey: 'ghost-alias',
      allowInteractive: true
    });
    expect(res).toMatchObject({
      outcome: 'identity-mismatch',
      expected: null,
      actual: { username: 'someone@uat.example.com' }
    });
  });

  it('rebinds every project bound to the old username on "Keep new login"', async () => {
    const transport = createTransport({
      handler: BROKEN,
      login: () => ({ username: 'new.user@uat.example.com', orgId: '00D000000000001AAA' })
    });
    const host = await setup(transport);
    await host.callRpc('orgs.bindProject', { projectId: 'proj-a', orgKey: 'dev@uat.example.com' });
    await host.callRpc('orgs.bindProject', { projectId: 'proj-b', orgKey: 'dev@uat.example.com' });
    await host.callRpc('orgs.bindProject', { projectId: 'proj-c', orgKey: 'd360-uat' });

    const res = await stageMismatch(host, 'dev@uat.example.com', 'proj-a');
    // Only projects bound to the exact username switch; proj-c keeps using the alias.
    expect(res.sharedWith.map((p) => p.id)).toEqual(['proj-b']);
    expect(res.credentialsReplaced).toBe(false);

    const confirmed = await host.callRpc<{ orgKey: string; reboundProjectIds: string[] }>(
      'orgs.confirmCredentialIdentity',
      { orgKey: 'dev@uat.example.com', confirmationId: res.confirmationId, projectId: 'proj-a' }
    );
    expect(confirmed.orgKey).toBe('new.user@uat.example.com');
    expect(confirmed.reboundProjectIds.sort()).toEqual(['proj-a', 'proj-b']);
    expect(transport.aliasSets).toHaveLength(0);
    for (const projectId of ['proj-a', 'proj-b']) {
      const wb = await host.callRpc<ProjectWorkbenchState>('workbench.load', { projectId });
      expect(wb.binding.orgKey).toBe('new.user@uat.example.com');
    }
    const untouched = await host.callRpc<ProjectWorkbenchState>('workbench.load', { projectId: 'proj-c' });
    expect(untouched.binding.orgKey).toBe('d360-uat');
  });

  it('applies a confirmation once even when two confirms race', async () => {
    const transport = createTransport({ handler: BROKEN, login: () => ({ username: 'other@uat.example.com' }) });
    const host = await setup(transport);
    const res = await stageMismatch(host);
    const confirm = () =>
      host.callRpc('orgs.confirmCredentialIdentity', {
        orgKey: 'd360-uat',
        confirmationId: res.confirmationId,
        projectId: 'proj-a'
      });

    const results = await Promise.allSettled([confirm(), confirm()]);
    expect(results.map((r) => r.status).sort()).toEqual(['fulfilled', 'rejected']);
    expect(transport.aliasSets).toHaveLength(1);
  });

  it('keeps a confirmation retryable when applying it fails', async () => {
    const transport = createTransport({ handler: BROKEN, login: () => ({ username: 'other@uat.example.com' }) });
    let failNext = true;
    const setOrgAlias = transport.setOrgAlias!.bind(transport);
    transport.setOrgAlias = async (opts) => {
      if (failNext) {
        failNext = false;
        throw new Error('alias file locked');
      }
      return setOrgAlias(opts);
    };
    const host = await setup(transport);
    const res = await stageMismatch(host);
    const args = { orgKey: 'd360-uat', confirmationId: res.confirmationId, projectId: 'proj-a' };

    await expect(host.callRpc('orgs.confirmCredentialIdentity', args)).rejects.toThrow(/alias file locked/);
    await expect(host.callRpc('orgs.confirmCredentialIdentity', args)).resolves.toMatchObject({ orgKey: 'd360-uat' });
  });

  it('blocks an org whose live sf credentials were replaced by a login to another org until confirmed', async () => {
    // Same username, new org id (e.g. a refreshed sandbox): the CLI overwrote the username's auth file.
    const transport = createTransport({
      handler: BROKEN,
      login: () => {
        transport.orgs[0] = { ...transport.orgs[0], orgId: '00D000000000999AAA' };
        return { username: 'dev@uat.example.com', orgId: '00D000000000999AAA' };
      }
    });
    transport.cliAliases.push({ alias: 'uat-old', username: 'dev@uat.example.com' });
    const host = await setup(transport);
    await host.callRpc('orgs.bindProject', { projectId: 'proj-a', orgKey: 'd360-uat' });
    await host.callRpc('orgs.bindProject', { projectId: 'proj-b', orgKey: 'uat-old' });

    const res = await stageMismatch(host);
    expect(res.credentialsReplaced).toBe(true);
    expect(res.sharedWith.map((p) => p.id)).toEqual(['proj-b']);

    // Nothing reaches Salesforce through any key of that username, even after Dismiss.
    transport.request = async () => ok([]) as never;
    const dismissed = await host.callRpc<{ heldOrgKeys: string[] }>('orgs.dismissCredentialIdentity', {
      orgKey: 'd360-uat',
      confirmationId: res.confirmationId
    });
    expect(dismissed.heldOrgKeys.sort()).toEqual(['d360-uat', 'dev@uat.example.com', 'uat-old']);
    for (const [projectId, orgKey] of [
      ['proj-a', 'd360-uat'],
      ['proj-b', 'uat-old']
    ]) {
      await expect(host.callRpc('dataspaces.list', { projectId, orgKey })).rejects.toThrow(/switched to a different org/);
    }
    // A silent refresh must not bless the unconfirmed credentials.
    await expect(
      host.callRpc('orgs.refreshCredentials', { orgKey: 'uat-old', projectId: 'proj-b', allowInteractive: false })
    ).rejects.toThrow(/switched to a different org/);

    // A restarted plugin (same database, empty in-memory state) still blocks it.
    const restarted = createFakeHost({ projects: PROJECTS });
    (restarted.zcc as { storage: unknown }).storage = host.zcc.storage;
    await createPlugin(restarted.zcc, { transport, sleep: async () => {} });
    await expect(restarted.callRpc('dataspaces.list', { projectId: 'proj-b', orgKey: 'uat-old' })).rejects.toThrow(
      /switched to a different org/
    );

    const again = await stageMismatch(host);
    await host.callRpc('orgs.confirmCredentialIdentity', {
      orgKey: 'd360-uat',
      confirmationId: again.confirmationId,
      projectId: 'proj-a'
    });
    await expect(host.callRpc('dataspaces.list', { projectId: 'proj-b', orgKey: 'uat-old' })).resolves.toBeTruthy();
  });

  it('lifts a credential hold when the user signs in to the previous org again', async () => {
    let orgId = '00D000000000999AAA';
    const transport = createTransport({
      handler: BROKEN,
      login: () => {
        transport.orgs[0] = { ...transport.orgs[0], orgId };
        return { username: 'dev@uat.example.com', orgId };
      }
    });
    const host = await setup(transport);
    await host.callRpc('orgs.bindProject', { projectId: 'proj-a', orgKey: 'd360-uat' });
    expect((await stageMismatch(host)).credentialsReplaced).toBe(true);

    orgId = '00D000000000001AAA';
    const res = await host.callRpc<RefreshCredentialsResult>('orgs.refreshCredentials', {
      orgKey: 'd360-uat',
      projectId: 'proj-a',
      allowInteractive: true
    });
    expect(res.outcome).toBe('reauthenticated');
    // Held orgs skip the silent probe: the live credentials were the unconfirmed ones.
    expect(transport.logins).toHaveLength(2);
    transport.request = async () => ok({ dataSpaces: [{ name: 'default', label: 'Default' }] }) as never;
    await expect(host.callRpc('dataspaces.list', { projectId: 'proj-a', orgKey: 'd360-uat' })).resolves.toBeTruthy();
  });

  it('recreates an alias that disappeared with its auth file once the same user signs in again', async () => {
    const transport = createTransport({
      handler: BROKEN,
      login: () => {
        transport.orgs.splice(0, 1, { ...UAT_ORG, alias: null });
        return { username: 'dev@uat.example.com', orgId: UAT_ORG.orgId };
      }
    });
    const host = await setup(transport);
    await host.callRpc('orgs.list', { projectId: 'proj-a' });
    transport.orgs.splice(0); // auth file + alias removed outside the toolkit

    const res = await host.callRpc<RefreshCredentialsResult>('orgs.refreshCredentials', {
      orgKey: 'd360-uat',
      projectId: 'proj-a',
      allowInteractive: true
    });
    expect(res.outcome).toBe('reauthenticated');
    expect(transport.aliasSets).toEqual([{ alias: 'd360-uat', username: 'dev@uat.example.com' }]);
  });

  it('reuses the sf alias list between org listings', async () => {
    const transport = createTransport();
    const host = await setup(transport);
    await host.callRpc('orgs.bindProject', { projectId: 'proj-b', orgKey: 'gone-org' });

    await host.callRpc('orgs.list', { projectId: 'proj-a' });
    await host.callRpc('orgs.list', { projectId: 'proj-a' });
    expect(transport.calls.listAliases).toBe(1);
  });

  it('treats a known alias that contains "@" as an alias, not a username', async () => {
    const transport = createTransport({ handler: BROKEN, login: () => ({ username: 'other@uat.example.com' }) });
    transport.orgs[0].alias = 'team@uat';
    const host = await setup(transport);
    await host.callRpc('orgs.list', { projectId: 'proj-a' });

    const res = await stageMismatch(host, 'team@uat');
    await host.callRpc('orgs.confirmCredentialIdentity', {
      orgKey: 'team@uat',
      confirmationId: res.confirmationId,
      projectId: 'proj-a'
    });
    expect(transport.aliasSets).toEqual([{ alias: 'team@uat', username: 'other@uat.example.com' }]);
  });

  it('surfaces non-auth failures with context instead of opening a login', async () => {
    const transport = createTransport({
      handler: () => {
        throw new SalesforceApiError({ status: 503, message: 'Service Unavailable', bodyText: '' });
      }
    });
    const host = await setup(transport);

    await expect(
      host.callRpc('orgs.refreshCredentials', { orgKey: 'd360-uat', allowInteractive: true })
    ).rejects.toThrow(/Could not verify the Salesforce session for "d360-uat": Service Unavailable/);
    expect(transport.logins).toHaveLength(0);
  });

  it('rejects a missing orgKey', async () => {
    const host = await setup(createTransport());
    await expect(host.callRpc('orgs.refreshCredentials', {})).rejects.toThrow(/orgKey/);
  });
});

describe('auth error helpers', () => {
  it('classifies relayed messages', async () => {
    const { isAuthExpiredMessage, buildAuthExpiredMessage } = await import('../shared/d360-utils.ts');
    expect(isAuthExpiredMessage(buildAuthExpiredMessage('x'))).toBe(true);
    expect(isAuthExpiredMessage('INVALID_SESSION_ID: Session expired or invalid')).toBe(true);
    expect(isAuthExpiredMessage('Insufficient privileges')).toBe(false);
    expect(isAuthExpiredMessage(null)).toBe(false);
  });

  it('extracts the org named in the expired-session message', async () => {
    const { extractAuthExpiredOrgKey, buildAuthExpiredMessage } = await import('../shared/d360-utils.ts');
    expect(extractAuthExpiredOrgKey(buildAuthExpiredMessage('d360-prod'), 'd360-uat')).toBe('d360-prod');
    expect(extractAuthExpiredOrgKey('INVALID_SESSION_ID: Session expired or invalid', 'd360-uat')).toBe('d360-uat');
    expect(extractAuthExpiredOrgKey('INVALID_SESSION_ID', null)).toBeNull();
    expect(extractAuthExpiredOrgKey('Insufficient privileges', 'd360-uat')).toBeNull();
    expect(extractAuthExpiredOrgKey(null, 'd360-uat')).toBeNull();
  });
});
