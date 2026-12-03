import { DatabaseSync } from 'node:sqlite';
import type { PluginDatabase, ZccPluginApi } from '@zana-ai/zcc-plugin-sdk/server';

export interface FakeProject {
  id: string;
  name: string;
  path?: string;
}

export interface FakeAgentTool {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
  execute: (input: unknown, ctx?: { projectId?: string; threadId?: string }) => Promise<unknown>;
}

export interface FakeCliResult {
  exitCode: number;
  stdout?: string;
  stderr?: string;
}

export interface FakeCliContext {
  pluginId: string;
  argv: string[];
  projectId?: string;
  threadId?: string;
  cwd?: string;
}

export interface FakeCliCommand {
  name: string;
  summary: string;
  run(argv: string[], ctx: FakeCliContext): FakeCliResult | Promise<FakeCliResult>;
}

export function createMemoryPluginDb(): PluginDatabase {
  const sqlite = new DatabaseSync(':memory:');
  return {
    runScript(sql: string) {
      sqlite.exec(sql);
    },
    prepare(sql: string) {
      const statement = sqlite.prepare(sql);
      return {
        all: (...params: unknown[]) => statement.all(...(params as never[])) as unknown[],
        get: (...params: unknown[]) => statement.get(...(params as never[])) as unknown,
        run: (...params: unknown[]) => ({ changes: Number(statement.run(...(params as never[])).changes) })
      };
    },
    migrate(statements: readonly string[]) {
      sqlite.exec(
        'CREATE TABLE IF NOT EXISTS _migrations (idx INTEGER PRIMARY KEY, statement TEXT NOT NULL, applied_at_ms INTEGER NOT NULL)'
      );
      const getMigration = sqlite.prepare('SELECT statement FROM _migrations WHERE idx = ?');
      const recordMigration = sqlite.prepare(
        'INSERT INTO _migrations (idx, statement, applied_at_ms) VALUES (?, ?, ?)'
      );
      statements.forEach((statement, idx) => {
        const existing = getMigration.get(idx) as { statement: string } | undefined;
        if (existing) {
          if (existing.statement !== statement) {
            throw new Error(
              `migration ${idx} does not match the recorded statement; append a new migration instead of changing or reusing an index`
            );
          }
          return;
        }
        sqlite.prepare(statement).run();
        recordMigration.run(idx, statement, Date.now());
      });
    },
    transaction<T>(fn: () => T): T {
      sqlite.exec('BEGIN');
      try {
        const res = fn();
        sqlite.exec('COMMIT');
        return res;
      } catch (err) {
        sqlite.exec('ROLLBACK');
        throw err;
      }
    }
  };
}

function createFakeSettingsService(
  initialSettings?: Record<string, string | number | boolean | undefined>,
  failInitialSettings?: boolean
) {
  let values: Record<string, string | number | boolean | undefined> = { ...(initialSettings ?? {}) };
  const listeners: Array<(vals: Record<string, string | number | boolean | undefined>) => void> = [];
  return {
    define() {
      return {
        async get() {
          if (failInitialSettings) throw new Error('settings read failed');
          return { ...values };
        },
        onChange(listener: (vals: Record<string, string | number | boolean | undefined>) => void) {
          listeners.push(listener);
        }
      };
    },
    update(next: Record<string, string | number | boolean | undefined>) {
      values = { ...values, ...next };
      for (const listener of listeners) listener({ ...values });
    }
  };
}

function createRegistrationHarness() {
  const rpcHandlers = new Map<string, (args?: unknown) => unknown>();
  const agentTools = new Map<string, FakeAgentTool>();
  const cliCommands = new Map<string, FakeCliCommand>();
  const disposeHooks: Array<() => void | Promise<void>> = [];
  const logs: Array<{ level: string; message: string }> = [];

  return {
    rpcHandlers,
    agentTools,
    cliCommands,
    disposeHooks,
    logs,
    log: {
      info: (message: string) => logs.push({ level: 'info', message }),
      warn: (message: string) => logs.push({ level: 'warn', message }),
      error: (message: string) => logs.push({ level: 'error', message }),
      debug: (message: string) => logs.push({ level: 'debug', message })
    },
    rpc: { method: (name: string, handler: (args?: unknown) => unknown) => rpcHandlers.set(name, handler) },
    agents: { registerTool: (def: FakeAgentTool) => agentTools.set(def.name, def) },
    cli: { register: (cmd: FakeCliCommand) => cliCommands.set(cmd.name, cmd) },
    onDispose: (fn: () => void | Promise<void>) => disposeHooks.push(fn)
  };
}

export interface FakeHost {
  zcc: ZccPluginApi;
  rpcHandlers: Map<string, (args?: unknown) => unknown>;
  agentTools: Map<string, FakeAgentTool>;
  cliCommands: Map<string, FakeCliCommand>;
  logs: Array<{ level: string; message: string }>;
  projects: FakeProject[];
  callRpc<T = unknown>(method: string, args?: unknown): Promise<T>;
  runCli(name: string, argv: string[], ctx?: Partial<FakeCliContext>): Promise<FakeCliResult>;
  updateSettings(next: Record<string, string | number | boolean | undefined>): void;
  dispose(): Promise<void>;
}

export function createFakeHost(options: {
  projects?: FakeProject[];
  initialSettings?: Record<string, string | number | boolean | undefined>;
  failInitialSettings?: boolean;
} = {}): FakeHost {
  const db = createMemoryPluginDb();
  const settings = createFakeSettingsService(options.initialSettings, options.failInitialSettings);
  const harness = createRegistrationHarness();
  const projects: FakeProject[] = [...(options.projects ?? [])];

  const zcc = {
    pluginId: 'd360-toolkit',
    log: harness.log,
    settings: { define: settings.define },
    storage: { database: () => db },
    sdk: { projects: { list: async () => projects } },
    rpc: harness.rpc,
    agents: harness.agents,
    cli: harness.cli,
    onDispose: harness.onDispose
  } as unknown as ZccPluginApi;

  return {
    zcc,
    rpcHandlers: harness.rpcHandlers,
    agentTools: harness.agentTools,
    cliCommands: harness.cliCommands,
    logs: harness.logs,
    projects,
    async callRpc<T = unknown>(method: string, args?: unknown): Promise<T> {
      const handler = harness.rpcHandlers.get(method);
      if (!handler) throw new Error(`RPC method not registered: ${method}`);
      return (await handler(args)) as T;
    },
    async runCli(name: string, argv: string[], ctx: Partial<FakeCliContext> = {}): Promise<FakeCliResult> {
      const cmd = harness.cliCommands.get(name);
      if (!cmd) throw new Error(`CLI command not registered: ${name}`);
      return cmd.run(argv, {
        pluginId: 'd360-toolkit',
        argv,
        projectId: ctx.projectId,
        cwd: ctx.cwd ?? process.cwd()
      });
    },
    updateSettings: settings.update,
    async dispose() {
      for (const hook of harness.disposeHooks) await hook();
    }
  };
}
