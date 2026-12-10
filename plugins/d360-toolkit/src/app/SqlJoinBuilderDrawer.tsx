import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { D360ObjectSummary, D360RelationshipInfo, SchemaCatalog } from '../shared/types.ts';
import { SearchInput } from './SearchInput.tsx';
import {
  buildJoinedSelectSql,
  buildRelationshipGraph,
  detectInitialBaseTable,
  findBestJoinEdge,
  findJoinPath,
  formatJoinClause,
  generateTableAlias,
  injectJoinsIntoSql,
  resolveKeyQualifierPair,
  SQL_JOIN_TYPES,
  suggestRelatedObjects,
  type JoinGraphEdge,
  type JoinStep,
  type JoinTableNode,
  type SqlJoinType,
  type SuggestedJoinTarget
} from './sql-join-helper.ts';

export interface SqlJoinBuilderDrawerProps {
  width: number;
  orgKey: string | null;
  dataspace: string;
  catalog: SchemaCatalog | null;
  currentSql: string;
  pendingTarget?: { seq: number; objectName: string } | null;
  rpcCall: <T = unknown>(method: string, args?: Record<string, unknown>) => Promise<T>;
  onDescribeObject?: (objectName: string) => Promise<D360ObjectSummary | null | void>;
  onInsertJoins: (nextSql: string) => void;
  onReplaceQuery: (nextSql: string) => void;
  onClose: () => void;
}

function formatCardinality(cardinality?: string): string | null {
  if (!cardinality) return null;
  const upper = cardinality.toUpperCase();
  if (upper === 'NTOONE' || upper === 'MANYTOONE') return 'N:1';
  if (upper === 'ONETOMANY') return '1:N';
  if (upper === 'ONETOONE') return '1:1';
  if (upper === 'MANYTOMANY') return 'N:M';
  return upper;
}

function pickDefaultField(obj: D360ObjectSummary | undefined): string {
  if (!obj || obj.fields.length === 0) return '';
  const pk = obj.fields.find((f) => f.isPrimaryKey);
  if (pk) return pk.name;
  const idField = obj.fields.find((f) => /^ssot__id__c$|^id$/i.test(f.name));
  return idField?.name ?? obj.fields[0].name;
}

function buildStepFromEdge(params: {
  id: string;
  leftNode: JoinTableNode;
  rightObjectName: string;
  rightAlias: string;
  edge: JoinGraphEdge | null;
  joinType?: SqlJoinType;
  objByLower: ReadonlyMap<string, D360ObjectSummary>;
}): JoinStep {
  const { id, leftNode, rightObjectName, rightAlias, edge, joinType = 'LEFT JOIN', objByLower } = params;
  const leftObj = objByLower.get(leftNode.objectName.toLowerCase());
  const rightObj = objByLower.get(rightObjectName.toLowerCase());

  const leftField = edge?.fromField || pickDefaultField(leftObj);
  const rightField = edge?.toField || pickDefaultField(rightObj);
  const kqPair = resolveKeyQualifierPair(leftObj, leftField, rightObj, rightField);

  return {
    id,
    leftAlias: leftNode.alias,
    leftObjectName: leftNode.objectName,
    leftField,
    joinType,
    rightObjectName,
    rightAlias,
    rightField,
    source: edge ? edge.source : 'manual',
    cardinality: edge?.cardinality,
    relationshipName: edge?.relationshipName,
    includeKeyQualifier: Boolean(kqPair.leftKeyQualifier && kqPair.rightKeyQualifier),
    leftKeyQualifier: kqPair.leftKeyQualifier,
    rightKeyQualifier: kqPair.rightKeyQualifier
  };
}

function JoinStepCard({
  step,
  index,
  availableLeftTables,
  leftObj,
  rightObj,
  onUpdateStep,
  onRemoveStep
}: {
  step: JoinStep;
  index: number;
  availableLeftTables: readonly JoinTableNode[];
  leftObj: D360ObjectSummary | undefined;
  rightObj: D360ObjectSummary | undefined;
  onUpdateStep: (stepId: string, updater: (prev: JoinStep) => JoinStep) => void;
  onRemoveStep: (stepId: string) => void;
}) {
  const cardBadge = formatCardinality(step.cardinality);
  const leftFields = leftObj?.fields ?? [];
  const rightFields = rightObj?.fields ?? [];
  const hasLeftFieldInList = leftFields.some((f) => f.name === step.leftField);
  const hasRightFieldInList = rightFields.some((f) => f.name === step.rightField);

  const sourceLabel =
    step.source === 'relationship' ? 'D360 Rel' : step.source === 'heuristic' ? 'Heuristic' : 'Manual';
  const sourceClass =
    step.source === 'relationship'
      ? 'd360-badge-rt'
      : step.source === 'heuristic'
        ? 'd360-badge-ds'
        : 'd360-badge-muted';

  const applyFieldPair = (nextLeftField: string, nextRightField: string, nextLeftObj = leftObj) => {
    const kq = resolveKeyQualifierPair(nextLeftObj, nextLeftField, rightObj, nextRightField);
    onUpdateStep(step.id, (prev) => ({
      ...prev,
      leftField: nextLeftField,
      rightField: nextRightField,
      leftKeyQualifier: kq.leftKeyQualifier,
      rightKeyQualifier: kq.rightKeyQualifier,
      includeKeyQualifier:
        kq.leftKeyQualifier && kq.rightKeyQualifier
          ? prev.leftKeyQualifier && prev.rightKeyQualifier
            ? prev.includeKeyQualifier
            : true
          : false
    }));
  };

  return (
    <div className="d360-join-card" data-testid={`d360-join-step-${index}`}>
      <div className="d360-join-card-head">
        <select
          className="d360-select d360-join-type-select"
          aria-label={`Join type for ${step.rightObjectName}`}
          value={step.joinType}
          onChange={(e) => {
            const nextType = e.target.value as SqlJoinType;
            onUpdateStep(step.id, (prev) => ({ ...prev, joinType: nextType }));
          }}
        >
          {SQL_JOIN_TYPES.map((jt) => (
            <option key={jt} value={jt}>
              {jt}
            </option>
          ))}
        </select>

        <div className="d360-join-card-badges">
          <span className={`d360-badge ${sourceClass}`}>{sourceLabel}</span>
          {cardBadge && <span className="d360-badge d360-badge-muted">{cardBadge}</span>}
          <button
            type="button"
            className="d360-doc-tab-btn d360-doc-tab-close"
            aria-label={`Remove join ${step.rightObjectName}`}
            title={`Remove ${step.rightObjectName}`}
            onClick={() => onRemoveStep(step.id)}
          >
            ×
          </button>
        </div>
      </div>

      <div className="d360-join-target-row">
        <code className="d360-join-obj-name" title={step.rightObjectName}>
          {step.rightObjectName}
        </code>
        <label className="d360-join-alias-wrap">
          <span>AS</span>
          <input
            type="text"
            className="d360-input d360-join-alias-input"
            aria-label={`Alias for ${step.rightObjectName}`}
            value={step.rightAlias}
            onChange={(e) => {
              const cleaned = e.target.value.replace(/[^A-Za-z0-9_]/g, '');
              onUpdateStep(step.id, (prev) => ({ ...prev, rightAlias: cleaned || prev.rightAlias }));
            }}
          />
        </label>
      </div>

      {step.joinType !== 'CROSS JOIN' && (
        <div className="d360-join-on-grid">
          <div className="d360-join-on-side">
            <span className="d360-join-on-label">Left ({availableLeftTables.length > 1 ? 'Table' : step.leftAlias})</span>
            {availableLeftTables.length > 1 && (
              <select
                className="d360-select d360-join-field-select"
                aria-label={`Left table for join ${index + 1}`}
                value={step.leftAlias}
                onChange={(e) => {
                  const chosen = availableLeftTables.find((t) => t.alias === e.target.value);
                  if (!chosen) return;
                  onUpdateStep(step.id, (prev) => ({
                    ...prev,
                    leftAlias: chosen.alias,
                    leftObjectName: chosen.objectName
                  }));
                }}
              >
                {availableLeftTables.map((t) => (
                  <option key={t.alias} value={t.alias}>
                    {t.alias} ({t.objectName})
                  </option>
                ))}
              </select>
            )}
            <select
              className="d360-select d360-join-field-select"
              aria-label={`Left join field for ${step.rightObjectName}`}
              value={step.leftField}
              onChange={(e) => applyFieldPair(e.target.value, step.rightField)}
            >
              {!hasLeftFieldInList && step.leftField && (
                <option value={step.leftField}>{step.leftField}</option>
              )}
              {leftFields.length === 0 && !step.leftField && (
                <option value="">Loading fields…</option>
              )}
              {leftFields.map((f) => (
                <option key={f.name} value={f.name}>
                  {f.name}
                  {f.isPrimaryKey ? ' (PK)' : f.isForeignKey ? ' (FK)' : ''}
                </option>
              ))}
            </select>
          </div>

          <span className="d360-join-eq" aria-hidden="true">
            =
          </span>

          <div className="d360-join-on-side">
            <span className="d360-join-on-label">Right ({step.rightAlias})</span>
            <select
              className="d360-select d360-join-field-select"
              aria-label={`Right join field for ${step.rightObjectName}`}
              value={step.rightField}
              onChange={(e) => applyFieldPair(step.leftField, e.target.value)}
            >
              {!hasRightFieldInList && step.rightField && (
                <option value={step.rightField}>{step.rightField}</option>
              )}
              {rightFields.length === 0 && !step.rightField && (
                <option value="">Loading fields…</option>
              )}
              {rightFields.map((f) => (
                <option key={f.name} value={f.name}>
                  {f.name}
                  {f.isPrimaryKey ? ' (PK)' : f.isForeignKey ? ' (FK)' : ''}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {step.joinType !== 'CROSS JOIN' && step.leftKeyQualifier && step.rightKeyQualifier && (
        <label className="d360-join-kq-toggle">
          <input
            type="checkbox"
            checked={step.includeKeyQualifier}
            onChange={(e) =>
              onUpdateStep(step.id, (prev) => ({ ...prev, includeKeyQualifier: e.target.checked }))
            }
          />
          <span className="d360-join-kq-text">
            <span>Null-safe KQ_:</span>{' '}
            <code>
              {step.leftAlias}.{step.leftKeyQualifier} IS NOT DISTINCT FROM {step.rightAlias}.
              {step.rightKeyQualifier}
            </code>
          </span>
        </label>
      )}
    </div>
  );
}

/**
 * Right-side Data 360 SQL Join Builder drawer.
 * Discovers 1-hop and 2-hop D360 relationships (plus PK/FK heuristics), supports
 * multi-table join chains with null-safe `KQ_` (`IS NOT DISTINCT FROM`) pairing,
 * and injects or replaces SQL in the active editor tab.
 */
export function SqlJoinBuilderDrawer({
  width,
  orgKey,
  dataspace,
  catalog,
  currentSql,
  pendingTarget,
  rpcCall,
  onDescribeObject,
  onInsertJoins,
  onReplaceQuery,
  onClose
}: SqlJoinBuilderDrawerProps) {
  const objects = catalog?.objects ?? [];
  const objByLower = useMemo(() => {
    const map = new Map<string, D360ObjectSummary>();
    for (const obj of objects) map.set(obj.name.toLowerCase(), obj);
    return map;
  }, [objects]);

  const initialBase = useMemo<JoinTableNode>(() => {
    const detected = detectInitialBaseTable(currentSql, catalog);
    if (detected) {
      return {
        objectName: detected.objectName,
        alias: detected.alias || generateTableAlias(detected.objectName, new Set())
      };
    }
    const firstObj = objects[0];
    if (firstObj) {
      return {
        objectName: firstObj.name,
        alias: generateTableAlias(firstObj.name, new Set())
      };
    }
    return { objectName: '', alias: 't1' };
  }, []);

  const [baseTable, setBaseTable] = useState<JoinTableNode>(initialBase);
  const [steps, setSteps] = useState<JoinStep[]>([]);
  const [addSearch, setAddSearch] = useState('');
  const [fetchedRels, setFetchedRels] = useState<D360RelationshipInfo[]>([]);
  const [loadingRels, setLoadingRels] = useState(false);

  const stepSeqRef = useRef(0);
  const fetchedRelObjectsRef = useRef(new Set<string>());
  const describedObjectsRef = useRef(new Set<string>());
  const handledTargetSeqRef = useRef<number>(0);
  const scopeKey = `${orgKey ?? ''}::${dataspace}`;
  const lastScopeRef = useRef(scopeKey);

  // Reset fetched metadata caches if org/dataspace changes
  useEffect(() => {
    if (lastScopeRef.current !== scopeKey) {
      lastScopeRef.current = scopeKey;
      fetchedRelObjectsRef.current.clear();
      describedObjectsRef.current.clear();
      setFetchedRels([]);
    }
  }, [scopeKey]);

  // Populate base table once catalog finishes loading if it started empty
  useEffect(() => {
    if (baseTable.objectName || objects.length === 0) return;
    const detected = detectInitialBaseTable(currentSql, catalog);
    const chosenName = detected?.objectName ?? objects[0].name;
    setBaseTable({
      objectName: chosenName,
      alias: detected?.alias || generateTableAlias(chosenName, new Set())
    });
  }, [baseTable.objectName, objects, currentSql, catalog]);

  const activeTables = useMemo<JoinTableNode[]>(() => {
    const list: JoinTableNode[] = [];
    if (baseTable.objectName) list.push(baseTable);
    for (const s of steps) {
      list.push({ objectName: s.rightObjectName, alias: s.rightAlias });
    }
    return list;
  }, [baseTable, steps]);

  const graph = useMemo(() => buildRelationshipGraph(objects, fetchedRels), [objects, fetchedRels]);

  // Lazily hydrate relationships & fields for active objects in the chain
  useEffect(() => {
    if (!orgKey || activeTables.length === 0) return;
    let cancelled = false;
    const targetsToFetchRel: string[] = [];
    const targetsToDescribe: string[] = [];

    for (const node of activeTables) {
      const lower = node.objectName.toLowerCase();
      const obj = objByLower.get(lower);
      if (obj && obj.fields.length === 0 && onDescribeObject && !describedObjectsRef.current.has(lower)) {
        describedObjectsRef.current.add(lower);
        targetsToDescribe.push(node.objectName);
      }
      if ((!obj || obj.kind === 'dmo') && !fetchedRelObjectsRef.current.has(lower)) {
        fetchedRelObjectsRef.current.add(lower);
        targetsToFetchRel.push(node.objectName);
      }
    }

    for (const name of targetsToDescribe) {
      void onDescribeObject?.(name);
    }

    if (targetsToFetchRel.length === 0) return;

    setLoadingRels(true);
    void Promise.allSettled(
      targetsToFetchRel.map((objectName) =>
        rpcCall<D360RelationshipInfo[]>('catalog.relationships', {
          orgKey,
          dataspace,
          objectName
        })
      )
    )
      .then((results) => {
        if (cancelled) return;
        const incoming: D360RelationshipInfo[] = [];
        for (const r of results) {
          if (r.status === 'fulfilled' && Array.isArray(r.value)) {
            incoming.push(...r.value);
          }
        }
        if (incoming.length > 0) {
          setFetchedRels((prev) => [...prev, ...incoming]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingRels(false);
      });

    return () => {
      cancelled = true;
    };
  }, [orgKey, dataspace, activeTables, objByLower, rpcCall, onDescribeObject]);

  // Re-populate empty step fields or KQ pairs once lazy describeObject finishes
  useEffect(() => {
    setSteps((prev) => {
      let changed = false;
      const next = prev.map((step) => {
        const leftObj = objByLower.get(step.leftObjectName.toLowerCase());
        const rightObj = objByLower.get(step.rightObjectName.toLowerCase());
        let leftField = step.leftField;
        let rightField = step.rightField;
        let source = step.source;
        if ((!leftField || !rightField) && leftObj && rightObj) {
          const edge = findBestJoinEdge(leftObj, rightObj, graph);
          if (edge) {
            leftField = leftField || edge.fromField;
            rightField = rightField || edge.toField;
            if (source === 'manual') source = edge.source;
          } else {
            leftField = leftField || pickDefaultField(leftObj);
            rightField = rightField || pickDefaultField(rightObj);
          }
        }
        const kq = resolveKeyQualifierPair(leftObj, leftField, rightObj, rightField);
        const kqChanged =
          kq.leftKeyQualifier !== step.leftKeyQualifier || kq.rightKeyQualifier !== step.rightKeyQualifier;
        if (leftField !== step.leftField || rightField !== step.rightField || source !== step.source || kqChanged) {
          changed = true;
          return {
            ...step,
            leftField,
            rightField,
            source,
            leftKeyQualifier: kq.leftKeyQualifier,
            rightKeyQualifier: kq.rightKeyQualifier,
            includeKeyQualifier:
              kq.leftKeyQualifier && kq.rightKeyQualifier
                ? step.leftKeyQualifier && step.rightKeyQualifier
                  ? step.includeKeyQualifier
                  : true
                : false
          };
        }
        return step;
      });
      return changed ? next : prev;
    });
  }, [objByLower, graph]);

  const addObjectToChain = useCallback(
    (targetObjectName: string, precomputed?: { anchorAlias?: string; edges?: JoinGraphEdge[] }) => {
      if (!targetObjectName) return;
      if (!baseTable.objectName) {
        setBaseTable({
          objectName: targetObjectName,
          alias: generateTableAlias(targetObjectName, new Set())
        });
        return;
      }

      const currentNodes: JoinTableNode[] = [
        baseTable,
        ...steps.map((s) => ({ objectName: s.rightObjectName, alias: s.rightAlias }))
      ];
      const usedAliases = new Set(currentNodes.map((n) => n.alias));

      let anchorNode =
        (precomputed?.anchorAlias
          ? currentNodes.find((n) => n.alias === precomputed.anchorAlias)
          : undefined) ?? currentNodes[currentNodes.length - 1];
      let edges = precomputed?.edges;

      if (!edges || edges.length === 0) {
        const found = findJoinPath(currentNodes, targetObjectName, objects, graph, 2);
        if (found) {
          anchorNode = found.anchor;
          edges = found.edges;
        }
      }

      const newSteps: JoinStep[] = [];
      if (edges && edges.length > 0) {
        let leftNode = anchorNode;
        for (const edge of edges) {
          const rightName = objByLower.get(edge.toObject.toLowerCase())?.name ?? edge.toObject;
          const rightAlias = generateTableAlias(rightName, usedAliases);
          usedAliases.add(rightAlias);
          stepSeqRef.current += 1;
          newSteps.push(
            buildStepFromEdge({
              id: `join-${stepSeqRef.current}`,
              leftNode,
              rightObjectName: rightName,
              rightAlias,
              edge,
              objByLower
            })
          );
          leftNode = { objectName: rightName, alias: rightAlias };
        }
      } else {
        const resolvedName = objByLower.get(targetObjectName.toLowerCase())?.name ?? targetObjectName;
        const rightAlias = generateTableAlias(resolvedName, usedAliases);
        usedAliases.add(rightAlias);
        stepSeqRef.current += 1;
        newSteps.push(
          buildStepFromEdge({
            id: `join-${stepSeqRef.current}`,
            leftNode: anchorNode,
            rightObjectName: resolvedName,
            rightAlias,
            edge: null,
            objByLower
          })
        );
      }

      setSteps((prev) => [...prev, ...newSteps]);
      setAddSearch('');
    },
    [baseTable, steps, objects, graph, objByLower]
  );

  // Handle "+ Join" trigger from Schema Explorer
  useEffect(() => {
    if (!pendingTarget || pendingTarget.seq <= handledTargetSeqRef.current) return;
    handledTargetSeqRef.current = pendingTarget.seq;
    const targetName = pendingTarget.objectName;
    if (!targetName) return;
    if (!baseTable.objectName) {
      setBaseTable({
        objectName: targetName,
        alias: generateTableAlias(targetName, new Set())
      });
      return;
    }
    const alreadyActive = activeTables.some((t) => t.objectName.toLowerCase() === targetName.toLowerCase());
    if (!alreadyActive) {
      addObjectToChain(targetName);
    }
  }, [pendingTarget, baseTable.objectName, activeTables, addObjectToChain]);

  const suggestions = useMemo<SuggestedJoinTarget[]>(
    () => suggestRelatedObjects(activeTables, objects, graph, 10),
    [activeTables, objects, graph]
  );

  const filteredCatalogObjects = useMemo(() => {
    const q = addSearch.trim().toLowerCase();
    if (!q) return [];
    return objects
      .filter(
        (obj) =>
          obj.name.toLowerCase().includes(q) || (obj.displayName && obj.displayName.toLowerCase().includes(q))
      )
      .slice(0, 12);
  }, [objects, addSearch]);

  const handleUpdateStep = (stepId: string, updater: (prev: JoinStep) => JoinStep) => {
    setSteps((prev) => prev.map((s) => (s.id === stepId ? updater(s) : s)));
  };

  const handleRemoveStep = (stepId: string) => {
    setSteps((prev) => {
      const removed = prev.find((s) => s.id === stepId);
      if (!removed) return prev;
      const removedAliases = new Set<string>([removed.rightAlias]);
      const kept: JoinStep[] = [];
      for (const s of prev) {
        if (s.id === stepId) continue;
        if (removedAliases.has(s.leftAlias)) {
          removedAliases.add(s.rightAlias);
          continue;
        }
        kept.push(s);
      }
      return kept;
    });
  };

  const previewSql = useMemo(() => {
    if (!baseTable.objectName) return '';
    if (steps.length === 0) {
      return `FROM ${baseTable.objectName} ${baseTable.alias}`;
    }
    return steps.map(formatJoinClause).join('\n');
  }, [baseTable, steps]);

  const handleInsertClick = () => {
    if (!baseTable.objectName || steps.length === 0) return;
    onInsertJoins(injectJoinsIntoSql(currentSql, baseTable, steps));
  };

  const handleReplaceClick = () => {
    if (!baseTable.objectName) return;
    onReplaceQuery(buildJoinedSelectSql(baseTable, steps));
  };

  return (
    <aside
      className="d360-drawer d360-join-drawer"
      data-testid="d360-join-builder-drawer"
      style={{ width: `${width}px`, flex: `0 0 ${width}px` }}
    >
      <div className="d360-sidebar-head">
        <div className="d360-row-between">
          <span className="d360-section-label">Join Builder</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span className="d360-badge d360-badge-ds">Data 360 SQL</span>
            <button
              type="button"
              className="d360-btn d360-btn-sm"
              aria-label="Close Join Builder"
              onClick={onClose}
            >
              ✕
            </button>
          </div>
        </div>
      </div>

      <div className="d360-scroll d360-join-body">
        {/* Base Table (FROM) */}
        <section className="d360-join-section">
          <div className="d360-join-section-title">
            <span>Base Table (FROM)</span>
            {loadingRels && <span className="d360-join-loading-hint">Loading relationships…</span>}
          </div>
          <div className="d360-join-base-row">
            <select
              className="d360-select d360-join-base-select"
              aria-label="Base FROM table"
              value={baseTable.objectName}
              onChange={(e) => {
                const nextObj = e.target.value;
                setBaseTable({
                  objectName: nextObj,
                  alias: nextObj ? generateTableAlias(nextObj, new Set()) : 't1'
                });
                setSteps([]);
              }}
            >
              {objects.length === 0 && <option value="">No catalog objects loaded</option>}
              {objects.map((obj) => (
                <option key={obj.name} value={obj.name}>
                  {obj.displayName !== obj.name ? `${obj.displayName} (${obj.name})` : obj.name}
                </option>
              ))}
            </select>
            <label className="d360-join-alias-wrap">
              <span>AS</span>
              <input
                type="text"
                className="d360-input d360-join-alias-input"
                aria-label="Base table alias"
                value={baseTable.alias}
                onChange={(e) => {
                  const nextAlias = e.target.value.replace(/[^A-Za-z0-9_]/g, '');
                  if (!nextAlias) return;
                  const oldAlias = baseTable.alias;
                  setBaseTable((prev) => ({ ...prev, alias: nextAlias }));
                  setSteps((prev) =>
                    prev.map((s) => (s.leftAlias === oldAlias ? { ...s, leftAlias: nextAlias } : s))
                  );
                }}
              />
            </label>
          </div>
        </section>

        {/* Active Join Chain */}
        {steps.length > 0 && (
          <section className="d360-join-section">
            <div className="d360-join-section-title">
              <span>Joined Tables ({steps.length})</span>
              <button
                type="button"
                className="d360-btn d360-btn-sm"
                onClick={() => setSteps([])}
                title="Remove all joined tables"
              >
                Reset
              </button>
            </div>
            <div className="d360-join-cards">
              {steps.map((step, idx) => {
                const availableLeftTables: JoinTableNode[] = [
                  baseTable,
                  ...steps.slice(0, idx).map((s) => ({ objectName: s.rightObjectName, alias: s.rightAlias }))
                ];
                return (
                  <JoinStepCard
                    key={step.id}
                    step={step}
                    index={idx}
                    availableLeftTables={availableLeftTables}
                    leftObj={objByLower.get(step.leftObjectName.toLowerCase())}
                    rightObj={objByLower.get(step.rightObjectName.toLowerCase())}
                    onUpdateStep={handleUpdateStep}
                    onRemoveStep={handleRemoveStep}
                  />
                );
              })}
            </div>
          </section>
        )}

        {/* Suggested Related Objects */}
        <section className="d360-join-section">
          <div className="d360-join-section-title">
            <span>Suggested Related Tables</span>
            {suggestions.length > 0 && <span>{suggestions.length}</span>}
          </div>
          {suggestions.length > 0 ? (
            <div className="d360-join-suggestions" data-testid="d360-join-suggestions">
              {suggestions.map((s) => (
                <button
                  key={`${s.targetObjectName}-${s.hops}`}
                  type="button"
                  className="d360-join-suggestion-btn"
                  onClick={() =>
                    addObjectToChain(s.targetObjectName, {
                      anchorAlias: s.anchorAlias,
                      edges: s.edges
                    })
                  }
                  title={
                    s.bridgeObjectName
                      ? `2-hop join via ${s.bridgeObjectName}`
                      : `Join ${s.targetObjectName} to ${s.anchorAlias} on ${s.edges[0]?.fromField} = ${s.edges[0]?.toField}`
                  }
                >
                  <div className="d360-join-suggestion-main">
                    <span className="d360-join-suggestion-name">+ {s.displayName}</span>
                    <code className="d360-join-suggestion-api">{s.targetObjectName}</code>
                    {s.bridgeObjectName ? (
                      <span className="d360-join-suggestion-meta">via {s.bridgeObjectName}</span>
                    ) : s.edges[0] ? (
                      <span className="d360-join-suggestion-meta">
                        {s.anchorAlias}.{s.edges[0].fromField} = {s.edges[0].toField}
                      </span>
                    ) : null}
                  </div>
                  <span
                    className={`d360-badge ${
                      s.hops === 2 ? 'd360-badge-prod' : s.source === 'relationship' ? 'd360-badge-rt' : 'd360-badge-muted'
                    }`}
                  >
                    {s.hops === 2 ? '2-hop' : s.source === 'relationship' ? '1-hop' : 'PK/FK'}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <div className="d360-join-empty-hint">
              {baseTable.objectName
                ? 'No direct relationships detected yet. Search below to join any object.'
                : 'Select a base table above to discover related objects.'}
            </div>
          )}
        </section>

        {/* Add Any Catalog Object */}
        <section className="d360-join-section">
          <div className="d360-join-section-title">
            <span>Add Any Table</span>
          </div>
          <SearchInput
            value={addSearch}
            onChange={setAddSearch}
            placeholder="Search DMO, DLO, or CI to join..."
            ariaLabel="Search table to join"
            clearAriaLabel="Clear join table search"
          />
          {filteredCatalogObjects.length > 0 && (
            <div className="d360-join-picker-list" data-testid="d360-join-picker-list">
              {filteredCatalogObjects.map((obj) => (
                <button
                  key={obj.name}
                  type="button"
                  className="d360-join-picker-item"
                  onClick={() => addObjectToChain(obj.name)}
                >
                  <span className="d360-join-picker-name">{obj.displayName}</span>
                  <code className="d360-join-picker-api">{obj.name}</code>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Live Data 360 SQL Preview */}
        {previewSql && (
          <section className="d360-join-section">
            <div className="d360-join-section-title">
              <span>SQL Preview</span>
            </div>
            <pre className="d360-join-preview" data-testid="d360-join-sql-preview">
              <code>{previewSql}</code>
            </pre>
          </section>
        )}
      </div>

      <div className="d360-join-footer">
        <button
          type="button"
          className="d360-btn d360-btn-primary"
          disabled={!baseTable.objectName || steps.length === 0}
          onClick={handleInsertClick}
        >
          Insert JOIN into Query
        </button>
        <button
          type="button"
          className="d360-btn"
          disabled={!baseTable.objectName}
          onClick={handleReplaceClick}
        >
          Replace Query
        </button>
      </div>
    </aside>
  );
}
