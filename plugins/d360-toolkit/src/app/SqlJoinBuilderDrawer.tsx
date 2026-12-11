import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { D360ObjectSummary, D360RelationshipInfo, SchemaCatalog, SchemaMapSqlHandoffEdge } from '../shared/types.ts';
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
  resolveIncludeKeyQualifier,
  resolveKeyQualifierPair,
  reverseGraphEdge,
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
  pendingTarget?: { seq: number; baseObjectName?: string; objectName?: string; edge?: SchemaMapSqlHandoffEdge } | null;
  onConsumePendingTarget?: () => void;
  rpcCall: <T = unknown>(method: string, args?: Record<string, unknown>) => Promise<T>;
  onDescribeObject?: (objectName: string) => Promise<D360ObjectSummary | null | void>;
  onInsertJoins: (nextSql: string) => void;
  onReplaceQuery: (nextSql: string) => void;
  onClose: () => void;
}

type DetectedSqlBase = { objectName: string; alias?: string } | null;

function createEmptyBaseTable(): JoinTableNode {
  return { objectName: '', alias: '' };
}

function buildBaseNode(detected: DetectedSqlBase): JoinTableNode {
  if (!detected) return createEmptyBaseTable();
  return {
    objectName: detected.objectName,
    alias: detected.alias || generateTableAlias(detected.objectName, new Set())
  };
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

function reconcileHydratedSteps(
  prev: JoinStep[],
  objByLower: ReadonlyMap<string, D360ObjectSummary>,
  graph: Map<string, JoinGraphEdge[]>
): JoinStep[] {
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
        includeKeyQualifier: resolveIncludeKeyQualifier(step, kq)
      };
    }
    return step;
  });
  return changed ? next : prev;
}

function removeStepWithDependents(prev: JoinStep[], stepId: string): JoinStep[] {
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
}

function buildStepsForAddedObject(params: {
  baseTable: JoinTableNode;
  steps: readonly JoinStep[];
  targetObjectName: string;
  precomputed?: { anchorAlias?: string; edges?: JoinGraphEdge[] };
  objects: readonly D360ObjectSummary[];
  graph: Map<string, JoinGraphEdge[]>;
  objByLower: ReadonlyMap<string, D360ObjectSummary>;
  nextStepId: () => string;
}): JoinStep[] {
  const { baseTable, steps, targetObjectName, precomputed, objects, graph, objByLower, nextStepId } = params;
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

  if (edges && edges.length > 0) {
    const newSteps: JoinStep[] = [];
    let leftNode = anchorNode;
    for (const edge of edges) {
      const rightName = objByLower.get(edge.toObject.toLowerCase())?.name ?? edge.toObject;
      const rightAlias = generateTableAlias(rightName, usedAliases);
      usedAliases.add(rightAlias);
      newSteps.push(
        buildStepFromEdge({
          id: nextStepId(),
          leftNode,
          rightObjectName: rightName,
          rightAlias,
          edge,
          objByLower
        })
      );
      leftNode = { objectName: rightName, alias: rightAlias };
    }
    return newSteps;
  }

  const resolvedName = objByLower.get(targetObjectName.toLowerCase())?.name ?? targetObjectName;
  const rightAlias = generateTableAlias(resolvedName, usedAliases);
  return [
    buildStepFromEdge({
      id: nextStepId(),
      leftNode: anchorNode,
      rightObjectName: resolvedName,
      rightAlias,
      edge: null,
      objByLower
    })
  ];
}

/**
 * Lazily hydrates object fields (`onDescribeObject`) and DMO relationships (`catalog.relationships`)
 * for active tables in the join chain without cancelling in-flight requests on step edits.
 */
function useJoinRelationshipHydration(params: {
  orgKey: string | null;
  dataspace: string;
  activeTables: readonly JoinTableNode[];
  objByLower: ReadonlyMap<string, D360ObjectSummary>;
  rpcCall: SqlJoinBuilderDrawerProps['rpcCall'];
  onDescribeObject?: SqlJoinBuilderDrawerProps['onDescribeObject'];
}) {
  const { orgKey, dataspace, activeTables, objByLower, rpcCall, onDescribeObject } = params;
  const scopeKey = `${orgKey ?? ''}::${dataspace}`;
  const [fetchedRels, setFetchedRels] = useState<D360RelationshipInfo[]>([]);
  const [loadingRels, setLoadingRels] = useState(false);

  const mountedRef = useRef(true);
  const scopeKeyRef = useRef(scopeKey);
  const fetchedRelObjectsRef = useRef(new Set<string>());
  const inFlightRelObjectsRef = useRef(new Set<string>());
  const describedObjectsRef = useRef(new Set<string>());
  const inFlightCountRef = useRef(0);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (scopeKeyRef.current !== scopeKey) {
      scopeKeyRef.current = scopeKey;
      fetchedRelObjectsRef.current.clear();
      inFlightRelObjectsRef.current.clear();
      describedObjectsRef.current.clear();
      inFlightCountRef.current = 0;
      setFetchedRels([]);
      setLoadingRels(false);
    }
  }, [scopeKey]);

  useEffect(() => {
    if (!orgKey || activeTables.length === 0) return;
    const reqScopeKey = scopeKey;

    for (const node of activeTables) {
      const lower = node.objectName.toLowerCase();
      const obj = objByLower.get(lower);

      if (obj && obj.fields.length === 0 && onDescribeObject && !describedObjectsRef.current.has(lower)) {
        describedObjectsRef.current.add(lower);
        void Promise.resolve(onDescribeObject(node.objectName)).catch(() => {
          if (scopeKeyRef.current === reqScopeKey) {
            describedObjectsRef.current.delete(lower);
          }
        });
      }

      if (
        (!obj || obj.kind === 'dmo') &&
        !fetchedRelObjectsRef.current.has(lower) &&
        !inFlightRelObjectsRef.current.has(lower)
      ) {
        inFlightRelObjectsRef.current.add(lower);
        inFlightCountRef.current += 1;
        setLoadingRels(true);

        void rpcCall<D360RelationshipInfo[]>('catalog.relationships', {
          orgKey,
          dataspace,
          objectName: node.objectName
        })
          .then((result) => {
            if (!mountedRef.current || scopeKeyRef.current !== reqScopeKey) return;
            fetchedRelObjectsRef.current.add(lower);
            if (Array.isArray(result) && result.length > 0) {
              setFetchedRels((prev) => [...prev, ...result]);
            }
          })
          .catch(() => {
            // Allow retrying on a future pass if the relationship RPC failed transiently.
          })
          .finally(() => {
            if (scopeKeyRef.current === reqScopeKey) {
              inFlightRelObjectsRef.current.delete(lower);
              inFlightCountRef.current = Math.max(0, inFlightCountRef.current - 1);
              if (mountedRef.current && inFlightCountRef.current === 0) {
                setLoadingRels(false);
              }
            }
          });
      }
    }
  }, [orgKey, dataspace, scopeKey, activeTables, objByLower, rpcCall, onDescribeObject]);

  return { fetchedRels, loadingRels };
}

/**
 * Tracks the Join Builder's base table and keeps it auto-synced to the SQL editor's FROM table
 * until the user customizes or resets the builder.
 */
function useBaseTableSync(detectedSqlBase: DetectedSqlBase) {
  const [baseTable, setBaseTable] = useState<JoinTableNode>(() => buildBaseNode(detectedSqlBase));
  const [detachedFromSql, setDetachedFromSql] = useState(false);

  useEffect(() => {
    if (detachedFromSql) return;
    const nextBase = buildBaseNode(detectedSqlBase);
    setBaseTable((prev) =>
      prev.objectName === nextBase.objectName && prev.alias === nextBase.alias ? prev : nextBase
    );
  }, [detachedFromSql, detectedSqlBase]);

  const setManualBase = useCallback((nextBase: JoinTableNode) => {
    setDetachedFromSql(true);
    setBaseTable(nextBase);
  }, []);

  const updateBaseAlias = useCallback((nextAlias: string) => {
    setDetachedFromSql(true);
    setBaseTable((prev) => ({ ...prev, alias: nextAlias }));
  }, []);

  const markDetached = useCallback(() => {
    setDetachedFromSql(true);
  }, []);

  const syncBaseFromSql = useCallback(() => {
    setBaseTable(buildBaseNode(detectedSqlBase));
    setDetachedFromSql(false);
  }, [detectedSqlBase]);

  return { baseTable, setManualBase, updateBaseAlias, markDetached, syncBaseFromSql };
}

export function buildPrecomputedHandoffEdge(
  edge: SchemaMapSqlHandoffEdge,
  resolvedBase: string,
  resolvedTarget: string
): JoinGraphEdge | null {
  const edgeFromLower = edge.fromObject.toLowerCase();
  const edgeToLower = edge.toObject.toLowerCase();
  const baseLower = resolvedBase.toLowerCase();
  const targetLower = resolvedTarget.toLowerCase();

  if (edgeFromLower === baseLower && edgeToLower === targetLower) {
    return {
      fromObject: resolvedBase,
      fromField: edge.fromField,
      toObject: resolvedTarget,
      toField: edge.toField,
      cardinality: edge.cardinality,
      relationshipName: edge.relationshipName,
      source: 'relationship'
    };
  }
  if (edgeToLower === baseLower && edgeFromLower === targetLower) {
    return reverseGraphEdge({
      fromObject: resolvedTarget,
      fromField: edge.fromField,
      toObject: resolvedBase,
      toField: edge.toField,
      cardinality: edge.cardinality,
      relationshipName: edge.relationshipName,
      source: 'relationship'
    });
  }
  return null;
}

function useJoinChain(params: {
  objects: readonly D360ObjectSummary[];
  objByLower: ReadonlyMap<string, D360ObjectSummary>;
  detectedSqlBase: DetectedSqlBase;
  graph: Map<string, JoinGraphEdge[]>;
}) {
  const { objects, objByLower, detectedSqlBase, graph } = params;
  const { baseTable, setManualBase, updateBaseAlias, markDetached, syncBaseFromSql } =
    useBaseTableSync(detectedSqlBase);
  const [steps, setSteps] = useState<JoinStep[]>([]);
  const stepSeqRef = useRef(0);

  const activeTables = useMemo<JoinTableNode[]>(() => {
    const list: JoinTableNode[] = [];
    if (baseTable.objectName) list.push(baseTable);
    for (const s of steps) {
      list.push({ objectName: s.rightObjectName, alias: s.rightAlias });
    }
    return list;
  }, [baseTable, steps]);

  useEffect(() => {
    setSteps((prev) => reconcileHydratedSteps(prev, objByLower, graph));
  }, [objByLower, graph]);

  const selectBaseObject = (nextObj: string) => {
    setManualBase(
      nextObj
        ? { objectName: nextObj, alias: generateTableAlias(nextObj, new Set()) }
        : createEmptyBaseTable()
    );
    setSteps([]);
  };

  const renameBaseAlias = (rawAlias: string) => {
    if (!baseTable.objectName) return;
    const nextAlias = rawAlias.replace(/[^A-Za-z0-9_]/g, '');
    if (!nextAlias || steps.some((s) => s.rightAlias.toLowerCase() === nextAlias.toLowerCase())) return;
    const oldAlias = baseTable.alias;
    updateBaseAlias(nextAlias);
    setSteps((prev) => prev.map((s) => (s.leftAlias === oldAlias ? { ...s, leftAlias: nextAlias } : s)));
  };

  const renameStepAlias = (stepId: string, rawAlias: string) => {
    const nextAlias = rawAlias.replace(/[^A-Za-z0-9_]/g, '');
    if (!nextAlias) return;
    setSteps((prev) => {
      const target = prev.find((s) => s.id === stepId);
      if (!target || target.rightAlias === nextAlias) return prev;
      const collision =
        baseTable.alias.toLowerCase() === nextAlias.toLowerCase() ||
        prev.some((s) => s.id !== stepId && s.rightAlias.toLowerCase() === nextAlias.toLowerCase());
      if (collision) return prev;
      const oldAlias = target.rightAlias;
      return prev.map((s) => {
        if (s.id === stepId) return { ...s, rightAlias: nextAlias };
        if (s.leftAlias === oldAlias) return { ...s, leftAlias: nextAlias };
        return s;
      });
    });
  };

  const changeStepLeftTable = (stepId: string, chosen: JoinTableNode) => {
    setSteps((prev) =>
      prev.map((step) => {
        if (step.id !== stepId) return step;
        const newLeftObj = objByLower.get(chosen.objectName.toLowerCase());
        const rightObj = objByLower.get(step.rightObjectName.toLowerCase());
        const edge = newLeftObj && rightObj ? findBestJoinEdge(newLeftObj, rightObj, graph) : null;
        const nextLeftField = edge?.fromField ?? pickDefaultField(newLeftObj);
        const nextRightField = edge?.toField ?? (step.rightField || pickDefaultField(rightObj));
        const kq = resolveKeyQualifierPair(newLeftObj, nextLeftField, rightObj, nextRightField);
        return {
          ...step,
          leftAlias: chosen.alias,
          leftObjectName: chosen.objectName,
          leftField: nextLeftField,
          rightField: nextRightField,
          source: edge ? edge.source : 'manual',
          cardinality: edge?.cardinality,
          relationshipName: edge?.relationshipName,
          leftKeyQualifier: kq.leftKeyQualifier,
          rightKeyQualifier: kq.rightKeyQualifier,
          includeKeyQualifier: resolveIncludeKeyQualifier(step, kq)
        };
      })
    );
  };

  const updateStep = (stepId: string, updater: (prev: JoinStep) => JoinStep) => {
    setSteps((prev) => prev.map((s) => (s.id === stepId ? updater(s) : s)));
  };

  const removeStep = (stepId: string) => {
    setSteps((prev) => removeStepWithDependents(prev, stepId));
  };

  const addObjectToChain = useCallback(
    (targetObjectName: string, precomputed?: { anchorAlias?: string; edges?: JoinGraphEdge[] }) => {
      if (!targetObjectName) return;
      if (!baseTable.objectName) {
        const resolvedName = objByLower.get(targetObjectName.toLowerCase())?.name ?? targetObjectName;
        setManualBase({
          objectName: resolvedName,
          alias: generateTableAlias(resolvedName, new Set())
        });
        return;
      }

      markDetached();
      const newSteps = buildStepsForAddedObject({
        baseTable,
        steps,
        targetObjectName,
        precomputed,
        objects,
        graph,
        objByLower,
        nextStepId: () => {
          stepSeqRef.current += 1;
          return `join-${stepSeqRef.current}`;
        }
      });
      setSteps((prev) => [...prev, ...newSteps]);
    },
    [baseTable, steps, objects, graph, objByLower, setManualBase, markDetached]
  );

  const applyJoinHandoff = useCallback(
    (handoff: { baseObjectName?: string; objectName?: string; edge?: SchemaMapSqlHandoffEdge }) => {
      const baseLower = handoff.baseObjectName?.toLowerCase();
      const resolvedBase = handoff.baseObjectName
        ? (objByLower.get(baseLower!)?.name ?? handoff.baseObjectName)
        : baseTable.objectName;
      if (!resolvedBase) {
        if (handoff.objectName) addObjectToChain(handoff.objectName);
        return;
      }

      const baseChanged = baseTable.objectName.toLowerCase() !== resolvedBase.toLowerCase();
      const effectiveBase: JoinTableNode = baseChanged
        ? { objectName: resolvedBase, alias: generateTableAlias(resolvedBase, new Set()) }
        : baseTable;
      if (baseChanged) setManualBase(effectiveBase);

      const targetName = handoff.objectName;
      const existingSteps = baseChanged ? [] : steps;
      const skipTarget =
        !targetName ||
        targetName.toLowerCase() === resolvedBase.toLowerCase() ||
        existingSteps.some((s) => s.rightObjectName.toLowerCase() === targetName.toLowerCase());
      if (skipTarget) {
        if (baseChanged) setSteps([]);
        return;
      }

      const resolvedTarget = objByLower.get(targetName.toLowerCase())?.name ?? targetName;
      const precomputedEdge = handoff.edge
        ? buildPrecomputedHandoffEdge(handoff.edge, resolvedBase, resolvedTarget)
        : null;
      const precomputed = precomputedEdge
        ? { anchorAlias: effectiveBase.alias, edges: [precomputedEdge] }
        : undefined;

      markDetached();
      const newSteps = buildStepsForAddedObject({
        baseTable: effectiveBase,
        steps: existingSteps,
        targetObjectName: resolvedTarget,
        precomputed,
        objects,
        graph,
        objByLower,
        nextStepId: () => {
          stepSeqRef.current += 1;
          return `join-${stepSeqRef.current}`;
        }
      });
      setSteps(baseChanged ? newSteps : (prev) => [...prev, ...newSteps]);
    },
    [addObjectToChain, baseTable, graph, markDetached, objByLower, objects, setManualBase, steps]
  );

  const clearSteps = () => setSteps([]);

  const resetAll = () => {
    setManualBase(createEmptyBaseTable());
    setSteps([]);
  };

  const syncFromSql = () => {
    syncBaseFromSql();
    setSteps([]);
  };

  return {
    baseTable,
    steps,
    activeTables,
    selectBaseObject,
    renameBaseAlias,
    renameStepAlias,
    changeStepLeftTable,
    updateStep,
    removeStep,
    clearSteps,
    resetAll,
    syncFromSql,
    addObjectToChain,
    applyJoinHandoff
  };
}

function JoinBaseTableSection({
  baseTable,
  objects,
  loadingRels,
  syncTargetName,
  onSyncFromSql,
  onSelectBaseObject,
  onRenameBaseAlias
}: {
  baseTable: JoinTableNode;
  objects: readonly D360ObjectSummary[];
  loadingRels: boolean;
  syncTargetName: string | null;
  onSyncFromSql: () => void;
  onSelectBaseObject: (name: string) => void;
  onRenameBaseAlias: (alias: string) => void;
}) {
  const hasBaseInList = Boolean(baseTable.objectName && objects.some((obj) => obj.name === baseTable.objectName));

  return (
    <section className="d360-join-section">
      <div className="d360-join-section-title">
        <span>Base Table (FROM)</span>
        <div className="d360-join-section-actions">
          {loadingRels && <span className="d360-join-loading-hint">Loading relationships…</span>}
          {syncTargetName && (
            <button
              type="button"
              className="d360-btn d360-btn-sm"
              onClick={onSyncFromSql}
              title={`Use ${syncTargetName} from editor SQL`}
            >
              Sync from SQL
            </button>
          )}
        </div>
      </div>
      <div className="d360-join-base-row">
        <select
          className="d360-select d360-join-base-select"
          aria-label="Base FROM table"
          value={baseTable.objectName}
          onChange={(e) => onSelectBaseObject(e.target.value)}
        >
          <option value="">{objects.length === 0 ? 'No catalog objects loaded' : '-- Select base table --'}</option>
          {baseTable.objectName && !hasBaseInList && (
            <option value={baseTable.objectName}>{baseTable.objectName}</option>
          )}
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
            disabled={!baseTable.objectName}
            placeholder={baseTable.objectName ? undefined : 'alias'}
            onChange={(e) => onRenameBaseAlias(e.target.value)}
          />
        </label>
      </div>
    </section>
  );
}

function JoinStepCard({
  step,
  index,
  availableLeftTables,
  leftObj,
  rightObj,
  onUpdateStep,
  onRenameAlias,
  onChangeLeftTable,
  onRemoveStep
}: {
  step: JoinStep;
  index: number;
  availableLeftTables: readonly JoinTableNode[];
  leftObj: D360ObjectSummary | undefined;
  rightObj: D360ObjectSummary | undefined;
  onUpdateStep: (stepId: string, updater: (prev: JoinStep) => JoinStep) => void;
  onRenameAlias: (stepId: string, rawAlias: string) => void;
  onChangeLeftTable: (stepId: string, chosen: JoinTableNode) => void;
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

  const applyFieldPair = (nextLeftField: string, nextRightField: string) => {
    const kq = resolveKeyQualifierPair(leftObj, nextLeftField, rightObj, nextRightField);
    onUpdateStep(step.id, (prev) => ({
      ...prev,
      leftField: nextLeftField,
      rightField: nextRightField,
      leftKeyQualifier: kq.leftKeyQualifier,
      rightKeyQualifier: kq.rightKeyQualifier,
      includeKeyQualifier: resolveIncludeKeyQualifier(prev, kq)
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
            onChange={(e) => onRenameAlias(step.id, e.target.value)}
          />
        </label>
      </div>

      {step.joinType !== 'CROSS JOIN' && (
        <div className="d360-join-on-grid">
          <div className="d360-join-on-side">
            <span className="d360-join-on-label">
              Left ({availableLeftTables.length > 1 ? 'Table' : step.leftAlias})
            </span>
            {availableLeftTables.length > 1 && (
              <select
                className="d360-select d360-join-field-select"
                aria-label={`Left table for join ${index + 1}`}
                value={step.leftAlias}
                onChange={(e) => {
                  const chosen = availableLeftTables.find((t) => t.alias === e.target.value);
                  if (chosen) onChangeLeftTable(step.id, chosen);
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
              {!hasLeftFieldInList && step.leftField && <option value={step.leftField}>{step.leftField}</option>}
              {leftFields.length === 0 && !step.leftField && <option value="">Loading fields…</option>}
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
              {!hasRightFieldInList && step.rightField && <option value={step.rightField}>{step.rightField}</option>}
              {rightFields.length === 0 && !step.rightField && <option value="">Loading fields…</option>}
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

function JoinSuggestionsSection({
  hasBaseTable,
  suggestions,
  onPickSuggestion
}: {
  hasBaseTable: boolean;
  suggestions: readonly SuggestedJoinTarget[];
  onPickSuggestion: (s: SuggestedJoinTarget) => void;
}) {
  return (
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
              onClick={() => onPickSuggestion(s)}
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
                  s.hops === 2
                    ? 'd360-badge-prod'
                    : s.source === 'relationship'
                      ? 'd360-badge-rt'
                      : 'd360-badge-muted'
                }`}
              >
                {s.hops === 2 ? '2-hop' : s.source === 'relationship' ? '1-hop' : 'PK/FK'}
              </span>
            </button>
          ))}
        </div>
      ) : (
        <div className="d360-join-empty-hint">
          {hasBaseTable
            ? 'No direct relationships detected yet. Search below to join any object.'
            : 'Select a base table above to discover related objects.'}
        </div>
      )}
    </section>
  );
}

function JoinAddTableSection({
  addSearch,
  onSearchChange,
  filteredObjects,
  onAddObject
}: {
  addSearch: string;
  onSearchChange: (next: string) => void;
  filteredObjects: readonly D360ObjectSummary[];
  onAddObject: (objectName: string) => void;
}) {
  return (
    <section className="d360-join-section">
      <div className="d360-join-section-title">
        <span>Add Any Table</span>
      </div>
      <SearchInput
        value={addSearch}
        onChange={onSearchChange}
        placeholder="Search DMO, DLO, or CI to join..."
        ariaLabel="Search table to join"
        clearAriaLabel="Clear join table search"
      />
      {filteredObjects.length > 0 && (
        <div className="d360-join-picker-list" data-testid="d360-join-picker-list">
          {filteredObjects.map((obj) => (
            <button
              key={obj.name}
              type="button"
              className="d360-join-picker-item"
              onClick={() => onAddObject(obj.name)}
            >
              <span className="d360-join-picker-name">{obj.displayName}</span>
              <code className="d360-join-picker-api">{obj.name}</code>
            </button>
          ))}
        </div>
      )}
    </section>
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
  onConsumePendingTarget,
  rpcCall,
  onDescribeObject,
  onInsertJoins,
  onReplaceQuery,
  onClose
}: SqlJoinBuilderDrawerProps) {
  const objects = catalog?.objects ?? [];
  const objByLower = useMemo(() => new Map(objects.map((o) => [o.name.toLowerCase(), o])), [objects]);
  const [addSearch, setAddSearch] = useState('');
  const [fetchedRelsState, setFetchedRelsState] = useState<D360RelationshipInfo[]>([]);
  const graph = useMemo(() => buildRelationshipGraph(objects, fetchedRelsState), [objects, fetchedRelsState]);
  const detectedSqlBase = useMemo(() => detectInitialBaseTable(currentSql, catalog), [currentSql, catalog]);

  const chain = useJoinChain({ objects, objByLower, detectedSqlBase, graph });
  const { fetchedRels, loadingRels } = useJoinRelationshipHydration({
    orgKey,
    dataspace,
    activeTables: chain.activeTables,
    objByLower,
    rpcCall,
    onDescribeObject
  });

  useEffect(() => {
    setFetchedRelsState(fetchedRels);
  }, [fetchedRels]);

  const handledTargetSeqRef = useRef<number>(0);
  useEffect(() => {
    if (!pendingTarget || pendingTarget.seq <= handledTargetSeqRef.current) return;
    handledTargetSeqRef.current = pendingTarget.seq;
    if (pendingTarget.baseObjectName || pendingTarget.objectName) {
      chain.applyJoinHandoff(pendingTarget);
    }
    onConsumePendingTarget?.();
  }, [pendingTarget, chain.applyJoinHandoff, onConsumePendingTarget]);

  const suggestions = useMemo(
    () => suggestRelatedObjects(chain.activeTables, objects, graph, 10),
    [chain.activeTables, objects, graph]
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

  const canSyncFromSql = Boolean(
    detectedSqlBase && detectedSqlBase.objectName.toLowerCase() !== chain.baseTable.objectName.toLowerCase()
  );
  const baseTableMismatch = Boolean(canSyncFromSql && chain.baseTable.objectName);
  const canReset = Boolean(
    chain.baseTable.objectName || chain.baseTable.alias || chain.steps.length > 0 || addSearch.trim()
  );

  const handleResetAll = () => {
    chain.resetAll();
    setAddSearch('');
  };

  const previewSql = useMemo(() => {
    if (!chain.baseTable.objectName) return '';
    if (chain.steps.length === 0) return `FROM ${chain.baseTable.objectName} ${chain.baseTable.alias}`;
    return chain.steps.map(formatJoinClause).join('\n');
  }, [chain.baseTable, chain.steps]);

  const canInsert = Boolean(chain.baseTable.objectName && chain.steps.length > 0 && !baseTableMismatch);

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
              title="Reset base table, joins, and search"
              disabled={!canReset}
              onClick={handleResetAll}
            >
              Reset
            </button>
            <button type="button" className="d360-btn d360-btn-sm" aria-label="Close Join Builder" onClick={onClose}>
              ✕
            </button>
          </div>
        </div>
      </div>

      <div className="d360-scroll d360-join-body">
        <JoinBaseTableSection
          baseTable={chain.baseTable}
          objects={objects}
          loadingRels={loadingRels}
          syncTargetName={canSyncFromSql && detectedSqlBase ? detectedSqlBase.objectName : null}
          onSyncFromSql={chain.syncFromSql}
          onSelectBaseObject={chain.selectBaseObject}
          onRenameBaseAlias={chain.renameBaseAlias}
        />

        {chain.steps.length > 0 && (
          <section className="d360-join-section">
            <div className="d360-join-section-title">
              <span>Joined Tables ({chain.steps.length})</span>
              <button
                type="button"
                className="d360-btn d360-btn-sm"
                onClick={chain.clearSteps}
                title="Remove all joined tables"
              >
                Clear joins
              </button>
            </div>
            <div className="d360-join-cards">
              {chain.steps.map((step, idx) => {
                const availableLeftTables: JoinTableNode[] = [
                  chain.baseTable,
                  ...chain.steps.slice(0, idx).map((s) => ({ objectName: s.rightObjectName, alias: s.rightAlias }))
                ];
                return (
                  <JoinStepCard
                    key={step.id}
                    step={step}
                    index={idx}
                    availableLeftTables={availableLeftTables}
                    leftObj={objByLower.get(step.leftObjectName.toLowerCase())}
                    rightObj={objByLower.get(step.rightObjectName.toLowerCase())}
                    onUpdateStep={chain.updateStep}
                    onRenameAlias={chain.renameStepAlias}
                    onChangeLeftTable={chain.changeStepLeftTable}
                    onRemoveStep={chain.removeStep}
                  />
                );
              })}
            </div>
          </section>
        )}

        <JoinSuggestionsSection
          hasBaseTable={Boolean(chain.baseTable.objectName)}
          suggestions={suggestions}
          onPickSuggestion={(s) =>
            chain.addObjectToChain(s.targetObjectName, { anchorAlias: s.anchorAlias, edges: s.edges })
          }
        />

        <JoinAddTableSection
          addSearch={addSearch}
          onSearchChange={setAddSearch}
          filteredObjects={filteredCatalogObjects}
          onAddObject={(name) => {
            chain.addObjectToChain(name);
            setAddSearch('');
          }}
        />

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

        {baseTableMismatch && detectedSqlBase && (
          <div className="d360-join-empty-hint d360-join-mismatch-notice" data-testid="d360-join-base-mismatch">
            <span>
              Editor query starts with <code>{detectedSqlBase.objectName}</code>. Use Replace Query or switch base table
              to insert into the current SQL.
            </span>
            <button type="button" className="d360-btn d360-btn-sm" onClick={chain.syncFromSql}>
              Use {detectedSqlBase.objectName}
            </button>
          </div>
        )}
      </div>

      <div className="d360-join-footer">
        <button
          type="button"
          className="d360-btn d360-btn-primary"
          disabled={!canInsert}
          onClick={() => {
            if (canInsert) onInsertJoins(injectJoinsIntoSql(currentSql, chain.baseTable, chain.steps));
          }}
        >
          Insert JOIN into Query
        </button>
        <button
          type="button"
          className="d360-btn"
          disabled={!chain.baseTable.objectName}
          onClick={() => {
            if (chain.baseTable.objectName) onReplaceQuery(buildJoinedSelectSql(chain.baseTable, chain.steps));
          }}
        >
          Replace Query
        </button>
      </div>
    </aside>
  );
}
