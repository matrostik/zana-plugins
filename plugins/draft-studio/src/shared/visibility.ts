/**
 * Visibility & surface placement configuration shared between server and app.
 * Keep this file free of Node and browser imports.
 */

export const DEFAULT_SHOW_IN_PROJECTS = true;
export const DEFAULT_COMPOSER_MIC_ENABLED = true;

export type LegacyMicVisibilityScope = 'both' | 'main' | 'projects' | 'off';

export interface DraftStudioVisibilitySettings {
  showInProjects: boolean;
  composerMicEnabled: boolean;
  /** Preserved for legacy `micVisibility: 'main' | 'projects'` until `composerMicEnabled` is saved. */
  legacyMicScope?: LegacyMicVisibilityScope;
}

export function parseBooleanSetting(value: unknown, fallback: boolean): boolean {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (normalized === 'true') return true;
    if (normalized === 'false') return false;
  }
  return fallback;
}

export function parseLegacyMicScope(
  raw: Record<string, unknown> | undefined
): LegacyMicVisibilityScope | undefined {
  const source = raw ?? {};
  if (
    (source.legacyMicScope === 'main' || source.legacyMicScope === 'projects') &&
    source.micVisibility === undefined &&
    (source.composerMicEnabled === undefined ||
      parseBooleanSetting(source.composerMicEnabled, DEFAULT_COMPOSER_MIC_ENABLED) === true)
  ) {
    return source.legacyMicScope;
  }
  if (source.composerMicEnabled !== undefined) return undefined;
  if (typeof source.micVisibility !== 'string') return undefined;
  const normalized = source.micVisibility.trim().toLowerCase();
  if (normalized === 'off' || normalized === 'false') return 'off';
  if (normalized === 'main' || normalized === 'projects' || normalized === 'both') {
    return normalized;
  }
  if (normalized === 'true') return 'both';
  return undefined;
}

export function parseComposerMicEnabled(
  raw: Record<string, unknown> | undefined
): boolean {
  const source = raw ?? {};
  if (source.composerMicEnabled !== undefined) {
    return parseBooleanSetting(source.composerMicEnabled, DEFAULT_COMPOSER_MIC_ENABLED);
  }
  // Backwards compatibility for legacy `micVisibility` values stored before the boolean toggle.
  const legacyScope = parseLegacyMicScope(source);
  if (legacyScope === 'off') return false;
  if (legacyScope) return true;
  return DEFAULT_COMPOSER_MIC_ENABLED;
}

export function isComposerMicVisible(
  visibility: DraftStudioVisibilitySettings,
  isProjectScope: boolean
): boolean {
  if (!visibility.composerMicEnabled) return false;
  if (visibility.legacyMicScope === 'main') return !isProjectScope;
  if (visibility.legacyMicScope === 'projects') return isProjectScope;
  if (visibility.legacyMicScope === 'off') return false;
  return true;
}

export function normalizeVisibilitySettings(
  raw: Record<string, unknown> | undefined
): DraftStudioVisibilitySettings {
  const source = raw ?? {};
  const legacyMicScope = parseLegacyMicScope(source);
  const result: DraftStudioVisibilitySettings = {
    showInProjects: parseBooleanSetting(source.showInProjects, DEFAULT_SHOW_IN_PROJECTS),
    composerMicEnabled: parseComposerMicEnabled(source)
  };
  if (legacyMicScope === 'main' || legacyMicScope === 'projects') {
    result.legacyMicScope = legacyMicScope;
  }
  return result;
}
