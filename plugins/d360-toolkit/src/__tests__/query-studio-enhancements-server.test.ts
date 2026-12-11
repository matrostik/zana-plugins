import { describe, expect, it, vi } from 'vitest';
import { buildPreviewSql } from '../shared/d360-utils.ts';
import { UI_SQL_MAX_PAGE_SIZE, UI_SQL_PAGE_SIZE } from '../shared/types.ts';
import { applyTabOrder } from '../app/ui-utils.ts';
import { D360Toolkit } from '../server/d360-toolkit.ts';
import { SalesforceApiError, type SfTransport } from '../server/sf-transport.ts';
import { WorkbenchStore } from '../server/workbench-store.ts';
import { createMemoryPluginDb } from './fake-host.ts';

describe('D360 Query Studio Enhancements (server & store)', () => {
  it('persists explicit tab positions in WorkbenchStore and keeps order stable across edits', () => {
    const db = createMemoryPluginDb();
    let clock = 1000;
    const store = new WorkbenchStore(db, () => ++clock);

    const t1 = store.saveTab({ projectId: 'proj-1', dataspace: 'default', title: 'First.sql', sql: 'SELECT 1' });
    const t2 = store.saveTab({ projectId: 'proj-1', dataspace: 'default', title: 'Second.sql', sql: 'SELECT 2' });
    const t3 = store.saveTab({ projectId: 'proj-1', dataspace: 'default', title: 'Third.sql', sql: 'SELECT 3' });

    expect(store.listTabs('proj-1', 'default').map((t) => t.id)).toEqual([t1.id, t2.id, t3.id]);

    // Editing First.sql updates updated_at, but must NOT move it to the end.
    store.saveTab({ id: t1.id, projectId: 'proj-1', dataspace: 'default', title: 'First.sql', sql: 'SELECT 111' });
    expect(store.listTabs('proj-1', 'default').map((t) => t.id)).toEqual([t1.id, t2.id, t3.id]);

    // Reorder tabs to [t3, t1, t2] and verify persistence.
    const reordered = store.reorderTabs('proj-1', 'default', [t3.id, t1.id, t2.id]);
    expect(reordered.map((t) => t.id)).toEqual([t3.id, t1.id, t2.id]);
    expect(reordered.map((t) => t.position)).toEqual([0, 1, 2]);
    expect(store.listTabs('proj-1', 'default').map((t) => t.id)).toEqual([t3.id, t1.id, t2.id]);

    // Adding a new tab appends after the reordered tabs.
    const t4 = store.saveTab({ projectId: 'proj-1', dataspace: 'default', title: 'Fourth.sql', sql: 'SELECT 4' });
    expect(store.listTabs('proj-1', 'default').map((t) => t.id)).toEqual([t3.id, t1.id, t2.id, t4.id]);
  });

  it('caches SQL column metadata on the server across submitSql and follow-up getSqlStatus calls for 0-row queries', async () => {
    const db = createMemoryPluginDb();
    const store = new WorkbenchStore(db);
    const transport: SfTransport = {
      async listOrgs() { return []; },
      async loginOrg() { return []; },
      async logoutOrg() { return []; },
      detectProjectDefaultOrg() { return null; },
      getCliStatus() { return { available: true, command: 'sf', resolvedPath: '/usr/bin/sf' }; },
      clearSessionCache() {},
      async request<T = unknown>(_orgKey: string, req: { method: string; path: string }) {
        if (req.method === 'POST' && req.path.includes('/ssot/query-sql')) {
          return {
            status: 200,
            latencyMs: 10,
            byteLength: 120,
            transportMode: 'native-fetch' as const,
            data: {
              queryId: 'srv-empty-q1',
              status: { completionStatus: 'Running', queryId: 'srv-empty-q1' },
              metadata: [
                { name: 'ssot__Id__c', type: 'VARCHAR' },
                { name: 'ssot__Email__c', type: 'VARCHAR' }
              ],
              data: []
            } as T
          };
        }
        if (req.method === 'GET' && req.path.includes('/ssot/query-sql/srv-empty-q1')) {
          return {
            status: 200,
            latencyMs: 12,
            byteLength: 80,
            transportMode: 'native-fetch' as const,
            data: {
              queryId: 'srv-empty-q1',
              status: { completionStatus: 'Finished', queryId: 'srv-empty-q1', rowCount: 0 }
            } as T
          };
        }
        return { status: 200, latencyMs: 1, byteLength: 2, transportMode: 'native-fetch' as const, data: [] as T };
      }
    };

    const toolkit = new D360Toolkit({ transport, store });
    const submitted = await toolkit.submitSql({
      orgKey: 'd360-prod',
      dataspace: 'default',
      sql: 'SELECT * FROM Empty_Object__dlm LIMIT 50'
    });
    expect(submitted.columns.map((c) => c.name)).toEqual(['ssot__Id__c', 'ssot__Email__c']);

    const finished = await toolkit.getSqlStatus('d360-prod', 'srv-empty-q1', 'default');
    expect(finished.status).toBe('FINISHED');
    expect(finished.rows).toEqual([]);
    expect(finished.columns.map((c) => c.name)).toEqual(['ssot__Id__c', 'ssot__Email__c']);
  });

  it('updates tab positions atomically in reorderTabs and assigns target-space position when moving a tab across dataspaces', () => {
    const db = createMemoryPluginDb();
    let clock = 1000;
    const store = new WorkbenchStore(db, () => ++clock);
    const tabsIn = (ds: string) => store.listTabs('proj-1').filter((t) => t.dataspace === ds);

    const d1 = store.saveTab({ projectId: 'proj-1', dataspace: 'default', title: 'Def 1', sql: 'SELECT 1' });
    const d2 = store.saveTab({ projectId: 'proj-1', dataspace: 'default', title: 'Def 2', sql: 'SELECT 2' });
    const s1 = store.saveTab({ projectId: 'proj-1', dataspace: 'sales', title: 'Sales 1', sql: 'SELECT 10' });
    const s2 = store.saveTab({ projectId: 'proj-1', dataspace: 'sales', title: 'Sales 2', sql: 'SELECT 20' });
    expect([s1.position, s2.position]).toEqual([0, 1]);

    // Move d1 (position 0 in default) into sales: it must get position 2, NOT collide with s1 (position 0).
    const moved = store.saveTab({
      id: d1.id,
      projectId: 'proj-1',
      dataspace: 'sales',
      title: 'Moved Def 1',
      sql: 'SELECT 1'
    });
    expect(moved.dataspace).toBe('sales');
    expect(moved.position).toBe(2);
    expect(tabsIn('sales').map((t) => [t.id, t.position])).toEqual([
      [s1.id, 0],
      [s2.id, 1],
      [d1.id, 2]
    ]);
    expect(tabsIn('default').map((t) => t.id)).toEqual([d2.id]);

    // Verify reorderTabs executes inside db.transaction and rolls back atomically on failure.
    const txSpy = vi.spyOn(db, 'transaction');
    const origPrepare = db.prepare.bind(db);
    let updateCalls = 0;
    const prepareSpy = vi.spyOn(db, 'prepare').mockImplementation((sql: string) => {
      const stmt = origPrepare(sql);
      if (sql.includes('UPDATE sql_tabs SET position')) {
        return {
          ...stmt,
          run: (...params: unknown[]) => {
            updateCalls += 1;
            if (updateCalls === 2) {
              throw new Error('simulated mid-reorder failure');
            }
            return stmt.run(...params);
          }
        };
      }
      return stmt;
    });

    expect(() => store.reorderTabs('proj-1', 'sales', [d1.id, s2.id, s1.id])).toThrow(
      'simulated mid-reorder failure'
    );
    expect(txSpy).toHaveBeenCalledTimes(1);
    prepareSpy.mockRestore();

    // Order in 'sales' must remain completely untouched after rollback.
    expect(tabsIn('sales').map((t) => [t.id, t.position])).toEqual([
      [s1.id, 0],
      [s2.id, 1],
      [d1.id, 2]
    ]);
  });

  it('backfills sql_tabs positions via window function migration, orders tabs via applyTabOrder, and hardens preview SQL generation', () => {
    // 1. Pre-position-migration DB -> WorkbenchStore backfills position with partitioned ROW_NUMBER().
    const db = createMemoryPluginDb();
    let capturedMigrations: readonly string[] = [];
    const prePositionDb = {
      ...db,
      migrate(statements: readonly string[]) {
        capturedMigrations = statements;
        const posIdx = statements.findIndex((s) => s.includes('ADD COLUMN position'));
        expect(posIdx).toBeGreaterThan(0);
        db.migrate(statements.slice(0, posIdx));
      }
    };
    new WorkbenchStore(prePositionDb);
    expect(capturedMigrations.some((s) => s.includes('ROW_NUMBER() OVER'))).toBe(true);
    db.runScript(`
      INSERT INTO sql_tabs (id, project_id, dataspace, title, sql, updated_at) VALUES
        ('t-b', 'p1', 'default', 'B', 'SELECT 2', 200),
        ('t-a', 'p1', 'default', 'A', 'SELECT 1', 100),
        ('t-c', 'p1', 'default', 'C', 'SELECT 3', 200),
        ('t-s1', 'p1', 'sales', 'S1', 'SELECT 10', 300),
        ('t-s0', 'p1', 'sales', 'S0', 'SELECT 9', 150);
    `);
    const store = new WorkbenchStore(db);
    const defaultTabs = store.listTabs('p1').filter((t) => t.dataspace === 'default');
    const salesTabs = store.listTabs('p1').filter((t) => t.dataspace === 'sales');
    expect(defaultTabs.map((t) => [t.id, t.position])).toEqual([
      ['t-a', 0],
      ['t-b', 1],
      ['t-c', 2]
    ]);
    expect(salesTabs.map((t) => [t.id, t.position])).toEqual([
      ['t-s0', 0],
      ['t-s1', 1]
    ]);

    // 2. applyTabOrder pure helper deduplicates, ignores unknown IDs, and appends unspecified tabs.
    const ordered = applyTabOrder(
      [{ id: 'a' }, { id: 'b' }, { id: 'c' }],
      ['c', 'missing', 'c', 'a']
    );
    expect(ordered.map((t) => t.id)).toEqual(['c', 'a', 'b']);

    // 3. buildPreviewSql rejects sub-1 fractional limits (falls back to 50) and quotes non-identifier names.
    expect(buildPreviewSql('ssot__Individual__dlm', 0.5)).toBe('SELECT *\nFROM ssot__Individual__dlm\nLIMIT 50');
    expect(buildPreviewSql('ssot__Individual__dlm UNION SELECT * FROM secret')).toBe(
      'SELECT *\nFROM "ssot__Individual__dlm UNION SELECT * FROM secret"\nLIMIT 50'
    );
  });

  it('normalizes blank or whitespace-padded dataspace values in saveTab and reorderTabs', () => {
    const db = createMemoryPluginDb();
    const store = new WorkbenchStore(db);
    db.runScript(`
      INSERT INTO sql_tabs (id, project_id, dataspace, title, sql, position, updated_at) VALUES
        ('legacy-empty', 'p1', '', 'Legacy Empty.sql', 'SELECT 1', 0, 100),
        ('legacy-space', 'p1', '   ', 'Legacy Space.sql', 'SELECT 2', 1, 200);
    `);

    const added = store.saveTab({ projectId: 'p1', dataspace: 'default', title: 'New Default.sql', sql: 'SELECT 3' });
    expect(added.position).toBe(2);

    const reordered = store.reorderTabs('p1', 'default', [added.id, 'legacy-space', 'legacy-empty']);
    expect(reordered.map((t) => t.id)).toEqual([added.id, 'legacy-space', 'legacy-empty']);
    expect(reordered.map((t) => t.position)).toEqual([0, 1, 2]);
  });

  it('backfills sql_tabs positions grouping blank/whitespace dataspace rows with default', () => {
    const db = createMemoryPluginDb();
    const prePositionDb = {
      ...db,
      migrate(statements: readonly string[]) {
        const posIdx = statements.findIndex((s) => s.includes('ADD COLUMN position'));
        db.migrate(statements.slice(0, posIdx));
      }
    };
    new WorkbenchStore(prePositionDb);
    db.runScript(`
      INSERT INTO sql_tabs (id, project_id, dataspace, title, sql, updated_at) VALUES
        ('t-def-1', 'p1', 'default', 'Def1', 'SELECT 1', 10),
        ('t-def-2', 'p1', 'default', 'Def2', 'SELECT 2', 30),
        ('t-blank', 'p1', '  ', 'Blank', 'SELECT 3', 40),
        ('t-empty', 'p1', '', 'Empty', 'SELECT 4', 20);
    `);
    const store = new WorkbenchStore(db);
    const tabs = store.listTabs('p1', 'default');
    expect(tabs.map((t) => [t.id, t.position])).toEqual([
      ['t-def-1', 0],
      ['t-empty', 1],
      ['t-def-2', 2],
      ['t-blank', 3]
    ]);
  });

  it('rejects in-place edits to previously applied migration indices', () => {
    const db = createMemoryPluginDb();
    let capturedMigrations: readonly string[] = [];
    const spyDb = {
      ...db,
      migrate(statements: readonly string[]) {
        capturedMigrations = statements;
        db.migrate(statements);
      }
    };
    new WorkbenchStore(spyDb);

    const mutated = [...capturedMigrations];
    mutated[26] = `${mutated[26]} /* modified */`;
    expect(() => db.migrate(mutated)).toThrow(/migration 26 does not match the recorded statement/);
  });

  it('preserves createdAt when updating an existing saved query via WorkbenchStore.saveQuery', () => {
    const db = createMemoryPluginDb();
    let clock = 5000;
    const store = new WorkbenchStore(db, () => clock);

    const created = store.saveQuery({
      projectId: 'proj-1',
      dataspace: 'default',
      title: 'Top Individuals',
      sql: 'SELECT * FROM ssot__Individual__dlm LIMIT 10'
    });
    expect(created.createdAt).toBe(5000);
    expect(created.updatedAt).toBe(5000);

    clock = 8500;
    const updated = store.saveQuery({
      id: created.id,
      projectId: 'proj-1',
      dataspace: 'default',
      title: 'Top Individuals',
      sql: 'SELECT COUNT(*) FROM ssot__Individual__dlm'
    });
    expect(updated.id).toBe(created.id);
    expect(updated.sql).toBe('SELECT COUNT(*) FROM ssot__Individual__dlm');
    expect(updated.createdAt).toBe(5000);
    expect(updated.updatedAt).toBe(8500);

    const listed = store.listSavedQueries('proj-1');
    expect(listed).toHaveLength(1);
    expect(listed[0]?.sql).toBe('SELECT COUNT(*) FROM ssot__Individual__dlm');
    expect(listed[0]?.createdAt).toBe(5000);
    expect(listed[0]?.updatedAt).toBe(8500);
  });

  it('supports configurable UI SQL page sizes up to UI_SQL_MAX_PAGE_SIZE (1000) and clamps oversized requests', async () => {
    const db = createMemoryPluginDb();
    const store = new WorkbenchStore(db);
    const seenSubmitRowLimits: number[] = [];
    const seenRowPaths: string[] = [];

    const transport: SfTransport = {
      async listOrgs() { return []; },
      async loginOrg() { return []; },
      async logoutOrg() { return []; },
      detectProjectDefaultOrg() { return null; },
      getCliStatus() { return { available: true, command: 'sf', resolvedPath: '/usr/bin/sf' }; },
      clearSessionCache() {},
      async request<T = unknown>(_orgKey: string, req: { method: string; path: string; body?: unknown }) {
        if (req.method === 'POST' && req.path.includes('/ssot/query-sql')) {
          const body = req.body as { rowLimit?: number } | undefined;
          seenSubmitRowLimits.push(Number(body?.rowLimit ?? -1));
          return {
            status: 200,
            latencyMs: 5,
            byteLength: 100,
            transportMode: 'native-fetch' as const,
            data: {
              queryId: 'q-page-size',
              status: { completionStatus: 'Finished', queryId: 'q-page-size', rowCount: 1500 },
              metadata: [{ name: 'id', type: 'TEXT' }],
              data: [['1']]
            } as T
          };
        }
        if (req.method === 'GET' && req.path.includes('/ssot/query-sql/q-page-size/rows')) {
          seenRowPaths.push(req.path);
          return {
            status: 200,
            latencyMs: 5,
            byteLength: 100,
            transportMode: 'native-fetch' as const,
            data: {
              queryId: 'q-page-size',
              status: { completionStatus: 'Finished', queryId: 'q-page-size', rowCount: 1500 },
              metadata: [{ name: 'id', type: 'TEXT' }],
              data: [['1']]
            } as T
          };
        }
        return { status: 200, latencyMs: 1, byteLength: 2, transportMode: 'native-fetch' as const, data: [] as T };
      }
    };

    const toolkit = new D360Toolkit({ transport, store });

    await toolkit.submitSql({ orgKey: 'd360-prod', dataspace: 'default', sql: 'SELECT 1', pageSize: 500 });
    await toolkit.submitSql({ orgKey: 'd360-prod', dataspace: 'default', sql: 'SELECT 1', pageSize: 5000 });
    await toolkit.submitSql({ orgKey: 'd360-prod', dataspace: 'default', sql: 'SELECT 1' });
    expect(seenSubmitRowLimits).toEqual([500, UI_SQL_MAX_PAGE_SIZE, UI_SQL_PAGE_SIZE]);

    await toolkit.getSqlRows('d360-prod', 'q-page-size', { offset: 0, limit: 1000, dataspace: 'default' });
    await toolkit.getSqlRows('d360-prod', 'q-page-size', { offset: 1000, limit: 9999, dataspace: 'default' });
    await toolkit.getSqlRows('d360-prod', 'q-page-size', { offset: 0, dataspace: 'default' });
    expect(seenRowPaths[0]).toContain('rowLimit=1000');
    expect(seenRowPaths[1]).toContain('offset=1000');
    expect(seenRowPaths[1]).toContain(`rowLimit=${UI_SQL_MAX_PAGE_SIZE}`);
    expect(seenRowPaths[2]).toContain(`rowLimit=${UI_SQL_PAGE_SIZE}`);

    const inlineRows25 = Array.from({ length: 25 }, (_, i) => [String(i + 1)]);
    const statusTransport = {
      ...transport,
      async request<T>(orgKey: string, req: { method: string; path: string }) {
        if (req.path.includes('/ssot/query-sql/q-inline-25?')) {
          return {
            status: 200,
            latencyMs: 1,
            byteLength: 2,
            transportMode: 'native-fetch' as const,
            data: {
              queryId: 'q-inline-25',
              status: { completionStatus: 'Finished', queryId: 'q-inline-25' },
              metadata: [{ name: 'id', type: 'TEXT' }],
              data: inlineRows25
            } as T
          };
        }
        return transport.request<T>(orgKey, req as never);
      }
    };
    const statusToolkit = new D360Toolkit({ transport: statusTransport, store });
    const statusWithDefault = await statusToolkit.getSqlStatus('d360-prod', 'q-inline-25', 'default');
    expect(statusWithDefault.hasMore).toBe(false);
    const statusWith25 = await (async () => {
      const altToolkit = new D360Toolkit({
        transport: {
          ...statusTransport,
          async request<T>(orgKey: string, req: { method: string; path: string }) {
            if (req.path.includes('/ssot/query-sql/q-inline-25-custom?')) {
              return statusTransport.request<T>(orgKey, { ...req, path: req.path.replace('q-inline-25-custom', 'q-inline-25') });
            }
            return statusTransport.request<T>(orgKey, req as never);
          }
        },
        store
      });
      return altToolkit.getSqlStatus('d360-prod', 'q-inline-25-custom', 'default', 25);
    })();
    expect(statusWith25.hasMore).toBe(true);
  });

  it('preserves authoritative totalRowCount across getSqlRows page-size changes and ignores batch-only rowCount on /rows', async () => {
    const db = createMemoryPluginDb();
    const store = new WorkbenchStore(db);
    const allRows50 = Array.from({ length: 50 }, (_, i) => [`row-${i + 1}`]);

    const transport: SfTransport = {
      async listOrgs() { return []; },
      async loginOrg() { return []; },
      async logoutOrg() { return []; },
      detectProjectDefaultOrg() { return null; },
      getCliStatus() { return { available: true, command: 'sf', resolvedPath: '/usr/bin/sf' }; },
      clearSessionCache() {},
      async request<T = unknown>(_orgKey: string, req: { method: string; path: string }) {
        if (req.method === 'POST' && req.path.includes('/ssot/query-sql')) {
          return {
            status: 200,
            latencyMs: 6,
            byteLength: 200,
            transportMode: 'native-fetch' as const,
            data: {
              queryId: 'q-exact-50',
              status: { completionStatus: 'Finished', queryId: 'q-exact-50', rowCount: 50 },
              metadata: [{ name: 'id', type: 'VARCHAR' }],
              data: allRows50.slice(0, 25)
            } as T
          };
        }
        if (req.method === 'GET' && req.path.includes('/ssot/query-sql/q-exact-50/rows')) {
          const url = new URL(`https://example.test${req.path}`);
          const offset = Number(url.searchParams.get('offset') ?? '0');
          const rowLimit = Number(url.searchParams.get('rowLimit') ?? '200');
          const slice = allRows50.slice(offset, offset + rowLimit);
          return {
            status: 200,
            latencyMs: 5,
            byteLength: 150,
            transportMode: 'native-fetch' as const,
            // Simulate /rows returning only batch-level rowCount (no status.rowCount) and no metadata
            data: {
              queryId: 'q-exact-50',
              rowCount: slice.length,
              data: slice
            } as T
          };
        }
        if (req.method === 'GET' && req.path.includes('/ssot/query-sql/q-unknown-total/rows')) {
          const url = new URL(`https://example.test${req.path}`);
          const offset = Number(url.searchParams.get('offset') ?? '0');
          const rowLimit = Number(url.searchParams.get('rowLimit') ?? '200');
          const slice = allRows50.slice(offset, Math.min(35, offset + rowLimit));
          return {
            status: 200,
            latencyMs: 5,
            byteLength: 120,
            transportMode: 'native-fetch' as const,
            data: {
              queryId: 'q-unknown-total',
              data: slice
            } as T
          };
        }
        return { status: 200, latencyMs: 1, byteLength: 2, transportMode: 'native-fetch' as const, data: [] as T };
      }
    };

    const toolkit = new D360Toolkit({ transport, store });
    const first = await toolkit.submitSql({
      orgKey: 'd360-prod',
      dataspace: 'default',
      sql: 'SELECT id FROM Some_Dmo__dlm LIMIT 50',
      pageSize: 25
    });
    expect(first.totalRowCount).toBe(50);
    expect(first.returnedRowCount).toBe(25);
    expect(first.hasMore).toBe(true);

    // Switching page size 25 -> 50 returns 50 rows with batch rowCount=50 and no status.rowCount:
    // cached totalRowCount=50 must yield hasMore=false and keep cached columns.
    const page50 = await toolkit.getSqlRows('d360-prod', 'q-exact-50', { offset: 0, limit: 50, dataspace: 'default' });
    expect(page50.totalRowCount).toBe(50);
    expect(page50.returnedRowCount).toBe(50);
    expect(page50.hasMore).toBe(false);
    expect(page50.columns.map((c) => c.name)).toEqual(['id']);

    // Switching back 50 -> 25 returns 25 rows with batch rowCount=25:
    // must NOT mistake batch rowCount=25 for totalRowCount=25; cached total=50 keeps hasMore=true.
    const page25 = await toolkit.getSqlRows('d360-prod', 'q-exact-50', { offset: 0, limit: 25, dataspace: 'default' });
    expect(page25.totalRowCount).toBe(50);
    expect(page25.returnedRowCount).toBe(25);
    expect(page25.hasMore).toBe(true);

    // Unknown-total query returning a short page (35 < 50) infers totalRowCount=35 and hasMore=false.
    const inferred = await toolkit.getSqlRows('d360-prod', 'q-unknown-total', { offset: 0, limit: 50, dataspace: 'default' });
    expect(inferred.totalRowCount).toBe(35);
    expect(inferred.hasMore).toBe(false);
  });

  it('parses ResultsProduced/progress/chunkCount/expirationTime, sends workloadName/waitTimeMs/omitSchema, and gates adaptiveTimeout/querySettings by version', async () => {
    const db = createMemoryPluginDb();
    const store = new WorkbenchStore(db);
    let activeVersion = 'v66.0';
    const seenRequests: Array<{ method: string; path: string; body?: unknown }> = [];

    const transport: SfTransport = {
      async listOrgs() { return []; },
      async loginOrg() { return []; },
      async logoutOrg() { return []; },
      detectProjectDefaultOrg() { return null; },
      clearSessionCache() {},
      async request<T = unknown>(_orgKey: string, req: { method: string; path: string; body?: unknown }) {
        seenRequests.push({ method: req.method, path: req.path, body: req.body });
        if (req.method === 'POST' && req.path.includes('/ssot/query-sql?')) {
          return {
            status: 200,
            latencyMs: 12,
            byteLength: 100,
            transportMode: 'native-fetch' as const,
            data: {
              queryId: 'q-v66',
              status: {
                completionStatus: 'ResultsProduced',
                progress: 0.42,
                chunkCount: 2,
                expirationTime: '2099-01-01T00:00:00Z'
              },
              metadata: [{ name: 'id', type: 'TEXT' }],
              data: []
            } as T
          };
        }
        if (req.method === 'GET' && req.path.includes('/ssot/query-sql/q-v66?')) {
          return {
            status: 200,
            latencyMs: 15,
            byteLength: 120,
            transportMode: 'native-fetch' as const,
            data: {
              queryId: 'q-v66',
              status: {
                completionStatus: 'ResultsProduced',
                progress: 1,
                chunkCount: 2,
                rowCount: 2,
                expirationTime: '2099-01-01T00:00:00Z'
              },
              metadata: [{ name: 'id', type: 'TEXT' }],
              data: [['r1']]
            } as T
          };
        }
        if (req.method === 'GET' && req.path.includes('/ssot/query-sql/q-v66/rows')) {
          return {
            status: 200,
            latencyMs: 8,
            byteLength: 50,
            transportMode: 'native-fetch' as const,
            data: {
              queryId: 'q-v66',
              status: { completionStatus: 'Finished', rowCount: 2 },
              data: [['r2']]
            } as T
          };
        }
        return { status: 200, latencyMs: 1, byteLength: 2, transportMode: 'native-fetch' as const, data: [] as T };
      }
    };

    const toolkit = new D360Toolkit({
      transport,
      store,
      defaultApiVersion: () => activeVersion
    });

    // v66 sends adaptiveTimeout (clamped <= 15), querySettings, and workloadName=zana-d360-studio
    const submitted = await toolkit.submitSql({
      orgKey: 'd360-prod',
      dataspace: 'retail',
      sql: 'SELECT id FROM a__dlm',
      caller: 'ui',
      adaptiveTimeout: 99,
      querySettings: { max_execution_time: '60s' }
    });
    expect(submitted.status).toBe('RUNNING');
    expect(submitted.progress).toBe(0.42);
    expect(submitted.chunkCount).toBe(2);
    expect(submitted.expirationTime).toBe('2099-01-01T00:00:00Z');
    expect(submitted.warnings.some((w) => w.includes('LIMIT/FETCH'))).toBe(true);
    const sqlRequests = () => seenRequests.filter((r) => r.path.includes('/ssot/query-sql'));
    expect(sqlRequests()[0].path).toContain('?dataspace=retail&workloadName=zana-d360-studio');
    expect(sqlRequests()[0].body).toEqual({
      sql: 'SELECT id FROM a__dlm',
      rowLimit: UI_SQL_PAGE_SIZE,
      adaptiveTimeout: 15,
      querySettings: { max_execution_time: '60s' }
    });

    // v61 omits adaptiveTimeout and querySettings
    activeVersion = 'v61.0';
    await toolkit.submitSql({
      orgKey: 'd360-prod',
      dataspace: 'retail',
      sql: 'SELECT 1',
      caller: 'cli',
      adaptiveTimeout: 10,
      querySettings: { foo: 'bar' }
    });
    expect(sqlRequests()[1].path).toContain('&workloadName=zana-d360-cli');
    expect(sqlRequests()[1].body).toEqual({ sql: 'SELECT 1', rowLimit: UI_SQL_PAGE_SIZE });

    // v62 sends querySettings but omits adaptiveTimeout
    activeVersion = 'v62.0';
    await toolkit.submitSql({
      orgKey: 'd360-prod',
      dataspace: 'retail',
      sql: 'SELECT 1',
      caller: 'agent',
      adaptiveTimeout: 10,
      querySettings: { foo: 'bar' }
    });
    expect(sqlRequests()[2].path).toContain('&workloadName=zana-d360-agent');
    expect(sqlRequests()[2].body).toEqual({
      sql: 'SELECT 1',
      rowLimit: UI_SQL_PAGE_SIZE,
      querySettings: { foo: 'bar' }
    });

    // getSqlStatus with ResultsProduced + progress:1 => FINISHED, includes waitTimeMs & workloadName
    const st = await toolkit.getSqlStatus('d360-prod', 'q-v66', 'retail', 100, { waitTimeMs: 7500, caller: 'ui' });
    expect(st.status).toBe('FINISHED');
    expect(st.progress).toBe(1);
    const statusReq = seenRequests[seenRequests.length - 1];
    expect(statusReq.path).toContain('dataspace=retail');
    expect(statusReq.path).toContain('workloadName=zana-d360-studio');
    expect(statusReq.path).toContain('waitTimeMs=7500');

    // getSqlRows auto-adds omitSchema=true because q-v66 columns are cached
    const rowsPage = await toolkit.getSqlRows('d360-prod', 'q-v66', { offset: 1, limit: 10, dataspace: 'retail', caller: 'ui' });
    expect(rowsPage.columns.map((c) => c.name)).toEqual(['id']);
    const rowsReq = seenRequests[seenRequests.length - 1];
    expect(rowsReq.path).toContain('omitSchema=true');
    expect(rowsReq.path).toContain('workloadName=zana-d360-studio');
  });

  it('evicts cached query metadata and surfaces expiration errors on server 404/42704 without failing on client clock skew', async () => {
    const db = createMemoryPluginDb();
    const store = new WorkbenchStore(db);
    let nowMs = Date.parse('2026-12-11T12:06:00Z');
    let failNotFound = false;
    const seenRowPaths: string[] = [];

    const transport: SfTransport = {
      async listOrgs() { return []; },
      async loginOrg() { return []; },
      async logoutOrg() { return []; },
      detectProjectDefaultOrg() { return null; },
      clearSessionCache() {},
      async request<T = unknown>(_orgKey: string, req: { method: string; path: string }) {
        if (req.path.includes('/rows')) seenRowPaths.push(req.path);
        if (failNotFound) {
          throw new SalesforceApiError({
            status: 404,
            errorCode: '42704',
            message: 'Salesforce REST 404 Not Found: queryId expired (42704)',
            bodyText: '42704'
          });
        }
        if (req.method === 'POST') {
          return {
            status: 200,
            latencyMs: 5,
            byteLength: 50,
            transportMode: 'native-fetch' as const,
            data: {
              queryId: 'q-exp-1',
              status: {
                completionStatus: 'Finished',
                rowCount: 10,
                expirationTime: '2026-12-11T12:05:00Z'
              },
              metadata: [{ name: 'id', type: 'TEXT' }],
              data: [['1']]
            } as T
          };
        }
        return {
          status: 200,
          latencyMs: 5,
          byteLength: 50,
          transportMode: 'native-fetch' as const,
          data: { queryId: 'q-exp-1', status: { completionStatus: 'Finished', rowCount: 10 }, metadata: [], data: [['2']] } as T
        };
      }
    };

    const toolkit = new D360Toolkit({
      transport,
      store,
      now: () => nowMs
    });

    // Even when local clock appears past expirationTime, server decides validity (handles clock skew)
    await toolkit.submitSql({ orgKey: 'd360-prod', dataspace: 'default', sql: 'SELECT 1' });
    const okPage = await toolkit.getSqlRows('d360-prod', 'q-exp-1', { offset: 1, limit: 10, dataspace: 'default' });
    expect(okPage.columns.map((c) => c.name)).toEqual(['id']);
    expect(seenRowPaths[0]).toContain('omitSchema=true');

    // Server-side 404/42704 evicts cache and normalizes to expiration message
    failNotFound = true;
    await expect(
      toolkit.getSqlRows('d360-prod', 'q-exp-1', { offset: 1, limit: 10, dataspace: 'default' })
    ).rejects.toThrow(/Query result cache expired/i);

    // Subsequent fetch after eviction no longer sends omitSchema=true because cached metadata was dropped
    failNotFound = false;
    await toolkit.getSqlRows('d360-prod', 'q-exp-1', { offset: 0, limit: 10, dataspace: 'default' });
    expect(seenRowPaths[2]).not.toContain('omitSchema=true');
  });

  it('exports SQL rows in 1000-row chunks with omitSchema on follow-up chunks and completes multi-chunk agent queries', async () => {
    const db = createMemoryPluginDb();
    const store = new WorkbenchStore(db);
    const rowRequests: string[] = [];

    const transport: SfTransport = {
      async listOrgs() { return []; },
      async loginOrg() { return []; },
      async logoutOrg() { return []; },
      detectProjectDefaultOrg() { return null; },
      clearSessionCache() {},
      async request<T = unknown>(_orgKey: string, req: { method: string; path: string }) {
        if (req.method === 'POST' && req.path.includes('/ssot/query-sql?')) {
          return {
            status: 200,
            latencyMs: 5,
            byteLength: 50,
            transportMode: 'native-fetch' as const,
            data: {
              queryId: 'q-chunks',
              status: { completionStatus: 'Finished', rowCount: 150 },
              metadata: [{ name: 'id', type: 'TEXT' }],
              data: []
            } as T
          };
        }
        if (req.method === 'GET' && req.path.includes('/ssot/query-sql/q-chunks/rows')) {
          rowRequests.push(req.path);
          const offsetMatch = req.path.match(/offset=(\d+)/);
          const limitMatch = req.path.match(/rowLimit=(\d+)/);
          const offset = offsetMatch ? Number(offsetMatch[1]) : 0;
          const reqLimit = limitMatch ? Number(limitMatch[1]) : 100;
          const batchSize = Math.max(0, Math.min(reqLimit, 75, 150 - offset));
          const rows = Array.from({ length: batchSize }, (_, i) => [`row-${offset + i}`]);
          return {
            status: 200,
            latencyMs: 5,
            byteLength: 100,
            transportMode: 'native-fetch' as const,
            data: {
              queryId: 'q-chunks',
              status: { completionStatus: 'Finished', rowCount: 150 },
              metadata: req.path.includes('omitSchema=true') ? [] : [{ name: 'id', type: 'TEXT' }],
              data: rows
            } as T
          };
        }
        if (req.method === 'GET' && req.path.includes('/ssot/query-sql/q-export-1500/rows')) {
          rowRequests.push(req.path);
          const offsetMatch = req.path.match(/offset=(\d+)/);
          const limitMatch = req.path.match(/rowLimit=(\d+)/);
          const offset = offsetMatch ? Number(offsetMatch[1]) : 0;
          const reqLimit = limitMatch ? Number(limitMatch[1]) : 1000;
          const batchSize = Math.max(0, Math.min(reqLimit, 1500 - offset));
          const rows = Array.from({ length: batchSize }, (_, i) => [`exp-${offset + i}`]);
          return {
            status: 200,
            latencyMs: 5,
            byteLength: 100,
            transportMode: 'native-fetch' as const,
            data: {
              queryId: 'q-export-1500',
              status: { completionStatus: 'Finished', rowCount: 1500 },
              metadata: req.path.includes('omitSchema=true') ? [] : [{ name: 'id', type: 'TEXT' }],
              data: rows
            } as T
          };
        }
        return { status: 200, latencyMs: 1, byteLength: 2, transportMode: 'native-fetch' as const, data: [] as T };
      }
    };

    const toolkit = new D360Toolkit({ transport, store, sleep: async () => {} });

    const multi = await toolkit.executeSqlToCompletion({
      orgKey: 'd360-prod',
      dataspace: 'default',
      sql: 'SELECT id FROM tbl LIMIT 150',
      caller: 'agent',
      maxRows: 150
    });
    expect(multi.rows).toHaveLength(150);
    expect(multi.rows[0]).toEqual(['row-0']);
    expect(multi.rows[149]).toEqual(['row-149']);

    // Verify 1000-row chunk request + omitSchema=true on q-export-1500
    rowRequests.length = 0;
    const exportedChunks = await toolkit.exportSqlRows({
      orgKey: 'd360-prod',
      queryId: 'q-export-1500',
      dataspace: 'default',
      format: 'csv',
      maxRows: 1500
    });
    expect(exportedChunks.rowCount).toBe(1500);
    expect(rowRequests[0]).toContain(`rowLimit=${UI_SQL_MAX_PAGE_SIZE}`);
    expect(rowRequests[1]).toContain('omitSchema=true');
  });

  it('enforces minimum 1s poll cadence relative to poll latency so non-blocking polls honor the full deadline', async () => {
    const db = createMemoryPluginDb();
    const store = new WorkbenchStore(db);
    let clock = 0;
    let statusCalls = 0;
    const sleeps: number[] = [];
    const seenWaitTimes: string[] = [];
    let submitAdaptive: unknown;

    const transport: SfTransport = {
      async listOrgs() { return []; },
      async loginOrg() { return []; },
      async logoutOrg() { return []; },
      detectProjectDefaultOrg() { return null; },
      clearSessionCache() {},
      async request<T = unknown>(_orgKey: string, req: { method: string; path: string; body?: unknown }) {
        if (req.method === 'DELETE') {
          return { status: 200, latencyMs: 10, byteLength: 2, transportMode: 'native-fetch' as const, data: null as T };
        }
        if (req.method === 'POST') submitAdaptive = (req.body as Record<string, unknown> | undefined)?.adaptiveTimeout;
        if (req.method === 'GET' && req.path.includes('/ssot/query-sql/q-slow')) {
          const m = req.path.match(/waitTimeMs=(\d+)/);
          if (m) seenWaitTimes.push(m[1]);
          statusCalls++;
          clock += 300; // Simulate 300ms non-blocking HTTP latency (>= 250ms old threshold!)
        }
        return {
          status: 200,
          latencyMs: 300,
          byteLength: 50,
          transportMode: 'native-fetch' as const,
          data: { queryId: 'q-slow', status: { completionStatus: 'RUNNING', progress: 0.1 } } as T
        };
      }
    };

    const toolkit = new D360Toolkit({
      transport,
      store,
      now: () => clock,
      sleep: async (ms) => {
        sleeps.push(ms);
        clock += ms;
      }
    });

    const res = await toolkit.executeSqlToCompletion({
      orgKey: 'd360-prod',
      dataspace: 'default',
      sql: 'SELECT 1 LIMIT 1',
      caller: 'agent',
      timeoutMs: 5000
    });
    expect(res.status).toBe('CANCELLED');
    expect(statusCalls).toBe(5);
    expect(sleeps).toEqual([700, 700, 700, 700, 700]);
    expect(res.error).toContain('5s elapsed');
    expect(submitAdaptive).toBe(5);
    expect(seenWaitTimes).toEqual(['5000', '4000', '3000', '2000', '1000']);
  });

  it('keeps ResultsProduced without progress/rowCount in RUNNING state and stops row pagination cleanly on deadline', async () => {
    const db = createMemoryPluginDb();
    const store = new WorkbenchStore(db);
    let clock = 0;
    const transport: SfTransport = {
      async listOrgs() { return []; },
      async loginOrg() { return []; },
      async logoutOrg() { return []; },
      detectProjectDefaultOrg() { return null; },
      clearSessionCache() {},
      async request<T = unknown>(_orgKey: string, req: { method: string; path: string }) {
        if (req.method === 'POST' && req.path.includes('/ssot/query-sql?')) {
          return {
            status: 200, latencyMs: 10, byteLength: 80, transportMode: 'native-fetch' as const,
            data: {
              queryId: 'q-rp-partial',
              status: { completionStatus: 'ResultsProduced' },
              metadata: [{ name: 'id', type: 'TEXT' }],
              data: [['r1']]
            } as T
          };
        }
        if (req.method === 'GET' && req.path.includes('/ssot/query-sql/q-rp-partial/rows')) {
          clock += 2500;
          return {
            status: 200, latencyMs: 10, byteLength: 80, transportMode: 'native-fetch' as const,
            data: { queryId: 'q-rp-partial', status: { completionStatus: 'Finished', rowCount: 10 }, data: [['r2']] } as T
          };
        }
        if (req.method === 'GET' && req.path.includes('/ssot/query-sql/q-rp-partial?')) {
          clock += 2000;
          return {
            status: 200, latencyMs: 10, byteLength: 80, transportMode: 'native-fetch' as const,
            data: {
              queryId: 'q-rp-partial',
              status: { completionStatus: 'ResultsProduced', rowCount: 10 },
              metadata: [{ name: 'id', type: 'TEXT' }],
              data: [['r1']]
            } as T
          };
        }
        return { status: 200, latencyMs: 1, byteLength: 2, transportMode: 'native-fetch' as const, data: [] as T };
      }
    };

    const toolkit = new D360Toolkit({ transport, store, now: () => clock, sleep: async () => {} });
    const sub = await toolkit.submitSql({ orgKey: 'd360-prod', dataspace: 'default', sql: 'SELECT id FROM a__dlm LIMIT 10' });
    // ResultsProduced without progress and without totalRowCount must stay RUNNING so polling does not stop early.
    expect(sub.status).toBe('RUNNING');

    const completed = await toolkit.executeSqlToCompletion({
      orgKey: 'd360-prod',
      dataspace: 'default',
      sql: 'SELECT id FROM a__dlm LIMIT 10',
      caller: 'agent',
      maxRows: 10,
      timeoutMs: 4000
    });
    expect(completed.rows).toEqual([['r1'], ['r2']]);
    expect(completed.warnings.some((w) => w.includes('Row retrieval stopped'))).toBe(true);
  });

  it('logs and preserves plain 404 errors while mapping 410 and 42704 to query cache expiration', async () => {
    const db = createMemoryPluginDb();
    const store = new WorkbenchStore(db);
    const warnings: string[] = [];
    let nextErr: SalesforceApiError = new SalesforceApiError({
      status: 404,
      errorCode: 'NOT_FOUND',
      message: 'Salesforce REST 404: The requested resource does not exist',
      bodyText: 'NOT_FOUND'
    });
    const transport: SfTransport = {
      async listOrgs() { return []; },
      async loginOrg() { return []; },
      async logoutOrg() { return []; },
      detectProjectDefaultOrg() { return null; },
      clearSessionCache() {},
      async request<T = unknown>() { throw nextErr; return {} as T; }
    };
    const toolkit = new D360Toolkit({
      transport,
      store,
      logger: { debug() {}, info() {}, warn(m: string) { warnings.push(m); }, error() {} }
    });

    await expect(
      toolkit.getSqlRows('d360-prod', 'q-bad-route', { offset: 0, limit: 10, dataspace: 'retail' })
    ).rejects.toThrow(/requested resource does not exist/i);
    expect(warnings.some((w) => w.includes('q-bad-route') && w.includes('d360-prod') && w.includes('retail'))).toBe(true);

    nextErr = new SalesforceApiError({
      status: 410,
      message: 'Gone',
      bodyText: 'Gone'
    });
    await expect(
      toolkit.getSqlStatus('d360-prod', 'q-gone', 'retail')
    ).rejects.toThrow(/Query result cache expired/i);
  });
});
