import type { ZccPluginApi } from '@zana-ai/zcc-plugin-sdk/server';
import {
  AGENT_SQL_DEFAULT_ROWS,
  AGENT_SQL_MAX_ROWS,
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

export function registerCliAndTools(zcc: ZccPluginApi, toolkit: D360Toolkit): void {
  const registerTool = (def: ToolRegistration) => {
    zcc.agents.registerTool(def);
  };

  // 1. Read-only: List active D360 objects, Data Spaces, and Data Graphs
  registerTool({
    name: 'd360_list_objects',
    description:
      'List active Salesforce Data 360 objects (DMOs, DLOs, Calculated Insights), Data Graphs, and Data Spaces for the active project org (read-only).',
    parameters: {
      type: 'object',
      properties: {
        org: { type: 'string', description: 'Optional Salesforce CLI org alias or username. Defaults to the project pinned/default org.' },
        dataspace: { type: 'string', description: 'Optional Data Space API name. Defaults to the project dataspace.' },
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
    async execute(rawInput, ctx) {
      const input = (rawInput ?? {}) as Record<string, unknown>;
      const resolved = await toolkit.resolveOrgForProject(
        ctx?.projectId,
        typeof input.org === 'string' ? input.org : undefined
      );
      const ds = typeof input.dataspace === 'string' && input.dataspace.trim() ? input.dataspace.trim() : resolved.dataspace;
      const kind = typeof input.kind === 'string' ? input.kind : 'all';
      const search = typeof input.search === 'string' ? input.search.trim().toLowerCase() : '';

      if (kind === 'dataspaces') {
        const dataspaces = await toolkit.listDataSpaces(resolved.orgKey);
        return { org: resolved.orgKey, dataspaces };
      }

      if (kind === 'graphs') {
        const graphs = await toolkit.listDataGraphs(resolved.orgKey, ds);
        const filtered = search
          ? graphs.filter((g) => g.apiName.toLowerCase().includes(search) || g.entityName.toLowerCase().includes(search))
          : graphs;
        return { org: resolved.orgKey, dataspace: ds, graphs: filtered };
      }

      const [catalog, graphs] = await Promise.all([
        toolkit.getCatalog(resolved.orgKey, ds, { refresh: Boolean(input.refresh) }),
        kind === 'all' ? toolkit.listDataGraphs(resolved.orgKey, ds).catch(() => []) : Promise.resolve([])
      ]);

      const objects = catalog.objects
        .filter((o) => kind === 'all' || o.kind === kind)
        .filter((o) => !search || o.name.toLowerCase().includes(search) || o.displayName.toLowerCase().includes(search))
        .slice(0, 150)
        .map((o) => ({
          name: o.name,
          displayName: o.displayName,
          kind: o.kind,
          mapped: o.mapped,
          fieldCount: o.fields.length
        }));

      return {
        org: resolved.orgKey,
        dataspace: ds,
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
  });

  // 2. Read-only: Describe a DMO, DLO, CI, or Data Graph
  registerTool({
    name: 'd360_describe_object',
    description:
      'Describe fields, data types, keys, or nested Data Graph structure for a Salesforce Data 360 DMO, DLO, Calculated Insight, or Data Graph (read-only).',
    parameters: {
      type: 'object',
      required: ['objectName'],
      properties: {
        objectName: { type: 'string', description: 'API name of the DMO, DLO, CI, or Data Graph.' },
        org: { type: 'string', description: 'Optional Salesforce CLI org alias or username.' },
        dataspace: { type: 'string', description: 'Optional Data Space API name.' },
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
      const resolved = await toolkit.resolveOrgForProject(
        ctx?.projectId,
        typeof input.org === 'string' ? input.org : undefined
      );
      const ds = typeof input.dataspace === 'string' && input.dataspace.trim() ? input.dataspace.trim() : resolved.dataspace;

      if (input.isDataGraph) {
        const graphs = await toolkit.listDataGraphs(resolved.orgKey, ds);
        const match = graphs.find(
          (g) =>
            g.apiName.toLowerCase() === objectName.toLowerCase() ||
            g.entityName.toLowerCase() === objectName.toLowerCase()
        );
        if (!match) {
          throw new Error(`Data Graph "${objectName}" was not found in org "${resolved.orgKey}" (${ds}).`);
        }
        return { org: resolved.orgKey, dataspace: ds, dataGraph: match };
      }

      const schema = await toolkit.describeObject(resolved.orgKey, ds, objectName);
      return { org: resolved.orgKey, dataspace: ds, object: schema };
    }
  });

  // 3. Read-only: Run Data 360 SQL (strictly capped at 50 default / 200 max rows)
  registerTool({
    name: 'd360_query_sql',
    description:
      `Run a read-only Salesforce Data 360 SQL query against DLOs, DMOs, Calculated Insights, or Unified objects. Capped at ${AGENT_SQL_DEFAULT_ROWS} default / ${AGENT_SQL_MAX_ROWS} max rows.`,
    parameters: {
      type: 'object',
      required: ['sql'],
      properties: {
        sql: { type: 'string', description: 'Read-only Data 360 SQL query (SELECT / WITH / EXPLAIN).' },
        org: { type: 'string', description: 'Optional Salesforce CLI org alias or username.' },
        dataspace: { type: 'string', description: 'Optional Data Space API name.' },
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
      const resolved = await toolkit.resolveOrgForProject(
        ctx?.projectId,
        typeof input.org === 'string' ? input.org : undefined
      );
      const ds = typeof input.dataspace === 'string' && input.dataspace.trim() ? input.dataspace.trim() : resolved.dataspace;
      const maxRows = typeof input.maxRows === 'number' ? input.maxRows : AGENT_SQL_DEFAULT_ROWS;

      return toolkit.executeSqlToCompletion({
        orgKey: resolved.orgKey,
        dataspace: ds,
        sql,
        caller: 'agent',
        maxRows,
        projectId: ctx?.projectId
      });
    }
  });

  // 4. Read-only: Query Real-Time or Standard Data Graph
  registerTool({
    name: 'd360_query_data_graph',
    description:
      'Query a Salesforce Data 360 Real-Time or Standard Data Graph by Primary Key ID or lookupKeys (read-only).',
    parameters: {
      type: 'object',
      required: ['graphEntityName'],
      properties: {
        graphEntityName: { type: 'string', description: 'Data Graph entity name.' },
        graphType: { type: 'string', enum: ['real-time', 'standard'], description: 'Whether the graph is real-time or standard.' },
        org: { type: 'string', description: 'Optional Salesforce CLI org alias or username.' },
        dataspace: { type: 'string', description: 'Optional Data Space API name.' },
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
      const resolved = await toolkit.resolveOrgForProject(
        ctx?.projectId,
        typeof input.org === 'string' ? input.org : undefined
      );
      const ds = typeof input.dataspace === 'string' && input.dataspace.trim() ? input.dataspace.trim() : resolved.dataspace;
      const recordId = typeof input.recordId === 'string' && input.recordId.trim() ? input.recordId.trim() : undefined;
      const lookupKeysRaw = Array.isArray(input.lookupKeys) ? input.lookupKeys : [];
      const lookupKeys = lookupKeysRaw
        .filter((k): k is string => typeof k === 'string')
        .map(parseLookupPair);

      return toolkit.queryDataGraph(resolved.orgKey, {
        graphEntityName,
        graphType: input.graphType === 'real-time' ? 'real-time' : 'standard',
        dataspace: ds,
        mode: recordId ? 'id' : 'lookup',
        recordId,
        lookupKeys,
        fields: typeof input.fields === 'string' ? input.fields : undefined,
        filters: typeof input.filters === 'string' ? input.filters : undefined,
        noCache: Boolean(input.noCache)
      });
    }
  });

  // CLI: `zcc d360 <orgs|query|graph>`
  zcc.cli.register({
    name: 'd360',
    summary: 'Salesforce Data 360 Toolkit CLI (orgs, SQL queries, and Real-Time Data Graphs)',
    commands: [
      { name: 'orgs', summary: 'List discovered Salesforce CLI orgs', usage: 'zcc d360 orgs' },
      {
        name: 'query',
        summary: 'Run a Data 360 SQL query',
        usage: 'zcc d360 query --sql "<SQL>" [--org <alias>] [--dataspace <name>] [--limit 50]'
      },
      {
        name: 'graph',
        summary: 'Query a Real-Time or Standard Data Graph',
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
            stdout: 'Usage: zcc d360 <orgs|query|graph> [options]\n'
          };
        }
        if (sub === 'orgs') {
          const orgs = await toolkit.listOrgs(ctx.projectId);
          return { exitCode: 0, stdout: JSON.stringify({ orgs }, null, 2) + '\n' };
        }
        if (sub === 'query') {
          const sql = parseFlag(rest, '--sql');
          if (!sql) return { exitCode: 1, stderr: 'Missing required --sql "<SQL>" flag.\n' };
          const resolved = await toolkit.resolveOrgForProject(ctx.projectId, parseFlag(rest, '--org'));
          const ds = parseFlag(rest, '--dataspace') ?? resolved.dataspace;
          const limitStr = parseFlag(rest, '--limit');
          const maxRows = limitStr ? Number.parseInt(limitStr, 10) : AGENT_SQL_DEFAULT_ROWS;
          const res = await toolkit.executeSqlToCompletion({
            orgKey: resolved.orgKey,
            dataspace: ds,
            sql,
            caller: 'cli',
            maxRows: Number.isFinite(maxRows) ? maxRows : AGENT_SQL_DEFAULT_ROWS,
            projectId: ctx.projectId
          });
          return { exitCode: 0, stdout: JSON.stringify(res, null, 2) + '\n' };
        }
        if (sub === 'graph') {
          const graphEntityName = rest.find((t) => !t.startsWith('--'));
          if (!graphEntityName) return { exitCode: 1, stderr: 'Missing <graphEntityName> argument.\n' };
          const resolved = await toolkit.resolveOrgForProject(ctx.projectId, parseFlag(rest, '--org'));
          const ds = parseFlag(rest, '--dataspace') ?? resolved.dataspace;
          const recordId = parseFlag(rest, '--id');
          const lookups = parseAllFlags(rest, '--lookup').map(parseLookupPair);
          const isRt = rest.includes('--rt');
          const res = await toolkit.queryDataGraph(resolved.orgKey, {
            graphEntityName,
            graphType: isRt ? 'real-time' : 'standard',
            dataspace: ds,
            mode: recordId ? 'id' : 'lookup',
            recordId,
            lookupKeys: lookups,
            fields: parseFlag(rest, '--fields'),
            filters: parseFlag(rest, '--filters'),
            noCache: rest.includes('--no-cache')
          });
          return { exitCode: 0, stdout: JSON.stringify(res, null, 2) + '\n' };
        }
        return { exitCode: 1, stderr: `Unknown subcommand "${sub}". Expected orgs, query, or graph.\n` };
      } catch (err) {
        return { exitCode: 1, stderr: `${formatError(err)}\n` };
      }
    }
  });
}
