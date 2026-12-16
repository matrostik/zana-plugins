import { useRef, useState, type KeyboardEvent } from 'react';
import { useRpc } from '@zana-ai/zcc-plugin-sdk/app';
import type { ModelChoice } from '../server/types.ts';
import { useAvailableModels } from './useAvailableModels.ts';
import { ModelTab } from './ModelTab.tsx';
import { ProfileTab } from './ProfileTab.tsx';
import { ReposTab } from './ReposTab.tsx';
import type { Rpc } from './types.ts';
import { useSettingsData } from './useSettingsData.ts';
import { Banner } from './Banner.tsx';

export type SettingsTab = 'profile' | 'repos' | 'models';

const TABS: Array<{ id: SettingsTab; label: string }> = [
  { id: 'profile', label: 'Profile' },
  { id: 'repos', label: 'Organizations & Repos' },
  { id: 'models', label: 'AI Model' }
];

const tabId = (tab: SettingsTab) => `cn-settings-tab-${tab}`;
const panelId = (tab: SettingsTab) => `cn-settings-panel-${tab}`;

function SettingsTabBar({ tab, onSelect }: { tab: SettingsTab; onSelect(tab: SettingsTab): void }) {
  const tabRefs = useRef(new Map<SettingsTab, HTMLButtonElement>());
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const index = TABS.findIndex((item) => item.id === tab);
    const moves: Record<string, number> = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: TABS.length - 1 };
    if (!(event.key in moves)) return;
    event.preventDefault();
    const next = TABS[(moves[event.key] + TABS.length) % TABS.length].id;
    onSelect(next);
    tabRefs.current.get(next)?.focus();
  };
  return (
    <div className="cn-tabs cn-settings-tabs" role="tablist" aria-label="CodeWink settings">
      {TABS.map((item) => (
        <button
          key={item.id}
          ref={(element) => {
            if (element) tabRefs.current.set(item.id, element);
            else tabRefs.current.delete(item.id);
          }}
          type="button"
          role="tab"
          id={tabId(item.id)}
          className="cn-tab"
          aria-selected={tab === item.id}
          aria-controls={panelId(item.id)}
          tabIndex={tab === item.id ? 0 : -1}
          onClick={() => onSelect(item.id)}
          onKeyDown={onKeyDown}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

/** Shown in a tab that needs the full config while it is loading or after it failed. */
function ConfigPending({ error, onRetry }: { error: string | null; onRetry(): void }) {
  if (!error) return <p className="cn-muted">Loading settings…</p>;
  return (
    <Banner tone="error" role="alert">
      <span>{error}</span>{' '}
      <button type="button" className="cn-btn cn-small" onClick={onRetry}>
        Retry
      </button>
    </Banner>
  );
}

/**
 * The tab bar renders right away. Profile and Repositories wait for the full config (which needs
 * GitHub lookups); AI Model only needs the saved models, which load separately and quickly.
 */
export function SettingsView({ rpc, initialTab = 'profile', initialModels }: { rpc: Rpc; initialTab?: SettingsTab; initialModels?: ModelChoice[] }) {
  const data = useSettingsData(rpc, initialModels);
  const { config, error } = data;
  const { providers, error: providersError, loading: loadingProviders, refreshing: refreshingProviders, refresh: refreshProviders, clearError: clearProvidersError } = useAvailableModels(rpc);
  const [tab, setTab] = useState<SettingsTab>(initialTab);
  const pending = <ConfigPending error={error} onRetry={data.retry} />;

  return (
    <div>
      <SettingsTabBar tab={tab} onSelect={setTab} />
      {error && config ? <Banner tone="error" role="alert" onDismiss={data.clearError}>{error}</Banner> : null}
      <div role="tabpanel" id={panelId('profile')} aria-labelledby={tabId('profile')} className="cn-settings-panel" hidden={tab !== 'profile'}>
        {config ? <ProfileTab rpc={rpc} config={config} onChanged={data.loadConfig} /> : tab === 'profile' ? pending : null}
      </div>
      <div role="tabpanel" id={panelId('repos')} aria-labelledby={tabId('repos')} className="cn-settings-panel" hidden={tab !== 'repos'}>
        {config ? <ReposTab rpc={rpc} config={config} onChanged={data.loadConfig} /> : tab === 'repos' ? pending : null}
      </div>
      <div role="tabpanel" id={panelId('models')} aria-labelledby={tabId('models')} className="cn-settings-panel" hidden={tab !== 'models'}>
        <ModelTab
          rpc={rpc}
          config={config}
          configPending={!config && tab === 'models' ? pending : null}
          models={data.models}
          modelsError={data.modelsError}
          onRetryModels={data.retryModels}
          onModelsSaved={data.onModelsSaved}
          onChanged={data.loadConfig}
          providers={providers}
          providersError={providersError}
          onClearProvidersError={clearProvidersError}
          loadingProviders={loadingProviders}
          refreshingProviders={refreshingProviders}
          onRefreshProviders={refreshProviders}
        />
      </div>
    </div>
  );
}

export function CodewinkSettingsSection() {
  const rpc = useRpc();
  return (
    <div className="cn-root">
      <div className="cn-settings">
        <SettingsView rpc={rpc} />
      </div>
    </div>
  );
}
