import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { FixAgentChoice, FixProvider, ModelChoice } from '../server/types.ts';
import { FIX_PERMISSION_MODES } from '../server/types.ts';
import { errorText } from './format.ts';
import { getCachedFixModels, MODELS_CATALOG_EVENT, setCachedFixModels } from './model-cache.ts';
import type { Rpc } from './types.ts';
import { useCachedRpcList } from './useCachedRpcList.ts';
import { Banner } from './Banner.tsx';

const PREFERENCE_KEY = 'codewink.fixAgent';
const [EDIT_MODE, ACCEPT_EDITS_MODE, FULL_MODE] = FIX_PERMISSION_MODES;
const PERMISSION_MODE_LABELS: Record<(typeof FIX_PERMISSION_MODES)[number], string> = {
  edit: 'Edit',
  'accept-edits': 'Accept edits',
  full: 'Full'
};

function isValidPermissionMode(value: unknown): value is (typeof FIX_PERMISSION_MODES)[number] {
  return typeof value === 'string' && (FIX_PERMISSION_MODES as readonly string[]).includes(value);
}

function defaultModeFor(modes: string[]): string {
  if (modes.includes(FULL_MODE)) return FULL_MODE;
  if (modes.includes(ACCEPT_EDITS_MODE)) return ACCEPT_EDITS_MODE;
  if (modes.includes(EDIT_MODE)) return EDIT_MODE;
  return '';
}

function isConfiguredChoice(choice: FixAgentChoice | null, defaults: ModelChoice[]): boolean {
  if (!choice) return false;
  return defaults.some((item) => item.providerId === choice.providerId && item.model === choice.model);
}

function readPreference(defaults: ModelChoice[]): { choice: FixAgentChoice | null; fromStorage: boolean } {
  try {
    const saved = JSON.parse(localStorage.getItem(PREFERENCE_KEY) ?? 'null') as Partial<FixAgentChoice> | null;
    if (saved && typeof saved.providerId === 'string' && typeof saved.model === 'string') {
      const permissionMode = isValidPermissionMode(saved.permissionMode) ? saved.permissionMode : FULL_MODE;
      return { choice: { providerId: saved.providerId, model: saved.model, permissionMode }, fromStorage: true };
    }
  } catch { /* Missing or invalid browser storage leaves the initial defaults intact. */ }
  return {
    choice: defaults[0] ? { providerId: defaults[0].providerId, model: defaults[0].model, permissionMode: FULL_MODE } : null,
    fromStorage: false
  };
}

function filterToConfiguredModels(providers: FixProvider[], defaults: ModelChoice[]): FixProvider[] {
  if (defaults.length === 0) return providers;
  const byProvider = new Map(providers.map((provider) => [provider.providerId, provider]));
  const modelsByProvider = new Map<string, string[]>();
  for (const item of defaults) {
    const list = modelsByProvider.get(item.providerId) ?? [];
    if (!list.includes(item.model)) list.push(item.model);
    modelsByProvider.set(item.providerId, list);
  }
  const result: FixProvider[] = [];
  for (const [providerId, wantedIds] of modelsByProvider) {
    const provider = byProvider.get(providerId);
    if (!provider) continue;
    const catalogById = new Map(provider.models.map((item) => [item.id, item]));
    const models = wantedIds.map((id) => catalogById.get(id)).filter((item): item is FixProvider['models'][number] => item !== undefined);
    result.push({ ...provider, models });
  }
  return result;
}

function useFixCatalog(rpc: Rpc, providerIds: readonly string[] | undefined) {
  const scopeKey = providerIds?.length ? providerIds.join('\0') : '';
  const scopedIds = useMemo(() => (scopeKey ? scopeKey.split('\0') : undefined), [scopeKey]);
  const args = useMemo(() => (scopedIds ? { providerIds: scopedIds } : undefined), [scopedIds]);
  const readCache = useCallback(() => getCachedFixModels(rpc, scopedIds), [rpc, scopedIds]);
  const writeCache = useCallback((list: FixProvider[]) => setCachedFixModels(rpc, list, scopedIds), [rpc, scopedIds]);
  const { items, error, loading, refreshing, refresh, clearError } = useCachedRpcList<FixProvider>({
    rpc,
    method: 'availableFixModels',
    args,
    readCache,
    writeCache,
    reloadEvent: MODELS_CATALOG_EVENT
  });
  return { providers: items, error, loading, refreshing, refresh, clearError };
}

function resolveChoice(providers: FixProvider[], choice: FixAgentChoice | null) {
  const compatible = providers.filter((provider) => provider.models.length && provider.permissionModes.length);
  const provider = compatible.find((item) => item.providerId === choice?.providerId);
  const model = provider?.models.find((item) => item.id === choice?.model);
  const modes = provider?.permissionModes ?? [];
  let permissionMode = choice?.permissionMode ?? '';
  if (provider && !modes.includes(permissionMode)) {
    if (permissionMode === FULL_MODE) {
      permissionMode = modes.includes(ACCEPT_EDITS_MODE) ? ACCEPT_EDITS_MODE : modes.includes(EDIT_MODE) ? EDIT_MODE : permissionMode;
    } else if (permissionMode === EDIT_MODE && modes.includes(ACCEPT_EDITS_MODE)) {
      permissionMode = ACCEPT_EDITS_MODE;
    }
  }
  return { compatible, provider, model, modes, permissionMode, valid: Boolean(provider && model && modes.includes(permissionMode)) };
}

function useFixLaunch(onRun: (agent: FixAgentChoice) => Promise<void>) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const start = async (agent: FixAgentChoice) => {
    setBusy(true);
    setError(null);
    try {
      try {
        localStorage.setItem(PREFERENCE_KEY, JSON.stringify(agent));
      } catch { /* Launch still works when browser storage is disabled. */ }
      await onRun(agent);
    } catch (cause) { setError(errorText(cause)); }
    finally { setBusy(false); }
  };
  return { busy, error, start, clearError: () => setError(null) };
}

function useRestoreFocus(container: React.RefObject<HTMLDivElement | null>): void {
  useEffect(() => {
    const previousFocus = document.activeElement;
    container.current?.focus();
    return () => {
      if (previousFocus instanceof HTMLElement) previousFocus.focus();
    };
  }, [container]);
}

function buildLaunchAgent(choice: FixAgentChoice, permissionMode: string, defaults: ModelChoice[]): FixAgentChoice {
  const match = defaults.find((item) => item.providerId === choice.providerId && item.model === choice.model);
  const reasoningLevel = choice.reasoningLevel ?? match?.reasoningLevel;
  return {
    providerId: choice.providerId,
    model: choice.model,
    permissionMode,
    ...(reasoningLevel ? { reasoningLevel } : {})
  };
}

function useFixPickerState(rpc: Rpc, defaults: ModelChoice[], onRun: (agent: FixAgentChoice) => Promise<void>) {
  const initial = useMemo(() => readPreference(defaults), []);
  const hasConfigured = defaults.length > 0;
  const [showAllModels, setShowAllModels] = useState(
    () => !hasConfigured || (initial.fromStorage && !isConfiguredChoice(initial.choice, defaults))
  );
  const [choice, setChoice] = useState<FixAgentChoice | null>(initial.choice);
  const configuredProviderIds = useMemo(() => [...new Set(defaults.map((item) => item.providerId))], [defaults]);
  const { providers: rawProviders, error: catalogError, loading, refreshing, refresh, clearError: clearCatalogError } = useFixCatalog(
    rpc,
    showAllModels ? undefined : configuredProviderIds
  );
  const providers = useMemo(
    () => (rawProviders ? (showAllModels ? rawProviders : filterToConfiguredModels(rawProviders, defaults)) : null),
    [rawProviders, showAllModels, defaults]
  );
  const { busy, error: launchError, start, clearError: clearLaunchError } = useFixLaunch(onRun);
  const clearError = () => {
    clearLaunchError();
    clearCatalogError();
  };
  const { valid, permissionMode } = resolveChoice(providers ?? [], choice);

  const toggleShowAll = (next: boolean) => {
    setShowAllModels(next);
    if (!next && hasConfigured && !isConfiguredChoice(choice, defaults)) {
      const carriedMode = isValidPermissionMode(choice?.permissionMode) ? choice.permissionMode : FULL_MODE;
      setChoice({ providerId: defaults[0].providerId, model: defaults[0].model, permissionMode: carriedMode });
    }
  };
  const launch = () => {
    if (choice && valid) void start(buildLaunchAgent(choice, permissionMode, defaults));
  };

  return { hasConfigured, showAllModels, toggleShowAll, choice, setChoice, providers, error: launchError ?? catalogError, clearError, loading, refreshing, refresh, busy, valid, launch };
}

/** Chooses one explicit launch configuration; failed launches stay open for correction. */
export function FixAgentPicker(props: { rpc: Rpc; defaults: ModelChoice[]; onRun(agent: FixAgentChoice): Promise<void>; onClose(): void }) {
  const container = useRef<HTMLDivElement>(null);
  useRestoreFocus(container);
  const state = useFixPickerState(props.rpc, props.defaults, props.onRun);

  return (
    <div
      className="cn-banner cn-fix-picker"
      role="dialog"
      aria-label="Fix with agent"
      tabIndex={-1}
      ref={container}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !state.busy) {
          event.stopPropagation();
          props.onClose();
        }
      }}
    >
      <div className="cn-inline">
        <h3>Fix with agent</h3>
        <span className="cn-spacer" />
        <button type="button" className="cn-btn cn-small" disabled={state.busy || state.refreshing} onClick={state.refresh}>
          {state.refreshing ? 'Refreshing…' : 'Refresh models'}
        </button>
      </div>
      <p className="cn-muted cn-small">Choose the agent that will edit this checkout. Your choices are remembered for next time.</p>
      {state.hasConfigured ? (
        <label className="cn-check cn-small">
          <input type="checkbox" checked={state.showAllModels} disabled={state.busy} onChange={(event) => state.toggleShowAll(event.target.checked)} />
          <span>Show all models</span>
        </label>
      ) : null}
      {state.error ? <Banner tone="error" role="alert" onDismiss={state.clearError}>{state.error}</Banner> : null}
      {!state.providers && !state.error && state.loading ? <p className="cn-muted">Loading models…</p> : null}
      {!state.providers && !state.error && !state.loading ? <p className="cn-muted">Models are not loaded. Use Refresh models to try again.</p> : null}
      {state.providers?.some((provider) => provider.loading) ? (
        <p className="cn-muted cn-small cn-inline" role="status" aria-busy="true">
          <span className="cn-spinner" aria-hidden="true" />
          Loading models from {state.providers.filter((provider) => provider.loading).map((provider) => provider.displayName).join(', ')}…
        </p>
      ) : null}
      {state.providers ? <FixAgentFields providers={state.providers} choice={state.choice} busy={state.busy} showAllModels={state.showAllModels} onChange={state.setChoice} /> : null}
      <div className="cn-inline">
        <button type="button" className="cn-btn cn-btn-primary" disabled={state.busy || !state.valid} onClick={state.launch}>
          {state.busy ? 'Starting…' : 'Start fix'}
        </button>
        <button type="button" className="cn-btn" disabled={state.busy} onClick={props.onClose}>Cancel</button>
      </div>
    </div>
  );
}

function FixAgentFields({
  providers,
  choice,
  busy,
  showAllModels,
  onChange
}: {
  providers: FixProvider[];
  choice: FixAgentChoice | null;
  busy: boolean;
  showAllModels: boolean;
  onChange(choice: FixAgentChoice): void;
}) {
  const { compatible, provider, model, modes, permissionMode } = resolveChoice(providers, choice);
  const setChoice = (change: (old: FixAgentChoice | null) => FixAgentChoice | null) => { const next = change(choice); if (next) onChange(next); };
  const chooseProvider = (id: string) => {
    const next = compatible.find((item) => item.providerId === id);
    if (!next) return;
    onChange({ providerId: id, model: next.models[0].id, permissionMode: defaultModeFor(next.permissionModes) });
  };
  return <div className="cn-fields">
        <label className="cn-field"><span>Provider</span><select className="cn-select" aria-label="Provider" value={choice?.providerId ?? ''} disabled={busy} onChange={(event) => chooseProvider(event.target.value)}>
          <option value="" disabled>Choose provider</option>
          {choice && !provider ? <option value={choice.providerId} disabled>{choice.providerId} (unavailable)</option> : null}
          {compatible.map((item) => <option key={item.providerId} value={item.providerId}>{item.displayName}</option>)}
        </select></label>
        <label className="cn-field"><span>Model</span><select className="cn-select" aria-label="Model" value={choice?.model ?? ''} disabled={busy || !provider} onChange={(event) => setChoice((old) => old ? { providerId: old.providerId, model: event.target.value, permissionMode: old.permissionMode } : old)}>
          <option value="" disabled>Choose model</option>
          {choice && !model ? <option value={choice.model} disabled>{choice.model} (unavailable)</option> : null}
          {provider?.models.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
        </select></label>
        <label className="cn-field"><span>Mode</span><select className="cn-select" aria-label="Mode" value={permissionMode} disabled={busy || !provider} onChange={(event) => setChoice((old) => old ? { ...old, permissionMode: event.target.value } : old)}>
          <option value="" disabled>Choose mode</option>
          {!modes.includes(permissionMode) && permissionMode ? <option value={permissionMode} disabled>{permissionMode} (unavailable)</option> : null}
          {modes.map((mode) => <option key={mode} value={mode}>{PERMISSION_MODE_LABELS[mode as keyof typeof PERMISSION_MODE_LABELS] ?? mode}</option>)}
        </select></label>
        {providers.length > 0 && !compatible.length && !providers.some((item) => item.loading) ? (
          <p className="cn-muted">
            {showAllModels
              ? 'No providers currently offer models with Edit or Full mode.'
              : 'None of your configured review models currently support Edit or Full mode. Turn on "Show all models" to choose another.'}
          </p>
        ) : null}
        {providers.length === 0 ? <p className="cn-muted">No providers available. Configure a provider in Zana settings.</p> : null}
      </div>;
}
