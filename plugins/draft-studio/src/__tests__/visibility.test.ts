import { describe, expect, it } from 'vitest';
import {
  DEFAULT_COMPOSER_MIC_ENABLED,
  DEFAULT_SHOW_IN_PROJECTS,
  isComposerMicVisible,
  normalizeVisibilitySettings,
  parseBooleanSetting,
  parseComposerMicEnabled
} from '../shared/visibility.ts';

describe('visibility helpers', () => {
  it('parses boolean settings with string and fallback handling', () => {
    expect(parseBooleanSetting(true, false)).toBe(true);
    expect(parseBooleanSetting(false, true)).toBe(false);
    expect(parseBooleanSetting('TRUE', false)).toBe(true);
    expect(parseBooleanSetting(' false ', true)).toBe(false);
    expect(parseBooleanSetting('unknown', true)).toBe(true);
    expect(parseBooleanSetting(undefined, false)).toBe(false);
  });

  it('parses composerMicEnabled with boolean, string, and legacy micVisibility compatibility', () => {
    expect(parseComposerMicEnabled(undefined)).toBe(DEFAULT_COMPOSER_MIC_ENABLED);
    expect(parseComposerMicEnabled({ composerMicEnabled: false })).toBe(false);
    expect(parseComposerMicEnabled({ composerMicEnabled: 'false' })).toBe(false);
    expect(parseComposerMicEnabled({ composerMicEnabled: 'TRUE' })).toBe(true);

    // Backwards compatibility with legacy micVisibility values
    expect(parseComposerMicEnabled({ micVisibility: 'off' })).toBe(false);
    expect(parseComposerMicEnabled({ micVisibility: 'false' })).toBe(false);
    expect(parseComposerMicEnabled({ micVisibility: 'both' })).toBe(true);
    expect(parseComposerMicEnabled({ micVisibility: 'main' })).toBe(true);
    expect(parseComposerMicEnabled({ micVisibility: 'projects' })).toBe(true);

    // Explicit composerMicEnabled takes precedence over legacy micVisibility
    expect(parseComposerMicEnabled({ composerMicEnabled: false, micVisibility: 'both' })).toBe(false);
    expect(parseComposerMicEnabled({ composerMicEnabled: true, micVisibility: 'off' })).toBe(true);
  });

  it('normalizes raw visibility settings with defaults and preserves legacy scope until overridden', () => {
    expect(normalizeVisibilitySettings(undefined)).toEqual({
      showInProjects: DEFAULT_SHOW_IN_PROJECTS,
      composerMicEnabled: DEFAULT_COMPOSER_MIC_ENABLED
    });

    expect(
      normalizeVisibilitySettings({
        showInProjects: false,
        composerMicEnabled: 'false'
      })
    ).toEqual({
      showInProjects: false,
      composerMicEnabled: false
    });

    expect(
      normalizeVisibilitySettings({
        showInProjects: 'false',
        micVisibility: 'off'
      })
    ).toEqual({
      showInProjects: false,
      composerMicEnabled: false
    });

    const mainOnly = normalizeVisibilitySettings({ micVisibility: 'main' });
    expect(mainOnly).toEqual({
      showInProjects: DEFAULT_SHOW_IN_PROJECTS,
      composerMicEnabled: true,
      legacyMicScope: 'main'
    });
    expect(isComposerMicVisible(mainOnly, false)).toBe(true);
    expect(isComposerMicVisible(mainOnly, true)).toBe(false);

    const projectsOnly = normalizeVisibilitySettings({ micVisibility: 'projects' });
    expect(projectsOnly).toEqual({
      showInProjects: DEFAULT_SHOW_IN_PROJECTS,
      composerMicEnabled: true,
      legacyMicScope: 'projects'
    });
    expect(isComposerMicVisible(projectsOnly, false)).toBe(false);
    expect(isComposerMicVisible(projectsOnly, true)).toBe(true);

    // Explicit composerMicEnabled clears the legacy scope restriction
    const overridden = normalizeVisibilitySettings({ micVisibility: 'main', composerMicEnabled: true });
    expect(overridden).toEqual({
      showInProjects: DEFAULT_SHOW_IN_PROJECTS,
      composerMicEnabled: true
    });
    expect(isComposerMicVisible(overridden, true)).toBe(true);
    expect(isComposerMicVisible(overridden, false)).toBe(true);
  });
});
