import { useEffect, useState } from 'react';
import { useRpc, useZccContext } from '@zana-ai/zcc-plugin-sdk/app';

export interface ProjectOption {
  id: string;
  name: string;
}

function useContextProjectId(): string | null {
  try {
    return useZccContext().projectId;
  } catch {
    return null; // Rendered outside a project, for example in a detached window.
  }
}

/** Follows the project the tab was opened in, or offers a choice when there is none. */
export function useProjectSelection(propProjectId: string | undefined) {
  const rpc = useRpc();
  const contextProjectId = useContextProjectId();
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [selected, setSelected] = useState(propProjectId || contextProjectId || '');

  useEffect(() => {
    if (propProjectId || selected) return;
    void rpc
      .call('listProjects')
      .then((raw) => {
        const list = Array.isArray(raw) ? (raw as ProjectOption[]) : [];
        setProjects(list);
        if (list.length > 0) setSelected(list[0].id);
      })
      .catch(() => {
        // With no project to show, the tab stays in its empty state.
      });
  }, [propProjectId, selected, rpc]);

  return {
    projects,
    projectId: propProjectId || selected || contextProjectId || '',
    selectProject: setSelected
  };
}
