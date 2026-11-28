import { definePluginApp } from '@zana-ai/zcc-plugin-sdk/app';
import { PROJECT_TAB_ID } from './src/shared/types.ts';
import { D360DetachedPlaceholder, D360ProjectTab } from './src/app/D360ProjectTab.tsx';
import { ensureStylesInjected } from './src/app/injectStyles.ts';

interface CommandPaletteContextLike {
  projectId?: string | null;
  toProject?: (projectId: string, options?: { tabId?: string }) => boolean;
}

/**
 * D360 Toolkit frontend registration — strictly project-level only (no global navPanel).
 */
export default definePluginApp((app) => {
  ensureStylesInjected();

  app.slots.projectTab({
    id: PROJECT_TAB_ID,
    label: 'D360 Toolkit',
    icon: 'Database',
    order: 45,
    global: false,
    header: 'custom',
    detachable: true,
    component: D360ProjectTab,
    detachedPlaceholder: D360DetachedPlaceholder
  });

  app.slots.commandPaletteAction({
    id: 'open-d360-toolkit',
    title: 'D360 Toolkit: Open Project Workbench',
    isAvailable: (ctx: CommandPaletteContextLike) => Boolean(ctx.projectId),
    run: (ctx: CommandPaletteContextLike) => {
      if (ctx.projectId && typeof ctx.toProject === 'function') {
        ctx.toProject(ctx.projectId, { tabId: PROJECT_TAB_ID });
      }
    }
  });
});
