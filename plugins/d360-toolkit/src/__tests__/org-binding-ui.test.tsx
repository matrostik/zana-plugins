// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildAuthExpiredMessage } from '../shared/d360-utils.ts';
import type { ProjectWorkbenchState, SchemaCatalog, SfOrgSummary } from '../shared/types.ts';

const mockRpcCall = vi.fn();

vi.mock('@zana-ai/zcc-plugin-sdk/app', () => ({
  definePluginApp: (setup: unknown) => ({ __zccPluginApp: true, setup }),
  useRpc: () => ({ call: mockRpcCall }),
  useZccContext: () => ({ projectId: 'proj-1', threadId: null })
}));

vi.mock('../app/SqlEditor.tsx', () => ({
  SqlEditor: ({ value }: { value: string }) => <textarea aria-label="SQL Editor" value={value} readOnly />
}));

import { D360ProjectTab } from '../app/D360ProjectTab.tsx';
import { resetGraphViewStateStore } from '../app/graphViewStateStore.ts';
import { resetProjectSessionStore } from '../app/projectSessionStore.ts';
import { resetSqlWorkbenchStateStore } from '../app/sqlWorkbenchStateStore.ts';

const UAT: SfOrgSummary = {
  alias: 'd360-uat',
  username: 'dev@uat.example.com',
  instanceUrl: 'https://acme--uat.sandbox.my.salesforce.com',
  environment: 'sandbox',
  isProd: false,
  apiVersion: 'v65.0',
  defaultDataspace: 'default',
  transportMode: 'native-fetch',
  usedByProjects: [
    { id: 'proj-2', name: 'Web Personalization' },
    { id: 'proj-3', name: 'Churn Model QA' }
  ]
};

const CATALOG: SchemaCatalog = {
  orgKey: 'd360-uat',
  dataspace: 'default',
  cachedAt: 1,
  includesUnmappedDmos: false,
  objects: []
};

interface MockOptions {
  boundOrg?: string | null;
  failDataspacesOnce?: boolean;
  refreshResult?: unknown;
  detectedOrg?: string;
  orgs?: SfOrgSummary[];
  dismissResult?: unknown;
  refresh?: (args: Record<string, unknown> | undefined) => Promise<unknown>;
}

function installRpc(options: MockOptions = {}) {
  const state = {
    boundOrg: options.boundOrg === undefined ? null : options.boundOrg,
    dataspaceFailuresLeft: options.failDataspacesOnce ? 1 : 0
  };
  mockRpcCall.mockImplementation(async (method: string, args?: Record<string, unknown>) => {
    switch (method) {
      case 'workbench.load':
        return {
          projectId: 'proj-1',
          projectName: 'Loyalty Journeys',
          projectPath: '/repos/loyalty',
          binding: {
            projectId: 'proj-1',
            orgKey: state.boundOrg,
            dataspace: state.boundOrg ? 'default' : null,
            dataspaceSelected: Boolean(state.boundOrg),
            detectedSfDefaultOrg: options.detectedOrg ?? 'd360-uat'
          },
          tabs: [],
          savedQueries: [],
          history: [],
          graphPresets: []
        } satisfies ProjectWorkbenchState;
      case 'orgs.list':
        return options.orgs ?? [UAT];
      case 'orgs.bindProject':
        state.boundOrg = (args?.orgKey as string | null) ?? null;
        return { projectId: 'proj-1', orgKey: state.boundOrg };
      case 'dataspaces.list':
        if (state.dataspaceFailuresLeft > 0) {
          state.dataspaceFailuresLeft -= 1;
          throw new Error(buildAuthExpiredMessage('d360-uat'));
        }
        return [{ name: 'default', label: 'Default', status: 'Active' }];
      case 'catalog.getCached':
        return CATALOG;
      case 'graphs.list':
        return [];
      case 'orgs.refreshCredentials':
        if (options.refresh) return options.refresh(args);
        return options.refreshResult ?? { outcome: 'refreshed', orgKey: 'd360-uat' };
      case 'orgs.confirmCredentialIdentity':
        return { orgKey: 'd360-uat', previousOrgKey: 'd360-uat', reboundProjectIds: [] };
      case 'orgs.dismissCredentialIdentity':
        return options.dismissResult ?? { dismissed: true, heldOrgKeys: [] };
      default:
        return null;
    }
  });
  return state;
}

function rpcCallsFor(method: string) {
  return mockRpcCall.mock.calls.filter(([m]) => m === method);
}

describe('project org binding UI', () => {
  beforeEach(() => {
    mockRpcCall.mockReset();
    resetGraphViewStateStore();
    resetProjectSessionStore();
    resetSqlWorkbenchStateStore();
  });
  afterEach(() => cleanup());

  it('sends an unbound project to Org & Tools and returns to Query Studio after binding', async () => {
    installRpc({ boundOrg: null });
    render(<D360ProjectTab />);

    const needsOrgBanner = await screen.findByTestId('d360-needs-org');
    expect(needsOrgBanner.textContent).toContain('Choose a Salesforce org for this project.');
    const queryStudio = screen.getByRole<HTMLButtonElement>('button', { name: 'Query Studio' });
    expect(queryStudio.disabled).toBe(true);
    expect(queryStudio.getAttribute('title')).toBe('Choose an org for this project first');
    expect(screen.getByRole('button', { name: /Project Org/ }).classList.contains('active')).toBe(true);

    fireEvent.click(await screen.findByRole('button', { name: 'Use d360-uat for this project' }));

    await waitFor(() => expect(screen.queryByTestId('d360-needs-org')).toBeNull());
    expect(rpcCallsFor('orgs.bindProject')[0][1]).toMatchObject({ projectId: 'proj-1', orgKey: 'd360-uat' });
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Query Studio' }).classList.contains('active')).toBe(true)
    );
  });

  it('offers Refresh credentials when Data Space discovery hits an expired session, then re-runs discovery', async () => {
    installRpc({ boundOrg: 'd360-uat', failDataspacesOnce: true });
    render(<D360ProjectTab />);

    // The toolbar has its own "Refresh credentials" button; target the one in the error alert.
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('has expired or was revoked');
    const refresh = within(alert).getByRole('button', { name: 'Refresh credentials' });
    const discoveryCallsBefore = rpcCallsFor('dataspaces.list').length;
    fireEvent.click(refresh);

    await waitFor(() =>
      expect(rpcCallsFor('orgs.refreshCredentials')[0][1]).toMatchObject({
        orgKey: 'd360-uat',
        projectId: 'proj-1',
        allowInteractive: true
      })
    );
    await waitFor(() => expect(rpcCallsFor('dataspaces.list').length).toBeGreaterThan(discoveryCallsBefore));
    expect(await screen.findByText('Session for "d360-uat" refreshed.')).toBeTruthy();
    expect(rpcCallsFor('sql.execute')).toHaveLength(0);
  });

  it('asks before accepting a re-login as a different identity', async () => {
    installRpc({
      boundOrg: 'd360-uat',
      refreshResult: {
        outcome: 'identity-mismatch',
        orgKey: 'd360-uat',
        expected: { orgKey: 'd360-uat', username: 'dev@uat.example.com', orgId: '00D1' },
        actual: { orgKey: 'd360-uat', username: 'other@uat.example.com', orgId: '00D1' },
        confirmationId: 'confirm-1',
        sharedWith: [{ id: 'proj-2', name: 'Web Personalization' }]
      }
    });
    render(<D360ProjectTab />);

    fireEvent.click(await screen.findByRole('button', { name: 'Refresh credentials' }));
    const banner = await screen.findByTestId('d360-identity-mismatch');
    expect(banner.textContent).toContain('other@uat.example.com');
    expect(within(banner).getByTestId('d360-identity-mismatch-shared').textContent).toContain('Web Personalization');
    expect(rpcCallsFor('orgs.confirmCredentialIdentity')).toHaveLength(0);

    fireEvent.click(within(banner).getByRole('button', { name: 'Keep new login' }));
    await waitFor(() => expect(rpcCallsFor('orgs.confirmCredentialIdentity')).toHaveLength(1));
    expect(rpcCallsFor('orgs.confirmCredentialIdentity')[0][1]).toMatchObject({
      orgKey: 'd360-uat',
      confirmationId: 'confirm-1',
      projectId: 'proj-1'
    });
    await waitFor(() => expect(screen.queryByTestId('d360-identity-mismatch')).toBeNull());
  });

  it('Dismiss discards the staged login on the server', async () => {
    installRpc({
      boundOrg: 'd360-uat',
      refreshResult: {
        outcome: 'identity-mismatch',
        orgKey: 'd360-uat',
        expected: null,
        actual: { orgKey: 'd360-uat', username: 'other@uat.example.com' },
        confirmationId: 'confirm-2',
        sharedWith: []
      }
    });
    render(<D360ProjectTab />);

    fireEvent.click(await screen.findByRole('button', { name: 'Refresh credentials' }));
    const banner = await screen.findByTestId('d360-identity-mismatch');
    expect(within(banner).queryByTestId('d360-identity-mismatch-shared')).toBeNull();
    fireEvent.click(within(banner).getByRole('button', { name: 'Dismiss' }));

    await waitFor(() =>
      expect(rpcCallsFor('orgs.dismissCredentialIdentity')[0]?.[1]).toEqual({
        orgKey: 'd360-uat',
        confirmationId: 'confirm-2'
      })
    );
    expect(screen.queryByTestId('d360-identity-mismatch')).toBeNull();
    expect(rpcCallsFor('orgs.confirmCredentialIdentity')).toHaveLength(0);
  });

  it('"Try again" after a mismatch forces a fresh browser login', async () => {
    installRpc({
      boundOrg: 'd360-uat',
      refreshResult: {
        outcome: 'identity-mismatch',
        orgKey: 'd360-uat',
        expected: null,
        actual: { orgKey: 'd360-uat', username: 'other@uat.example.com' },
        confirmationId: 'confirm-1',
        sharedWith: []
      }
    });
    render(<D360ProjectTab />);

    fireEvent.click(await screen.findByRole('button', { name: 'Refresh credentials' }));
    const banner = await screen.findByTestId('d360-identity-mismatch');
    expect(banner.textContent).toContain('previous user is unknown');

    fireEvent.click(within(banner).getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(rpcCallsFor('orgs.refreshCredentials')).toHaveLength(2));
    expect(rpcCallsFor('orgs.refreshCredentials')[0][1]).toMatchObject({ forceInteractive: false });
    expect(rpcCallsFor('orgs.refreshCredentials')[1][1]).toMatchObject({ orgKey: 'd360-uat', forceInteractive: true });
    expect(rpcCallsFor('orgs.confirmCredentialIdentity')).toHaveLength(0);
  });

  it('shows org sharing, lets the user unbind locally, and lists affected projects before Remove', async () => {
    installRpc({ boundOrg: 'd360-uat' });
    render(<D360ProjectTab />);
    fireEvent.click(await screen.findByRole('button', { name: /Project Org/ }));

    expect(await screen.findByText('Also used by: Web Personalization, Churn Model QA')).toBeTruthy();
    const rowRefresh = screen.getByRole<HTMLButtonElement>('button', { name: 'Refresh credentials for d360-uat' });
    expect(rowRefresh.disabled).toBe(false);

    fireEvent.click(screen.getByRole('button', { name: 'Remove d360-uat' }));
    expect(
      screen.getByText('Logs out of sf CLI and breaks: Loyalty Journeys, Web Personalization, Churn Model QA.')
    ).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Just unbind this project' }));
    await waitFor(() => expect(rpcCallsFor('orgs.bindProject').at(-1)?.[1]).toMatchObject({ orgKey: null }));
    expect(rpcCallsFor('orgs.disconnect')).toHaveLength(0);
    expect(await screen.findByTestId('d360-needs-org')).toBeTruthy();
  });

  it('binds the exact detected target-org key, even when it is a username', async () => {
    installRpc({ boundOrg: null, detectedOrg: 'dev@uat.example.com' });
    render(<D360ProjectTab />);

    fireEvent.click(await screen.findByRole('button', { name: 'Use dev@uat.example.com for this project' }));
    await waitFor(() =>
      expect(rpcCallsFor('orgs.bindProject')[0]?.[1]).toMatchObject({ orgKey: 'dev@uat.example.com' })
    );
  });

  it('ignores a slow refresh that finishes after a newer one started', async () => {
    const PROD: SfOrgSummary = { ...UAT, alias: 'd360-prod', username: 'dev@prod.example.com', usedByProjects: [] };
    const pending = new Map<string, (value: unknown) => void>();
    installRpc({
      boundOrg: 'd360-uat',
      orgs: [UAT, PROD],
      refresh: (args) => new Promise((resolve) => pending.set(String(args?.orgKey), resolve))
    });
    render(<D360ProjectTab />);
    fireEvent.click(await screen.findByRole('button', { name: /Project Org/ }));

    fireEvent.click(await screen.findByRole('button', { name: 'Refresh credentials for d360-uat' }));
    fireEvent.click(screen.getByRole('button', { name: 'Refresh credentials for d360-prod' }));
    await waitFor(() => expect(pending.size).toBe(2));

    pending.get('d360-uat')!({ outcome: 'refreshed', orgKey: 'd360-uat' });
    await waitFor(() => expect(screen.getByTestId('d360-refreshing-credentials').textContent).toContain('d360-prod'));
    expect(screen.queryByText('Session for "d360-uat" refreshed.')).toBeNull();

    pending.get('d360-prod')!({
      outcome: 'identity-mismatch',
      orgKey: 'd360-prod',
      expected: null,
      actual: { orgKey: 'd360-prod', username: 'x@prod.example.com' },
      confirmationId: 'c-prod',
      sharedWith: [],
      credentialsReplaced: true
    });
    const banner = await screen.findByTestId('d360-identity-mismatch');
    expect(within(banner).getByTestId('d360-identity-mismatch-replaced')).toBeTruthy();
  });

  it('explains which orgs stay blocked when Dismiss leaves a credential hold', async () => {
    installRpc({
      boundOrg: 'd360-uat',
      refreshResult: {
        outcome: 'identity-mismatch',
        orgKey: 'd360-uat',
        expected: { orgKey: 'd360-uat', username: 'dev@uat.example.com', orgId: '00D1' },
        actual: { orgKey: 'd360-uat', username: 'dev@uat.example.com', orgId: '00D2' },
        confirmationId: 'c-held',
        sharedWith: [],
        credentialsReplaced: true
      },
      dismissResult: { dismissed: true, heldOrgKeys: ['d360-uat', 'dev@uat.example.com'] }
    });
    render(<D360ProjectTab />);

    fireEvent.click(await screen.findByRole('button', { name: 'Refresh credentials' }));
    fireEvent.click(within(await screen.findByTestId('d360-identity-mismatch')).getByRole('button', { name: 'Dismiss' }));
    expect(
      await screen.findByText(/still holds the new login, so "d360-uat", "dev@uat.example.com" stay blocked/)
    ).toBeTruthy();
  });

  it('refreshes the bound username, not the alias, when the project is bound by username', async () => {
    installRpc({ boundOrg: 'dev@uat.example.com' });
    render(<D360ProjectTab />);
    fireEvent.click(await screen.findByRole('button', { name: /Project Org/ }));

    fireEvent.click(await screen.findByRole('button', { name: 'Refresh credentials for d360-uat' }));
    await waitFor(() =>
      expect(rpcCallsFor('orgs.refreshCredentials')[0]?.[1]).toMatchObject({ orgKey: 'dev@uat.example.com' })
    );
  });
});
