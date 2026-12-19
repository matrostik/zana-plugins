import { createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import type { PluginDatabase } from '@zana-ai/zcc-plugin-sdk/server';

const MIGRATIONS_TABLE_SQL =
  'CREATE TABLE IF NOT EXISTS _zcc_migrations (id INTEGER PRIMARY KEY, applied_at INTEGER NOT NULL, statement_hash TEXT)';

/**
 * Mirrors host append-only per-index hash validation so shifted or mutated migrations fail in tests too.
 */
function applyPluginMigrations(sqlite: DatabaseSync, statements: readonly string[]): void {
  sqlite.exec(MIGRATIONS_TABLE_SQL);
  const applied = new Map<number, string | null>();
  const rows = sqlite
    .prepare('SELECT id, statement_hash FROM _zcc_migrations ORDER BY id')
    .all() as Array<{ id: number; statement_hash: string | null }>;
  for (const row of rows) {
    applied.set(row.id, row.statement_hash);
  }
  const insertStmt = sqlite.prepare(
    'INSERT INTO _zcc_migrations (id, applied_at, statement_hash) VALUES (?, ?, ?)'
  );
  statements.forEach((sql, index) => {
    const hash = createHash('sha256').update(sql).digest('hex');
    const recorded = applied.get(index);
    if (recorded !== undefined && recorded !== null && recorded !== hash) {
      throw new Error(`Migration statement at index ${index} changed hash`);
    }
    if (recorded === undefined) {
      sqlite.exec(sql);
      insertStmt.run(index, Date.now(), hash);
    }
  });
}

/** Creates an in-memory SQLite adapter matching the host `PluginDatabase` contract for tests. */
export function createInMemoryPluginDb(): PluginDatabase {
  const sqlite = new DatabaseSync(':memory:');
  return {
    runScript(sql: string) {
      sqlite.exec(sql);
    },
    prepare(sql: string) {
      const stmt = sqlite.prepare(sql);
      return {
        all(...params: unknown[]) {
          return stmt.all(...(params as never[])) as unknown[];
        },
        get(...params: unknown[]) {
          return stmt.get(...(params as never[])) as unknown;
        },
        run(...params: unknown[]) {
          const res = stmt.run(...(params as never[]));
          return { changes: Number(res.changes ?? 0) };
        }
      };
    },
    migrate(statements: readonly string[]) {
      applyPluginMigrations(sqlite, statements);
    },
    transaction<T>(fn: () => T): T {
      sqlite.exec('BEGIN');
      try {
        const result = fn();
        sqlite.exec('COMMIT');
        return result;
      } catch (err) {
        sqlite.exec('ROLLBACK');
        throw err;
      }
    }
  };
}
