// @vitest-environment jsdom
import { CompletionContext, currentCompletions, startCompletion } from '@codemirror/autocomplete';
import { EditorState } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import { cleanup, render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createD360SqlCompletionSource,
  extractQueryTableRefs,
  isCursorInStringOrComment
} from '../app/sql-autocomplete.ts';
import { SqlEditor } from '../app/SqlEditor.tsx';
import type { D360ObjectSummary, SchemaCatalog } from '../shared/types.ts';

const CATALOG: SchemaCatalog = {
  orgKey: 'd360-prod',
  dataspace: 'default',
  cachedAt: 1000,
  includesUnmappedDmos: false,
  objects: [
    {
      name: 'ssot__Individual__dlm',
      displayName: 'Individual',
      kind: 'dmo',
      mapped: true,
      fields: [
        { name: 'ssot__Id__c', displayName: 'Individual Id', type: 'TEXT', isPrimaryKey: true },
        { name: 'ssot__FirstName__c', displayName: 'First Name', type: 'TEXT' },
        { name: 'ssot__LastName__c', displayName: 'Last Name', type: 'TEXT' }
      ]
    },
    {
      name: 'ssot__ContactPointEmail__dlm',
      displayName: 'Contact Point Email',
      kind: 'dmo',
      mapped: true,
      fields: [
        { name: 'ssot__Id__c', type: 'TEXT', isPrimaryKey: true },
        { name: 'ssot__PartyId__c', type: 'TEXT', isForeignKey: true },
        { name: 'ssot__EmailAddress__c', displayName: 'Email Address', type: 'TEXT' }
      ]
    },
    {
      name: 'Web_Events__dll',
      displayName: 'Web Events',
      kind: 'dlo',
      mapped: true,
      fields: []
    },
    {
      name: 'Customer_LTV__cio',
      displayName: 'Customer LTV',
      kind: 'ci',
      mapped: true,
      fields: [{ name: 'lifetime_value__c', type: 'NUMBER' }]
    }
  ]
};

async function runCompletion(
  docWithCursor: string,
  options: {
    catalog?: SchemaCatalog | null;
    explicit?: boolean;
    describeObject?: (name: string) => Promise<D360ObjectSummary | null>;
  } = {}
) {
  const pos = docWithCursor.indexOf('|');
  if (pos === -1) throw new Error('Test doc must include a | cursor marker');
  const doc = docWithCursor.slice(0, pos) + docWithCursor.slice(pos + 1);

  const source = createD360SqlCompletionSource({
    getCatalog: () => (options.catalog === undefined ? CATALOG : options.catalog),
    describeObject: options.describeObject
  });
  const state = EditorState.create({ doc });
  const ctx = new CompletionContext(state, pos, options.explicit ?? false);
  return await source(ctx);
}

describe('D360 SQL object & field autocomplete', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('extracts referenced objects and aliases across FROM, JOIN, and comma lists while ignoring SQL keywords', () => {
    const parsed = extractQueryTableRefs(
      `SELECT i.ssot__Id__c
       FROM ssot__Individual__dlm i
       LEFT JOIN ssot__ContactPointEmail__dlm AS e ON e.ssot__PartyId__c = i.ssot__Id__c
       WHERE i.ssot__FirstName__c = 'JOIN Web_Events__dll'`,
      CATALOG
    );

    expect(parsed.refs.map((r) => ({ name: r.object.name, alias: r.alias }))).toEqual([
      { name: 'ssot__Individual__dlm', alias: 'i' },
      { name: 'ssot__ContactPointEmail__dlm', alias: 'e' }
    ]);
    expect(parsed.byQualifier.get('i')?.name).toBe('ssot__Individual__dlm');
    expect(parsed.byQualifier.get('e')?.name).toBe('ssot__ContactPointEmail__dlm');

    // WHERE after table without alias must NOT be mistaken for an alias
    const noAlias = extractQueryTableRefs('SELECT * FROM ssot__Individual__dlm WHERE ssot__Id__c IS NOT NULL', CATALOG);
    expect(noAlias.refs).toEqual([{ object: CATALOG.objects[0], alias: undefined }]);
  });

  it('suggests catalog objects in FROM and JOIN clauses', async () => {
    const res = await runCompletion('SELECT * FROM ssot|');
    expect(res).not.toBeNull();
    expect(res?.from).toBe('SELECT * FROM '.length);
    const labels = res?.options.map((o) => o.label) ?? [];
    expect(labels).toContain('ssot__Individual__dlm');
    expect(labels).toContain('ssot__ContactPointEmail__dlm');
    expect(labels).toContain('Web_Events__dll');
    expect(labels).toContain('Customer_LTV__cio');

    const indiv = res?.options.find((o) => o.label === 'ssot__Individual__dlm');
    expect(indiv?.detail).toContain('DMO');
    expect(indiv?.detail).toContain('3f');

    // Explicit Ctrl+Space right after JOIN also lists objects
    const joinRes = await runCompletion('SELECT * FROM ssot__Individual__dlm JOIN |', { explicit: true });
    expect(joinRes?.options.map((o) => o.label)).toContain('ssot__ContactPointEmail__dlm');
  });

  it('resolves alias. and ObjectName. dot-qualified field completions immediately after typing a dot', async () => {
    const aliasDot = await runCompletion(
      'SELECT e.| FROM ssot__Individual__dlm i JOIN ssot__ContactPointEmail__dlm e ON e.ssot__PartyId__c = i.ssot__Id__c'
    );
    expect(aliasDot).not.toBeNull();
    expect(aliasDot?.options.map((o) => o.label)).toEqual([
      'ssot__Id__c',
      'ssot__PartyId__c',
      'ssot__EmailAddress__c'
    ]);
    expect(aliasDot?.options[0].detail).toBe('TEXT · PK');
    expect(aliasDot?.options[1].detail).toBe('TEXT · FK');

    // Direct ObjectName.prefix without alias also works (even before FROM is written)
    const objDot = await runCompletion('SELECT ssot__Individual__dlm.First|');
    expect(objDot).not.toBeNull();
    expect(objDot?.from).toBe('SELECT ssot__Individual__dlm.'.length);
    expect(objDot?.options.map((o) => o.label)).toContain('ssot__FirstName__c');
  });

  it('suggests fields from referenced FROM/JOIN tables in SELECT/WHERE and qualifies ambiguous shared columns', async () => {
    const singleTable = await runCompletion('SELECT ssot| FROM ssot__Individual__dlm');
    const singleLabels = singleTable?.options.map((o) => o.label) ?? [];
    expect(singleLabels).toContain('ssot__Id__c');
    expect(singleLabels).toContain('ssot__FirstName__c');
    expect(singleLabels).not.toContain('ssot__EmailAddress__c');

    const joined = await runCompletion(
      'SELECT s| FROM ssot__Individual__dlm i JOIN ssot__ContactPointEmail__dlm e ON i.ssot__Id__c = e.ssot__PartyId__c'
    );
    const joinedLabels = joined?.options.map((o) => o.label) ?? [];
    // Unique fields stay unqualified
    expect(joinedLabels).toContain('ssot__FirstName__c');
    expect(joinedLabels).toContain('ssot__EmailAddress__c');
    // Shared ssot__Id__c is qualified with aliases to avoid SQL ambiguity
    expect(joinedLabels).toContain('i.ssot__Id__c');
    expect(joinedLabels).toContain('e.ssot__Id__c');
    // Aliases themselves are also offered
    expect(joinedLabels).toContain('i');
    expect(joinedLabels).toContain('e');
  });

  it('lazily describes objects whose fields have not loaded yet and deduplicates calls', async () => {
    const describeObject = vi.fn(async (name: string): Promise<D360ObjectSummary | null> => {
      if (name === 'Web_Events__dll') {
        return {
          name: 'Web_Events__dll',
          displayName: 'Web Events',
          kind: 'dlo',
          mapped: true,
          fields: [
            { name: 'event_id__c', type: 'TEXT', isPrimaryKey: true },
            { name: 'page_url__c', type: 'TEXT' }
          ]
        };
      }
      return null;
    });

    const source = createD360SqlCompletionSource({
      getCatalog: () => CATALOG,
      describeObject
    });

    const doc = 'SELECT w. FROM Web_Events__dll w';
    const pos = 'SELECT w.'.length;
    const state = EditorState.create({ doc });

    const first = await source(new CompletionContext(state, pos, false));
    expect(first?.options.map((o) => o.label)).toEqual(['event_id__c', 'page_url__c']);
    expect(describeObject).toHaveBeenCalledTimes(1);

    // Second invocation reuses cached describe attempt instead of firing another RPC
    const second = await source(new CompletionContext(state, pos, false));
    expect(second?.options.map((o) => o.label)).toEqual(['event_id__c', 'page_url__c']);
    expect(describeObject).toHaveBeenCalledTimes(1);
  });

  it('offers matching catalog objects and fields even before a FROM clause is typed, and suppresses inside strings/comments', async () => {
    const beforeFrom = await runCompletion('SELECT lifetime|');
    const labels = beforeFrom?.options.map((o) => o.label) ?? [];
    expect(labels).toContain('lifetime_value__c');
    expect(labels).toContain('Customer_LTV__cio');

    expect(isCursorInStringOrComment("SELECT 'ssot__Id__c'", 12)).toBe(true);
    expect(isCursorInStringOrComment('SELECT * -- ssot__Individual__dlm', 20)).toBe(true);
    expect(isCursorInStringOrComment('SELECT /* ssot */ *', 12)).toBe(true);
    expect(isCursorInStringOrComment("SELECT 'ok' FROM ssot", 20)).toBe(false);

    expect(await runCompletion("SELECT 'ssot|' FROM ssot__Individual__dlm")).toBeNull();
    expect(await runCompletion('SELECT * -- ssot|\nFROM ssot__Individual__dlm')).toBeNull();
  });

  it('mounts SqlEditor with live object/field autocomplete that updates when catalog changes across tabs', async () => {
    const onChange = vi.fn();
    const onRun = vi.fn();
    const { container, rerender } = render(
      <SqlEditor
        tabId="tab-1"
        value="SELECT * FROM ssot"
        onChange={onChange}
        onRun={onRun}
        catalog={null}
      />
    );

    // Switch to tab-2 and then provide catalog -> live ref supplies objects without recreating state
    rerender(
      <SqlEditor
        tabId="tab-2"
        value="SELECT i. FROM ssot__Individual__dlm i"
        onChange={onChange}
        onRun={onRun}
        catalog={CATALOG}
      />
    );

    const cmContent = container.querySelector('.cm-content') as HTMLElement | null;
    expect(cmContent).toBeTruthy();

    // Locate the CodeMirror EditorView mounted in the host element and trigger completion at "SELECT i."
    const cmEditor = container.querySelector('.cm-editor') as HTMLElement;
    const view = EditorView.findFromDOM(cmEditor);
    expect(view).toBeTruthy();

    view!.dispatch({ selection: { anchor: 'SELECT i.'.length } });
    startCompletion(view!);

    await waitFor(() => {
      const items = currentCompletions(view!.state).map((c) => c.label);
      expect(items).toContain('ssot__Id__c');
      expect(items).toContain('ssot__FirstName__c');
    });
  });
});
