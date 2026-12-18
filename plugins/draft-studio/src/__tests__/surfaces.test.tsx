// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import appDefinition, { DRAFT_STUDIO_PANEL_PATH, DRAFT_STUDIO_PROJECT_TAB_ID } from '../../app.tsx';
import { VisibilitySettingsSection } from '../app/VisibilitySettingsSection.tsx';
import { consumePendingStudioTab } from '../app/historyNavigation.ts';
import { resetSoundCueContext } from '../app/soundCues.ts';
import { DRAFT_STUDIO_HISTORY_SUBPATH } from '../shared/protocol.ts';

const fakes = vi.hoisted(() => ({
  settingsValues: { showInProjects: true, composerMicEnabled: true } as Record<string, string | number | boolean> | undefined,
  setPluginSettings: vi.fn(async () => undefined),
  rpcCall: vi.fn(),
  callPluginRpc: vi.fn(),
  toPluginPanel: vi.fn(),
  toProject: vi.fn(),
  toCompose: vi.fn()
}));

vi.mock('@zana-ai/zcc-plugin-sdk/app', () => ({
  definePluginApp: (setup: unknown) => ({ __zccPluginApp: true, setup }),
  useSettings: () => ({ values: fakes.settingsValues, isLoading: false }),
  setPluginSettings: fakes.setPluginSettings,
  useRpc: () => ({ call: fakes.rpcCall }),
  callPluginRpc: fakes.callPluginRpc,
  useZccNavigate: () => ({
    toThread: vi.fn(),
    toPluginPanel: fakes.toPluginPanel,
    toProject: fakes.toProject,
    toCompose: fakes.toCompose,
    openPanelAgent: vi.fn(() => false)
  }),
  useRealtime: vi.fn()
}));

beforeEach(() => {
  fakes.settingsValues = { showInProjects: true, composerMicEnabled: true };
  fakes.setPluginSettings.mockResolvedValue(undefined);
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  resetSoundCueContext();
});

describe('VisibilitySettingsSection', () => {
  it('toggles project tab visibility and composer mic button enabled state', async () => {
    render(<VisibilitySettingsSection pluginId="draft-studio" />);

    const projectsSwitch = screen.getByRole('switch', { name: /draft studio tab in projects/i });
    const micSwitch = screen.getByRole('switch', { name: /composer mic button/i });
    expect(projectsSwitch.getAttribute('aria-checked')).toBe('true');
    expect(micSwitch.getAttribute('aria-checked')).toBe('true');

    fireEvent.click(projectsSwitch);
    await waitFor(() =>
      expect(fakes.setPluginSettings).toHaveBeenCalledWith('draft-studio', { showInProjects: false })
    );
    expect(screen.getByText('Saved')).toBeTruthy();

    fireEvent.click(micSwitch);
    await waitFor(() =>
      expect(fakes.setPluginSettings).toHaveBeenCalledWith('draft-studio', { composerMicEnabled: false })
    );
  });

  it('normalizes slot-supplied pluginId to "draft-studio" when writing settings', async () => {
    render(<VisibilitySettingsSection pluginId="draft-studio-home" />);

    fireEvent.click(screen.getByRole('switch', { name: /composer mic button/i }));
    await waitFor(() =>
      expect(fakes.setPluginSettings).toHaveBeenCalledWith('draft-studio', { composerMicEnabled: false })
    );
  });

  it('shows an error alert if saving visibility settings fails', async () => {
    fakes.setPluginSettings.mockRejectedValueOnce(new Error('Permission denied'));
    render(<VisibilitySettingsSection pluginId="draft-studio" />);

    fireEvent.click(screen.getByRole('switch', { name: /composer mic button/i }));
    expect((await screen.findByRole('alert')).textContent).toContain('Permission denied');
  });
});

describe('app.tsx slot registrations', () => {
  it('registers composer action, navPanel, projectTab, settingsSection, and command palette shortcuts without homepageSection', () => {
    const composerCustomizations: Array<Record<string, unknown>> = [];
    const navPanels: Array<Record<string, unknown>> = [];
    const projectTabs: Array<Record<string, unknown>> = [];
    const homepageSections: Array<Record<string, unknown>> = [];
    const settingsSections: Array<Record<string, unknown>> = [];
    const commandPaletteActions: Array<{
      id: string;
      title: string;
      isAvailable?: (ctx: Record<string, unknown>) => boolean;
      run: (ctx: Record<string, unknown>) => void;
    }> = [];

    const app = {
      composer: {
        customize: (reg: Record<string, unknown>) => composerCustomizations.push(reg)
      },
      slots: {
        navPanel: (reg: Record<string, unknown>) => navPanels.push(reg),
        projectTab: (reg: Record<string, unknown>) => projectTabs.push(reg),
        homepageSection: (reg: Record<string, unknown>) => homepageSections.push(reg),
        settingsSection: (reg: Record<string, unknown>) => settingsSections.push(reg),
        commandPaletteAction: (reg: (typeof commandPaletteActions)[number]) => commandPaletteActions.push(reg)
      }
    };

    const def = appDefinition as { setup: (appApi: typeof app) => void };
    def.setup(app);

    expect(composerCustomizations).toHaveLength(1);
    expect(navPanels).toEqual([expect.objectContaining({ id: 'draft-studio', path: DRAFT_STUDIO_PANEL_PATH })]);
    expect(projectTabs).toEqual([
      expect.objectContaining({
        id: DRAFT_STUDIO_PROJECT_TAB_ID,
        label: 'Draft Studio',
        global: false,
        header: 'custom',
        detachable: true
      })
    ]);
    expect(homepageSections).toHaveLength(0);
    expect(settingsSections).toEqual([expect.objectContaining({ id: 'draft-studio-visibility' })]);

    const openGlobal = commandPaletteActions.find((a) => a.id === 'open-draft-studio');
    const openProject = commandPaletteActions.find((a) => a.id === 'open-draft-studio-project');
    const openHistory = commandPaletteActions.find((a) => a.id === 'open-draft-studio-history');
    expect(openGlobal).toBeTruthy();
    expect(openProject).toBeTruthy();
    expect(openHistory).toBeTruthy();

    const toPluginPanel = vi.fn(() => true);
    const toProject = vi.fn(() => true);
    openGlobal!.run({ toPluginPanel });
    expect(toPluginPanel).toHaveBeenCalledWith(DRAFT_STUDIO_PANEL_PATH);

    openHistory!.run({ toPluginPanel });
    expect(toPluginPanel).toHaveBeenCalledWith(DRAFT_STUDIO_PANEL_PATH, { subPath: DRAFT_STUDIO_HISTORY_SUBPATH });
    expect(consumePendingStudioTab()).toBe('history');

    expect(openProject!.isAvailable?.({ projectId: null })).toBe(false);
    expect(openProject!.isAvailable?.({ projectId: 'proj-9' })).toBe(true);
    openProject!.run({ projectId: 'proj-9', toProject });
    expect(toProject).toHaveBeenCalledWith('proj-9', { tabId: DRAFT_STUDIO_PROJECT_TAB_ID });
  });
});
