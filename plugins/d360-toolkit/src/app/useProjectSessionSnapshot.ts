import { useCallback, useEffect, useRef, useState } from 'react';
import {
  createDefaultProjectSessionState,
  loadProjectSession,
  patchProjectSession,
  type ProjectSessionState
} from './projectSessionStore.ts';

export type ProjectDataSnapshot = Omit<ProjectSessionState, 'activeView'>;

interface CommittedProjectSnapshot {
  ownerProjectId: string;
  data: ProjectDataSnapshot;
}

function toDataSnapshot(session: ProjectSessionState): ProjectDataSnapshot {
  const { activeView: _ignored, ...data } = session;
  return data;
}

function loadInitialCommittedSnapshot(projectId: string): CommittedProjectSnapshot {
  const session = loadProjectSession(projectId) ?? createDefaultProjectSessionState();
  return {
    ownerProjectId: projectId,
    data: toDataSnapshot(session)
  };
}

/**
 * Owns project-scoped bootstrap snapshot restoration and persistence with an explicit
 * committed `ownerProjectId`, preventing stale project data from being written under
 * a newly selected project ID during project switches.
 */
export function useProjectSessionSnapshot(projectId: string) {
  const [committed, setCommitted] = useState<CommittedProjectSnapshot>(() =>
    loadInitialCommittedSnapshot(projectId)
  );
  const committedRef = useRef(committed);
  committedRef.current = committed;

  const isSynced = committed.ownerProjectId === projectId;

  useEffect(() => {
    if (committedRef.current.ownerProjectId === projectId) return;
    setCommitted(loadInitialCommittedSnapshot(projectId));
  }, [projectId]);

  useEffect(() => {
    if (!projectId || committed.ownerProjectId !== projectId) return;
    patchProjectSession(committed.ownerProjectId, committed.data);
  }, [projectId, committed]);

  const updateDataForProject = useCallback(
    (
      expectedProjectId: string,
      updater: Partial<ProjectDataSnapshot> | ((prev: ProjectDataSnapshot) => ProjectDataSnapshot)
    ) => {
      setCommitted((prev) => {
        if (prev.ownerProjectId !== expectedProjectId) return prev;
        const nextData = typeof updater === 'function' ? updater(prev.data) : { ...prev.data, ...updater };
        if (nextData === prev.data) return prev;
        return { ...prev, data: nextData };
      });
    },
    []
  );

  const updateData = useCallback(
    (updater: Partial<ProjectDataSnapshot> | ((prev: ProjectDataSnapshot) => ProjectDataSnapshot)) => {
      updateDataForProject(projectId, updater);
    },
    [projectId, updateDataForProject]
  );

  return {
    ownerProjectId: committed.ownerProjectId,
    isSynced,
    data: committed.data,
    dataRef: committedRef,
    updateData,
    updateDataForProject
  };
}
