import type { ZccPluginApi } from '@zana-ai/zcc-plugin-sdk/server';
import {
  AGENT_LIST_MAX_OBJECTS,
  AGENT_SCHEMA_GRAPH_MAX_OBJECTS,
  AGENT_SQL_DEFAULT_ROWS,
  AGENT_SQL_MAX_ROWS,
  type D360ObjectKind,
  type DataGraphLookupKey
} from '../shared/types.ts';
import type { D360Toolkit } from './d360-toolkit.ts';

type CliResult = { exitCode: number; stdout?: string; stderr?: string };

type ToolRegistration = Parameters<ZccPluginApi['agents']['registerTool']>[0] & {
  presentation?: {
    label: { pending: string; completed: string };
    icon?: { glyph: string };
  };
};

const GRAPH_VALUE_FLAGS = new Set(['--org', '--dataspace', '--id', '--lookup', '--fields', '--filters']);
const VALID_SCHEMA_KINDS = new Set<string>(['all', 'dmo', 'dlo', 'ci', 'other']);

function parseFlag(argv: readonly string[], name: string): string | undefined {
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === name && i + 1 < argv.length) return argv[i + 1];
    if (token.startsWith(`${name}=`)) return token.slice(name.length + 1);
  }
  return undefined;
}

function parseAllFlags(argv: readonly string[], name: string): string[] {
  const out: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === name && i + 1 < argv.length) {
      out.push(argv[i + 1]);
      i++;
    } else if (token.startsWith(`${name}=`)) {
      out.push(token.slice(name.length + 1));
    }
  }
  return out;
}

function findFirstPositionalArg(argv: readonly string[], valueFlags: ReadonlySet<string>): string | undefined {
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === '--') {
      return argv[i + 1];
    }
    if (token.startsWith('--')) {
      if (!token.includes('=') && valueFlags.has(token)) {
        i++;
      }
      continue;
    }
    return token;
  }
  return undefined;
}

function parseLookupPair(raw: string): DataGraphLookupKey {
  const eq = raw.indexOf('=');
  if (eq <= 0 || eq === raw.length - 1) {
    throw new Error(`Invalid lookup key "${raw}". Expected "DMO__dlm.field__c=value".`);
  }
  return {
    fieldPath: raw.slice(0, eq).trim(),
    value: raw.slice(eq + 1).trim()
  };
}

function formatError(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

async function resolveDataspace(
  toolkit: D360Toolkit,
  projectId: string | undefined,
  input: { org?: unknown; dataspace?: unknown }
) {
  return toolkit.resolveDataspaceContext({
    projectId,
    explicitOrg: typeof input.org === 'string' ? input.org : undefined,
    explicitDataspace: typeof input.dataspace === 'string' ? input.dataspace : undefined
  });
}

async function executeListDataspacesTool(
  toolkit: D360Toolkit,
  rawInput: unknown,
  ctx?: { projectId?: string }
) {
  const input = (rawInput ?? {}) as Record<string, unknown>;
  const resolved = await toolkit.resolveOrgForProject(
    ctx?.projectId,
    typeof input.org === 'string' ? input.org : undefined
  );
  const dataspaces = await toolkit.listDataSpaces(resolved.orgKey, {
    refresh: Boolean(input.refresh)
  });
  return {
    org: resolved.orgKey,
    activeDataspace: resolved.dataspace,
    dataspaces
  };
}

function listDataspacesTool(toolkit: D360Toolkit): ToolRegistration {
  return {
    name: 'd360_list_dataspaces',
    description:
      'List Salesforce Data 360 Data Spaces (API name, label, prefix, status) for the active project org. Call this FIRST to establish Data Space context before listing objects, running SQL, or querying Data Graphs (read-only).',
    parameters: {
      type: 'object',
      properties: {
        org: { type: 'string', description: 'Optional Salesforce CLI org alias or username. Defaults to the org explicitly bound to this project in D360 Toolkit.' },
        refresh: { type: 'boolean', description: 'Bypass the 5-minute in-memory Data Space cache and fetch fresh Data Spaces from Salesforce.' }
      }
    },
    presentation: {
      label: { pending: 'Listing Data 360 Data Spaces', completed: 'Listed Data 360 Data Spaces' },
      icon: { glyph: 'database' }
    },
    execute: (rawInput, ctx) => executeListDataspacesTool(toolkit, rawInput, ctx)
  };
}

async function executeListObjectsTool(
  toolkit: D360Toolkit,
  rawInput: unknown,
  ctx?: { projectId?: string }
) {
  const input = (rawInput ?? {}) as Record<string, unknown>;
  const kind = typeof input.kind === 'string' ? input.kind : 'all';
  const search = typeof input.search === 'string' ? input.search.trim().toLowerCase() : '';

  if (kind === 'dataspaces') {
    return executeListDataspacesTool(toolkit, rawInput, ctx);
  }

  const { orgKey, dataspace: ds, dataspacePrefix } = await resolveDataspace(toolkit, ctx?.projectId, input);

  if (kind === 'graphs') {
    const graphs = await toolkit.listDataGraphs(orgKey, ds);
    const filtered = search
      ? graphs.filter((g) => g.apiName.toLowerCase().includes(search) || g.entityName.toLowerCase().includes(search))
      : graphs;
    return {
      org: orgKey,
      dataspace: ds,
      ...(dataspacePrefix ? { dataspacePrefix } : {}),
      graphs: filtered
    };
  }

  const [catalog, graphs] = await Promise.all([
    toolkit.getCatalog(orgKey, ds, { refresh: Boolean(input.refresh) }),
    kind === 'all' ? toolkit.listDataGraphs(orgKey, ds).catch(() => []) : Promise.resolve([])
  ]);

  const objects = catalog.objects
    .filter((o) => kind === 'all' || o.kind === kind)
    .filter((o) => !search || o.name.toLowerCase().includes(search) || o.displayName.toLowerCase().includes(search))
    .slice(0, AGENT_LIST_MAX_OBJECTS)
    .map((o) => ({
      name: o.name,
      displayName: o.displayName,
      kind: o.kind,
      mapped: o.mapped,
      fieldCount: o.fields.length
    }));

  return {
    org: orgKey,
    dataspace: ds,
    ...(dataspacePrefix ? { dataspacePrefix } : {}),
    cachedAt: catalog.cachedAt,
    objects,
    ...(kind === 'all'
      ? {
          dataGraphs: graphs.map((g) => ({
            apiName: g.apiName,
            entityName: g.entityName,
            type: g.type,
            primaryObjectName: g.primaryObjectName
          }))
        }
      : {})
  };
}

function listObjectsTool(toolkit: D360Toolkit): ToolRegistration {
  return {
    name: 'd360_list_objects',
    description:
      'List active Salesforce Data 360 objects (DMOs, DLOs, Calculated Insights) and Data Graphs strictly scoped to a Data Space (read-only). Establish Data Space context first via d360_list_dataspaces.',
    parameters: {
      type: 'object',
      properties: {
        org: { type: 'string', description: 'Optional Salesforce CLI org alias or username. Defaults to the org explicitly bound to this project in D360 Toolkit.' },
        dataspace: {
          type: 'string',
          description: 'Data Space API name. Optional only when the project has an explicitly selected Data Space or the org has a single Data Space.'
        },
        kind: {
          type: 'string',
          enum: ['all', 'dmo', 'dlo', 'ci', 'graphs', 'dataspaces'],
          description: 'Filter which category of objects to return.'
        },
        search: { type: 'string', description: 'Optional case-insensitive substring filter on object name.' },
        refresh: { type: 'boolean', description: 'Bypass SQLite schema cache and fetch fresh metadata from Salesforce.' }
      }
    },
    presentation: {
      label: { pending: 'Listing Data 360 objects', completed: 'Listed Data 360 objects' },
      icon: { glyph: 'database' }
    },
    execute: (rawInput, ctx) => executeListObjectsTool(toolkit, rawInput, ctx)
  };
}

function describeObjectTool(toolkit: D360Toolkit): ToolRegistration {
  return {
    name: 'd360_describe_object',
    description:
      'Describe fields, data types, keys, or nested Data Graph structure for a Salesforce Data 360 DMO, DLO, Calculated Insight, or Data Graph within a specific Data Space (read-only).',
    parameters: {
      type: 'object',
      required: ['objectName'],
      properties: {
        objectName: { type: 'string', description: 'API name of the DMO, DLO, CI, or Data Graph.' },
        org: { type: 'string', description: 'Optional Salesforce CLI org alias or username.' },
        dataspace: {
          type: 'string',
          description: 'Data Space API name. Optional only when the project has an explicitly selected Data Space or the org has a single Data Space.'
        },
        isDataGraph: { type: 'boolean', description: 'Set true to inspect a Data Graph definition and nested DMO tree.' }
      }
    },
    presentation: {
      label: { pending: 'Describing Data 360 object', completed: 'Described Data 360 object' },
      icon: { glyph: 'database' }
    },
    async execute(rawInput, ctx) {
      const input = (rawInput ?? {}) as Record<string, unknown>;
      const objectName = typeof input.objectName === 'string' ? input.objectName.trim() : '';
      if (!objectName) throw new Error('objectName is required.');
      const { orgKey, dataspace: ds, dataspacePrefix } = await resolveDataspace(toolkit, ctx?.projectId, input);

      if (input.isDataGraph) {
        const graphs = await toolkit.listDataGraphs(orgKey, ds);
        const match = graphs.find(
          (g) =>
            g.apiName.toLowerCase() === objectName.toLowerCase() ||
            g.entityName.toLowerCase() === objectName.toLowerCase()
        );
        if (!match) {
          throw new Error(`Data Graph "${objectName}" was not found in org "${orgKey}" (${ds}).`);
        }
        return {
          org: orgKey,
          dataspace: ds,
          ...(dataspacePrefix ? { dataspacePrefix } : {}),
          dataGraph: match
        };
      }

      const schema = await toolkit.describeObject(orgKey, ds, objectName);
      return {
        org: orgKey,
        dataspace: ds,
        ...(dataspacePrefix ? { dataspacePrefix } : {}),
        object: schema
      };
    }
  };
}

function getSchemaGraphTool(toolkit: D360Toolkit): ToolRegistration {
  return {
    name: 'd360_get_schema_graph',
    description:
      `Inspect the Salesforce Data 360 entity-relationship schema graph (objects, primary/foreign keys, key qualifiers, and relationships) within a validated Data Space (read-only, capped at ${AGENT_SCHEMA_GRAPH_MAX_OBJECTS} objects). Supports optional focusObject + 1-hop/2-hop neighborhood queries.`,
    parameters: {
      type: 'object',
      properties: {
        org: { type: 'string', description: 'Optional Salesforce CLI org alias or username.' },
        dataspace: {
          type: 'string',
          description: 'Data Space API name. Optional only when the project has an explicitly selected Data Space or the org has a single Data Space.'
        },
        kind: {
          type: 'string',
          enum: ['all', 'dmo', 'dlo', 'ci', 'other'],
          description: 'Object kind filter (default "dmo"). Ignored when focusObject is specified.'
        },
        focusObject: {
          type: 'string',
          description: 'Optional object API name to center the graph on (hydrates its DMO relationships and returns its 1-hop or 2-hop neighborhood).'
        },
        hops: {
          type: 'number',
          enum: [1, 2],
          description: 'Neighborhood depth when focusObject is provided (default 1).'
        },
        includeInactive: {
          type: 'boolean',
          description: 'Include INACTIVE relationships (default false).'
        },
        maxObjects: {
          type: 'number',
          description: `Maximum objects to return (default / hard max ${AGENT_SCHEMA_GRAPH_MAX_OBJECTS}).`
        },
        refresh: {
          type: 'boolean',
          description: 'Bypass SQLite schema cache and fetch fresh metadata from Salesforce.'
        }
      }
    },
    presentation: {
      label: { pending: 'Inspecting Data 360 schema graph', completed: 'Inspected Data 360 schema graph' },
      icon: { glyph: 'database' }
    },
    async execute(rawInput, ctx) {
      const input = (rawInput ?? {}) as Record<string, unknown>;
      const { orgKey, dataspace: ds } = await resolveDataspace(toolkit, ctx?.projectId, input);
      const rawKind = typeof input.kind === 'string' ? input.kind.trim().toLowerCase() : 'dmo';
      const kind = (VALID_SCHEMA_KINDS.has(rawKind) ? rawKind : 'dmo') as 'all' | D360ObjectKind;
      return toolkit.getSchemaGraphSummary(orgKey, ds, {
        kind,
        focusObject: typeof input.focusObject === 'string' && input.focusObject.trim() ? input.focusObject.trim() : undefined,
        hops: input.hops === 2 ? 2 : 1,
        includeInactive: Boolean(input.includeInactive),
        maxObjects: typeof input.maxObjects === 'number' ? input.maxObjects : undefined,
        refresh: Boolean(input.refresh)
      });
    }
  };
}

function querySqlTool(toolkit: D360Toolkit): ToolRegistration {
  return {
    name: 'd360_query_sql',
    description:
      `Run a read-only Salesforce Data 360 SQL query scoped to a validated Data Space. Capped at ${AGENT_SQL_DEFAULT_ROWS} default / ${AGENT_SQL_MAX_ROWS} max rows.`,
    parameters: {
      type: 'object',
      required: ['sql'],
      properties: {
        sql: { type: 'string', description: 'Read-only Data 360 SQL query (SELECT / WITH / EXPLAIN).' },
        org: { type: 'string', description: 'Optional Salesforce CLI org alias or username.' },
        dataspace: {
          type: 'string',
          description: 'Data Space API name. Optional only when the project has an explicitly selected Data Space or the org has a single Data Space.'
        },
        maxRows: {
          type: 'number',
          description: `Maximum rows to return (default ${AGENT_SQL_DEFAULT_ROWS}, hard max ${AGENT_SQL_MAX_ROWS}).`
        }
      }
    },
    presentation: {
      label: { pending: 'Running Data 360 SQL', completed: 'Ran Data 360 SQL' },
      icon: { glyph: 'database' }
    },
    async execute(rawInput, ctx) {
      const input = (rawInput ?? {}) as Record<string, unknown>;
      const sql = typeof input.sql === 'string' ? input.sql : '';
      const { orgKey, dataspace: ds } = await resolveDataspace(toolkit, ctx?.projectId, input);
      const maxRows =
        typeof input.maxRows === 'number' && Number.isFinite(input.maxRows)
          ? input.maxRows
          : AGENT_SQL_DEFAULT_ROWS;

      return toolkit.executeSqlToCompletion({
        orgKey,
        dataspace: ds,
        sql,
        caller: 'agent',
        maxRows,
        projectId: ctx?.projectId
      });
    }
  };
}

function queryDataGraphTool(toolkit: D360Toolkit): ToolRegistration {
  return {
    name: 'd360_query_data_graph',
    description:
      'Query a Salesforce Data 360 Real-Time or Standard Data Graph by Primary Key ID or lookupKeys within a validated Data Space (read-only).',
    parameters: {
      type: 'object',
      required: ['graphEntityName'],
      properties: {
        graphEntityName: { type: 'string', description: 'Data Graph entity name.' },
        graphType: { type: 'string', enum: ['real-time', 'standard'], description: 'Whether the graph is real-time or standard.' },
        org: { type: 'string', description: 'Optional Salesforce CLI org alias or username.' },
        dataspace: {
          type: 'string',
          description: 'Data Space API name. Optional only when the project has an explicitly selected Data Space or the org has a single Data Space.'
        },
        recordId: { type: 'string', description: 'Primary DMO record ID (for ID lookup mode).' },
        lookupKeys: {
          type: 'array',
          description: 'Lookup key pairs in "DMO__dlm.field__c=value" format (for lookupKeys mode).',
          items: { type: 'string' }
        },
        fields: { type: 'string', description: 'Optional projection field paths.' },
        filters: { type: 'string', description: 'Optional projection filters.' },
        noCache: { type: 'boolean', description: 'Pass noCache=true to bypass caching.' }
      }
    },
    presentation: {
      label: { pending: 'Querying Data Graph', completed: 'Queried Data Graph' },
      icon: { glyph: 'database' }
    },
    async execute(rawInput, ctx) {
      const input = (rawInput ?? {}) as Record<string, unknown>;
      const graphEntityName = typeof input.graphEntityName === 'string' ? input.graphEntityName.trim() : '';
      const { orgKey, dataspace: ds } = await resolveDataspace(toolkit, ctx?.projectId, input);
      const recordId = typeof input.recordId === 'string' && input.recordId.trim() ? input.recordId.trim() : undefined;
      const lookupKeysRaw = Array.isArray(input.lookupKeys) ? input.lookupKeys : [];
      const lookupKeys = lookupKeysRaw
        .filter((k): k is string => typeof k === 'string')
        .map(parseLookupPair);

      return toolkit.queryDataGraph(
        orgKey,
        {
          graphEntityName,
          graphType: input.graphType === 'real-time' ? 'real-time' : 'standard',
          dataspace: ds,
          mode: recordId ? 'id' : 'lookup',
          recordId,
          lookupKeys,
          fields: typeof input.fields === 'string' ? input.fields : undefined,
          filters: typeof input.filters === 'string' ? input.filters : undefined,
          noCache: Boolean(input.noCache)
        },
        { projectId: ctx?.projectId }
      );
    }
  };
}

async function runOrgsCommand(toolkit: D360Toolkit, projectId: string | undefined): Promise<CliResult> {
  const orgs = await toolkit.listOrgs(projectId);
  return { exitCode: 0, stdout: JSON.stringify({ orgs }, null, 2) + '\n' };
}

async function runDataspacesCommand(
  toolkit: D360Toolkit,
  projectId: string | undefined,
  rest: readonly string[]
): Promise<CliResult> {
  const result = await executeListDataspacesTool(
    toolkit,
    { org: parseFlag(rest, '--org'), refresh: rest.includes('--refresh') },
    { projectId }
  );
  return { exitCode: 0, stdout: JSON.stringify(result, null, 2) + '\n' };
}

async function runQueryCommand(toolkit: D360Toolkit, projectId: string | undefined, rest: readonly string[]): Promise<CliResult> {
  const sql = parseFlag(rest, '--sql');
  if (!sql) return { exitCode: 1, stderr: 'Missing required --sql "<SQL>" flag.\n' };
  const { orgKey, dataspace } = await resolveDataspace(toolkit, projectId, {
    org: parseFlag(rest, '--org'),
    dataspace: parseFlag(rest, '--dataspace')
  });
  const limitStr = parseFlag(rest, '--limit');
  const maxRows = limitStr ? Number.parseInt(limitStr, 10) : AGENT_SQL_DEFAULT_ROWS;
  const res = await toolkit.executeSqlToCompletion({
    orgKey,
    dataspace,
    sql,
    caller: 'cli',
    maxRows: Number.isFinite(maxRows) ? maxRows : AGENT_SQL_DEFAULT_ROWS,
    projectId
  });
  return { exitCode: 0, stdout: JSON.stringify(res, null, 2) + '\n' };
}

async function runGraphCommand(toolkit: D360Toolkit, projectId: string | undefined, rest: readonly string[]): Promise<CliResult> {
  const graphEntityName = findFirstPositionalArg(rest, GRAPH_VALUE_FLAGS);
  if (!graphEntityName) return { exitCode: 1, stderr: 'Missing <graphEntityName> argument.\n' };
  const { orgKey, dataspace } = await resolveDataspace(toolkit, projectId, {
    org: parseFlag(rest, '--org'),
    dataspace: parseFlag(rest, '--dataspace')
  });
  const recordId = parseFlag(rest, '--id');
  const lookups = parseAllFlags(rest, '--lookup').map(parseLookupPair);
  const isRt = rest.includes('--rt');
  const res = await toolkit.queryDataGraph(orgKey, {
    graphEntityName,
    graphType: isRt ? 'real-time' : 'standard',
    dataspace,
    mode: recordId ? 'id' : 'lookup',
    recordId,
    lookupKeys: lookups,
    fields: parseFlag(rest, '--fields'),
    filters: parseFlag(rest, '--filters'),
    noCache: rest.includes('--no-cache')
  });
  return { exitCode: 0, stdout: JSON.stringify(res, null, 2) + '\n' };
}

export function registerCliAndTools(zcc: ZccPluginApi, toolkit: D360Toolkit): void {
  zcc.agents.registerTool(listDataspacesTool(toolkit));
  zcc.agents.registerTool(listObjectsTool(toolkit));
  zcc.agents.registerTool(describeObjectTool(toolkit));
  zcc.agents.registerTool(getSchemaGraphTool(toolkit));
  zcc.agents.registerTool(querySqlTool(toolkit));
  zcc.agents.registerTool(queryDataGraphTool(toolkit));

  zcc.cli.register({
    name: 'd360',
    summary: 'Salesforce Data 360 Toolkit CLI (orgs, Data Spaces, SQL queries, and Real-Time Data Graphs)',
    commands: [
      { name: 'orgs', summary: 'List discovered Salesforce CLI orgs', usage: 'zcc d360 orgs' },
      {
        name: 'dataspaces',
        summary: 'List Data Spaces for an org (API name, label, prefix)',
        usage: 'zcc d360 dataspaces [--org <alias>] [--refresh]'
      },
      {
        name: 'query',
        summary: 'Run a Data 360 SQL query in a validated Data Space',
        usage: 'zcc d360 query --sql "<SQL>" [--org <alias>] [--dataspace <name>] [--limit 50]'
      },
      {
        name: 'graph',
        summary: 'Query a Real-Time or Standard Data Graph in a validated Data Space',
        usage: 'zcc d360 graph <graphEntityName> (--id <id> | --lookup <DMO.field=val>) [--org <alias>] [--dataspace <name>] [--rt]'
      }
    ],
    async run(argv, ctx): Promise<CliResult> {
      const sub = argv[0];
      const rest = argv.slice(1);
      try {
        if (!sub || sub === 'help' || sub === '--help') {
          return {
            exitCode: 0,
            stdout: 'Usage: zcc d360 <orgs|dataspaces|query|graph> [options]\n'
          };
        }
        if (sub === 'orgs') return await runOrgsCommand(toolkit, ctx.projectId);
        if (sub === 'dataspaces') return await runDataspacesCommand(toolkit, ctx.projectId, rest);
        if (sub === 'query') return await runQueryCommand(toolkit, ctx.projectId, rest);
        if (sub === 'graph') return await runGraphCommand(toolkit, ctx.projectId, rest);
        return { exitCode: 1, stderr: `Unknown subcommand "${sub}". Expected orgs, dataspaces, query, or graph.\n` };
      } catch (err) {
        return { exitCode: 1, stderr: `${formatError(err)}\n` };
      }
    }
  });
}
