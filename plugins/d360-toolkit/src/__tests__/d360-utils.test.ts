import { describe, expect, it } from 'vitest';
import {
  buildDataGraphQueryPath,
  buildStarterSql,
  diffJsonSnapshots,
  extractDataGraphRecords,
  formatRowsAsCsv,
  isValidApiVersion,
  mergeCatalogObjects,
  normalizeDataGraphResult,
  parseApiVersionsResponse,
  stripLeadingSqlComments,
  truncateCellForAgent,
  validateReadOnlySql
} from '../shared/d360-utils.ts';

describe('d360-utils', () => {
  describe('buildStarterSql', () => {
    it('builds default, prefixed, unprefixed, and catalog-sampled starter SQL', () => {
      expect(buildStarterSql('default')).toContain('FROM ssot__Individual__dlm');
      expect(buildStarterSql('sales_emea', { prefix: 'emea' })).toContain('FROM emea_Individual__dlm');
      expect(buildStarterSql('sales_emea', { prefix: 'emea_' })).toContain('FROM emea_Individual__dlm');
      expect(buildStarterSql('sales_emea', { prefix: 'emea', sampleObjectName: 'emea_Order__dlm' })).toContain(
        'FROM emea_Order__dlm'
      );
      expect(buildStarterSql('retail')).toContain('Data Space: retail');
    });
  });

  describe('mergeCatalogObjects', () => {
    it('deduplicates case-insensitively, keeps richer fields and mapped flag, merges dataSpaces, and sorts by name', () => {
      const merged = mergeCatalogObjects(
        [
          {
            name: 'Web_Events__dll',
            displayName: 'Web Events',
            kind: 'dlo',
            mapped: true,
            totalRecords: 1200,
            dataSpaces: ['retail'],
            fields: [{ name: 'event_id__c', type: 'TEXT' }]
          },
          {
            name: 'ssot__Individual__dlm',
            displayName: 'ssot__Individual__dlm',
            kind: 'dmo',
            mapped: false,
            dataSpaces: ['default'],
            fields: []
          }
        ],
        [
          {
            name: 'ssot__individual__dlm',
            displayName: 'Individual',
            kind: 'dmo',
            mapped: true,
            dataSpaces: ['retail'],
            fields: [
              { name: 'ssot__Id__c', type: 'TEXT', isPrimaryKey: true },
              { name: 'ssot__FirstName__c', type: 'TEXT' }
            ]
          },
          {
            name: 'Customer_LTV__cio',
            displayName: 'Customer LTV',
            kind: 'ci',
            mapped: true,
            fields: [{ name: 'ltv__c', type: 'NUMBER' }]
          }
        ]
      );

      expect(merged.map((o) => o.name)).toEqual([
        'Customer_LTV__cio',
        'ssot__Individual__dlm',
        'Web_Events__dll'
      ]);
      const ind = merged.find((o) => o.name === 'ssot__Individual__dlm')!;
      expect(ind.mapped).toBe(true);
      expect(ind.displayName).toBe('Individual');
      expect(ind.fields).toHaveLength(2);
      expect(ind.dataSpaces).toEqual(['default', 'retail']);
    });
  });

  describe('validateReadOnlySql & stripLeadingSqlComments', () => {
    it('strips nested leading line and block comments before checking the verb', () => {
      const sql = `
        -- line comment
        /* block
           comment */
        SELECT ssot__Id__c FROM ssot__Individual__dlm LIMIT 10;
      `;
      expect(stripLeadingSqlComments(sql).startsWith('SELECT')).toBe(true);
      const res = validateReadOnlySql(sql);
      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(res.normalizedSql.endsWith('LIMIT 10')).toBe(true);
      }
    });

    it('requires one read-only statement and ignores quoted text and comments', () => {
      expect(validateReadOnlySql('VALUES (1)').ok).toBe(false);
      expect(validateReadOnlySql('SELECT 1; SELECT 2').ok).toBe(false);
      expect(validateReadOnlySql('EXPLAIN CREATE TABLE example (id INT)').ok).toBe(false);
      expect(validateReadOnlySql('EXPLAIN ANALYZE DELETE FROM ssot__Individual__dlm').ok).toBe(false);
      expect(validateReadOnlySql("SELECT 'a; UPDATE', \"delete\" /* ; DROP */; -- done").ok).toBe(true);
      expect(validateReadOnlySql("SELECT 'unterminated").ok).toBe(false);
    });

    it('allows read-only queries using scalar REPLACE and identifier names like comment or set', () => {
      expect(validateReadOnlySql("SELECT REPLACE(name__c, 'a', 'b') AS clean_name FROM x__dlm").ok).toBe(true);
      expect(validateReadOnlySql('SELECT comment, set, copy, load FROM x__dlm').ok).toBe(true);
      expect(
        validateReadOnlySql("WITH cleaned AS (SELECT REPLACE(email__c, ' ', '') AS e FROM x__dlm) SELECT * FROM cleaned").ok
      ).toBe(true);
      expect(validateReadOnlySql("EXPLAIN ANALYZE SELECT REPLACE(name__c, 'a', 'b') FROM x__dlm").ok).toBe(true);
      expect(validateReadOnlySql('EXPLAIN (FORMAT JSON) SELECT 1').ok).toBe(true);
    });

    it('rejects empty, comment-only, and DML/DDL queries including CTE or chained writes', () => {
      expect(validateReadOnlySql('   ').ok).toBe(false);
      expect(validateReadOnlySql('-- only a comment').ok).toBe(false);
      expect(validateReadOnlySql('/* unterminated').ok).toBe(false);
      expect(validateReadOnlySql('/* comment */ DELETE FROM ssot__Individual__dlm').ok).toBe(false);
      expect(validateReadOnlySql('DROP TABLE foo').ok).toBe(false);
      expect(validateReadOnlySql('INSERT INTO foo VALUES (1)').ok).toBe(false);
      expect(validateReadOnlySql('REPLACE INTO foo VALUES (1)').ok).toBe(false);
      expect(validateReadOnlySql('SET search_path = public').ok).toBe(false);
      expect(validateReadOnlySql('WITH d AS (DELETE FROM foo) SELECT * FROM d').ok).toBe(false);
      expect(validateReadOnlySql('SELECT * INTO backup_tbl FROM foo').ok).toBe(false);
      expect(validateReadOnlySql('SELECT 1; REPLACE INTO foo VALUES (1)').ok).toBe(false);
    });
  });

  describe('buildDataGraphQueryPath', () => {
    it('builds Primary Key ID path with projections and noCache', () => {
      const built = buildDataGraphQueryPath('v65.0', {
        graphEntityName: 'Unified_Profile_RT',
        graphType: 'standard',
        dataspace: 'retail',
        mode: 'id',
        recordId: 'ui_001',
        fields: 'UnifiedIndividual__dlm.ssot__FirstName__c',
        filters: '[SalesOrder__dlm.Total__c > 100]',
        live: true,
        noCache: true
      });
      expect(built.effectiveLive).toBe(true);
      expect(built.warnings).toEqual([]);
      expect(built.path).toContain('/services/data/v65.0/ssot/data-graphs/data/Unified_Profile_RT/ui_001?');
      expect(built.path).toContain('dataspace=retail');
      expect(built.path).toContain('live=true');
      expect(built.path).toContain('noCache=true');
      expect(built.path).toContain('fields=%5BUnifiedIndividual__dlm.ssot__FirstName__c%5D');
      expect(built.path).toContain('filters=%5BSalesOrder__dlm.Total__c+%3E+100%5D');
    });

    it('omits live=true on Real-Time graphs with a clear warning and warns on multiple contact keys', () => {
      const built = buildDataGraphQueryPath('v65.0', {
        graphEntityName: 'RT_Profile',
        graphType: 'real-time',
        mode: 'lookup',
        lookupKeys: [
          { fieldPath: 'ContactPointEmail__dlm.EmailAddress__c', value: 'a@b.com' },
          { fieldPath: 'ContactPointPhone__dlm.TelephoneNumber__c', value: '+15551234' }
        ],
        live: true
      });
      expect(built.effectiveLive).toBe(false);
      expect(built.path).not.toContain('live=true');
      expect(built.path).toContain('lookupKeys=');
      expect(built.warnings.length).toBe(2);
      expect(built.warnings.some((w) => w.includes('contact lookups'))).toBe(true);
      expect(built.warnings.some((w) => w.includes('live=true is not supported'))).toBe(true);
    });

    it.each(['a,b', 'a]b', 'a=b'])('rejects an ambiguous lookup value %s', (value) => {
      expect(() => buildDataGraphQueryPath('v65.0', {
        graphEntityName: 'G1',
        mode: 'lookup',
        lookupKeys: [{ fieldPath: 'Object__dlm.Field__c', value }]
      })).toThrow(/lookup key/i);
    });

    it('rejects dot-segment traversal and invalid Salesforce identifiers', () => {
      expect(() =>
        buildDataGraphQueryPath('v65.0', { graphEntityName: '../actions/refresh', mode: 'id', recordId: '1' })
      ).toThrow(/Invalid Data Graph entity name/i);
      expect(() =>
        buildDataGraphQueryPath('v65.0', { graphEntityName: 'G1', mode: 'id', recordId: '..' })
      ).toThrow(/Invalid Primary Key Record ID/i);
      expect(() =>
        buildDataGraphQueryPath('v65.0', { graphEntityName: 'G1', mode: 'id', recordId: '.' })
      ).toThrow(/Invalid Primary Key Record ID/i);
      expect(() =>
        buildDataGraphQueryPath('v65.0', { graphEntityName: 'G1', mode: 'id', recordId: '%2e%2e' })
      ).toThrow(/Invalid Primary Key Record ID/i);
      expect(() =>
        buildDataGraphQueryPath('v65.0', { graphEntityName: 'G1', mode: 'id', recordId: 'a/b' })
      ).toThrow(/Invalid Primary Key Record ID/i);
    });

    it('throws on missing entity name, recordId, or lookupKeys', () => {
      expect(() =>
        buildDataGraphQueryPath('v65.0', { graphEntityName: ' ', mode: 'id', recordId: '1' })
      ).toThrow(/entity name/i);
      expect(() =>
        buildDataGraphQueryPath('v65.0', { graphEntityName: 'G1', mode: 'id', recordId: ' ' })
      ).toThrow(/Record ID/i);
      expect(() =>
        buildDataGraphQueryPath('v65.0', { graphEntityName: 'G1', mode: 'lookup', lookupKeys: [] })
      ).toThrow(/At least one lookup key/i);
    });
  });

  describe('extractDataGraphRecords & normalizeDataGraphResult', () => {
    it('normalizes v65 jsonBlob wrappers, v66 data arrays, records arrays, and raw objects', () => {
      expect(extractDataGraphRecords(null)).toEqual([]);
      expect(extractDataGraphRecords({ data: [{ jsonBlob: '{"id":"1","score":99}' }] })).toEqual([
        { id: '1', score: 99 }
      ]);
      expect(extractDataGraphRecords({ records: [{ json: '{"name":"Maya"}' }] })).toEqual([{ name: 'Maya' }]);
      expect(extractDataGraphRecords([{ jsonBlob: 'not-valid-json' }])).toEqual([{ jsonBlob: 'not-valid-json' }]);
      expect(extractDataGraphRecords({ jsonBlob: '{"ok":true}' })).toEqual([{ ok: true }]);
      expect(extractDataGraphRecords({ plain: 1 })).toEqual([{ plain: 1 }]);
      expect(extractDataGraphRecords('{"scalar":true}')).toEqual([{ scalar: true }]);
    });

    it('adds a warning when a Real-Time Data Graph payload exceeds 200 KB and propagates dataspacePrefix', () => {
      const res = normalizeDataGraphResult({
        graphEntityName: 'RT_Profile',
        graphType: 'real-time',
        dataspace: 'sales_emea',
        dataspacePrefix: 'emea',
        requestPath: '/services/data/v65.0/ssot/data-graphs/data/RT_Profile/1',
        rawResponse: { data: [{ jsonBlob: '{"id":"1"}' }] },
        latencyMs: 42,
        byteLength: 220 * 1024,
        transportMode: 'native-fetch',
        warnings: []
      });
      expect(res.records).toEqual([{ id: '1' }]);
      expect(res.dataspacePrefix).toBe('emea');
      expect(res.warnings.some((w) => w.includes('200 KB'))).toBe(true);
    });
  });

  describe('diffJsonSnapshots', () => {
    it('detects added, changed, and removed fields across nested objects and arrays', () => {
      const prev = {
        score: 70,
        tier: 'Gold',
        removedKey: true,
        events: [{ id: 'e1', qty: 1 }, { id: 'e2', qty: 2 }],
        shapeShift: [1, 2]
      };
      const next = {
        score: 88,
        tier: 'Gold',
        addedKey: 'new',
        events: [{ id: 'e1', qty: 3 }],
        shapeShift: { converted: true }
      };
      const diffs = diffJsonSnapshots(prev, next);
      expect(diffs.get('score')).toBe('changed');
      expect(diffs.get('tier')).toBeUndefined();
      expect(diffs.get('removedKey')).toBe('removed');
      expect(diffs.get('addedKey')).toBe('added');
      expect(diffs.get('events[0].qty')).toBe('changed');
      expect(diffs.get('events[1]')).toBe('removed');
      expect(diffs.get('shapeShift')).toBe('changed');

      const addedArr = diffJsonSnapshots([1], [1, 2]);
      expect(addedArr.get('[1]')).toBe('added');
    });
  });

  describe('formatRowsAsCsv, truncateCellForAgent, isValidApiVersion', () => {
    it('formats CSV with RFC4180 quoting, null/object handling, formula neutralization, and numeric preservation', () => {
      const csv = formatRowsAsCsv(
        [
          { name: 'id', type: 'TEXT' },
          { name: 'note', type: 'TEXT' },
          { name: 'meta', type: 'JSON' },
          { name: 'delta', type: 'NUMBER' },
          { name: '=alias_cmd', type: 'TEXT' }
        ],
        [
          ['1', 'hello, "world"', { k: 1 }, -42.5, '=SUM(A1:A2)'],
          ['2', null, 'line1\nline2', 0, '  +cmd'],
          ['3', '@evil', '\t=1+1', -1, '-1+1']
        ]
      );
      expect(csv).toBe(
        "id,note,meta,delta,'=alias_cmd\n" +
        '1,"hello, ""world""","{""k"":1}",-42.5,\'=SUM(A1:A2)\n' +
        "2,,\"line1\nline2\",0,'  +cmd\n" +
        "3,'@evil,'\t=1+1,-1,'-1+1"
      );
    });

    it('truncates long string and object cells for agent safety', () => {
      const longStr = 'a'.repeat(50);
      expect(truncateCellForAgent(longStr, 10)).toBe('aaaaaaaaaa… [truncated]');
      expect(truncateCellForAgent({ blob: 'b'.repeat(50) }, 12)).toContain('… [truncated]');
      expect(truncateCellForAgent(123, 10)).toBe(123);
    });

    it('validates Salesforce API version format', () => {
      expect(isValidApiVersion('v65.0')).toBe(true);
      expect(isValidApiVersion('v100.0')).toBe(true);
      expect(isValidApiVersion('65.0')).toBe(false);
      expect(isValidApiVersion('v65.1')).toBe(false);
    });
  });

  describe('parseApiVersionsResponse', () => {
    const entry = (version: unknown) => ({ label: 'x', url: `/services/data/v${version}`, version });

    it('returns the 5 newest versions, newest first, normalized to vNN.0', () => {
      const raw = ['60.0', '61.0', '62.0', '63.0', '64.0', '65.0', '66.0'].map(entry);
      expect(parseApiVersionsResponse(raw)).toEqual(['v66.0', 'v65.0', 'v64.0', 'v63.0', 'v62.0']);
    });

    it('sorts numerically, de-dupes, and accepts already-prefixed versions', () => {
      const raw = [entry('9.0'), entry('100.0'), entry('66.0'), entry('v66.0'), entry('65.0')];
      expect(parseApiVersionsResponse(raw)).toEqual(['v100.0', 'v66.0', 'v65.0']);
    });

    it('skips malformed entries', () => {
      const raw = [null, 'v66.0', {}, entry(66), entry('66.5'), entry(' 64.0 '), entry('abc')];
      expect(parseApiVersionsResponse(raw)).toEqual(['v64.0']);
    });

    it('handles empty, non-array, and limit boundary inputs', () => {
      expect(parseApiVersionsResponse([])).toEqual([]);
      expect(parseApiVersionsResponse({ versions: [] })).toEqual([]);
      expect(parseApiVersionsResponse(null)).toEqual([]);
      expect(parseApiVersionsResponse([entry('66.0'), entry('65.0')], 1)).toEqual(['v66.0']);
      expect(parseApiVersionsResponse([entry('66.0')], 0)).toEqual([]);
    });
  });
});
