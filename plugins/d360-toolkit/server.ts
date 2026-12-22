import type { ZccPluginApi } from '@zana-ai/zcc-plugin-sdk/server';
import { DEFAULT_API_VERSION } from './src/shared/types.ts';
import { isValidApiVersion } from './src/shared/d360-utils.ts';
import { registerCliAndTools } from './src/server/cli-and-tools.ts';
import { D360Toolkit, type ProjectInfo } from './src/server/d360-toolkit.ts';
import { registerRpcHandlers } from './src/server/rpc.ts';
import { SfSessionTransport, type SfTransport } from './src/server/sf-transport.ts';
import { SqlResultsSessionStore } from './src/server/sql-results-session-store.ts';
import { WorkbenchStore } from './src/server/workbench-store.ts';

export interface CreateD360PluginDeps {
  transport?: SfTransport;
  sleep?: (ms: number) => Promise<void>;
  now?: () => number;
  retainGraphHistoryValues?: () => boolean;
}

async function initializeSettings(zcc: ZccPluginApi): Promise<{
  getSfPath: () => string;
  getDefaultApiVersion: () => string;
  getRetainGraphHistoryValues: () => boolean;
}> {
  const settings = zcc.settings.define({
    sfPath: {
      type: 'string',
      label: 'Salesforce CLI Executable',
      description: 'Path to the Salesforce CLI binary (defaults to "sf" on PATH).',
      default: 'sf'
    },
    defaultApiVersion: {
      type: 'string',
      label: 'Default Salesforce API Version',
      description: 'Connect REST API version used for Data 360 calls (default v65.0).',
      default: DEFAULT_API_VERSION
    },
    retainGraphHistoryValues: {
      type: 'boolean',
      label: 'Retain Graph History Lookup Values',
      description:
        'Persist raw Data Graph lookup values, record IDs, filters, and request paths in SQLite history. Off by default to avoid storing sensitive values.',
      default: false
    }
  });

  let sfPath = 'sf';
  let defaultApiVersion = DEFAULT_API_VERSION;
  let retainGraphHistoryValues = false;

  const applySettings = (values: Record<string, string | number | boolean | undefined>) => {
    sfPath = typeof values.sfPath === 'string' && values.sfPath.trim() ? values.sfPath.trim() : 'sf';
    defaultApiVersion =
      typeof values.defaultApiVersion === 'string' && isValidApiVersion(values.defaultApiVersion)
        ? values.defaultApiVersion.trim()
        : DEFAULT_API_VERSION;
    retainGraphHistoryValues = values.retainGraphHistoryValues === true;
  };

  try {
    applySettings(await settings.get());
  } catch (err) {
    zcc.log.warn(`Failed to read initial D360 Toolkit settings: ${String(err)}`);
  }
  settings.onChange(applySettings);

  return {
    getSfPath: () => sfPath,
    getDefaultApiVersion: () => defaultApiVersion,
    getRetainGraphHistoryValues: () => retainGraphHistoryValues
  };
}

function createProjectResolver(zcc: ZccPluginApi): (projectId: string) => Promise<ProjectInfo | null> {
  return async (projectId: string): Promise<ProjectInfo | null> => {
    try {
      const list = await zcc.sdk.projects.list();
      const found = list.find((p) => p.id === projectId);
      if (!found) return null;
      return { id: found.id, name: found.name, path: found.path ?? null };
    } catch (err) {
      zcc.log.warn(`Failed to resolve D360 project ${projectId}: ${String(err)}`);
      return null;
    }
  };
}

function createProjectLister(zcc: ZccPluginApi): () => Promise<ProjectInfo[]> {
  return async () =>
    (await zcc.sdk.projects.list()).map((p) => ({ id: p.id, name: p.name, path: p.path ?? null }));
}

export default async function createPlugin(
  zcc: ZccPluginApi,
  deps: CreateD360PluginDeps = {}
): Promise<{
  toolkit: D360Toolkit;
  store: WorkbenchStore;
  transport: SfTransport;
  sqlResultsSession: SqlResultsSessionStore;
}> {
  const { getSfPath, getDefaultApiVersion, getRetainGraphHistoryValues } = await initializeSettings(zcc);

  const transport: SfTransport =
    deps.transport ??
    new SfSessionTransport({
      sfExecutable: getSfPath,
      defaultApiVersion: getDefaultApiVersion,
      now: deps.now
    });

  const store = new WorkbenchStore(zcc.storage.database(), deps.now, zcc.log);
  const sqlResultsSession = new SqlResultsSessionStore();
  const toolkit = new D360Toolkit({
    transport,
    store,
    sqlResultsSession,
    logger: zcc.log,
    defaultApiVersion: getDefaultApiVersion,
    retainGraphHistoryValues: deps.retainGraphHistoryValues ?? getRetainGraphHistoryValues,
    resolveProject: createProjectResolver(zcc),
    listProjects: createProjectLister(zcc),
    sleep: deps.sleep,
    now: deps.now
  });

  registerRpcHandlers(zcc, toolkit, store, sqlResultsSession);
  registerCliAndTools(zcc, toolkit);
  zcc.onDispose(() => {
    transport.clearSessionCache();
    sqlResultsSession.clearAll();
  });

  return { toolkit, store, transport, sqlResultsSession };
}
