import React, { useState, useEffect, useRef, useCallback } from 'react';
import type { PluginDetachedTabProps } from '@zana-ai/zcc-plugin-sdk/app';
import {
  DRAFT_STUDIO_HISTORY_SUBPATH,
  type HistoryEntry
} from '../shared/protocol.ts';
import { readCachedAudioPreferences } from './audioPreferencesStorage.ts';
import {
  consumePendingStudioSettings,
  consumePendingStudioTab,
  subscribeStudioSettingsRequests,
  subscribeStudioTabRequests,
  type StudioTabId
} from './historyNavigation.ts';
import { HistoryView } from './HistoryView.tsx';
import { ensureStylesInjected } from './injectStyles.ts';
import { type RecordingSession, type StartRecordingOptions } from './recorder.ts';
import {
  updatePluginSettings,
  useDraftStudioRpc,
  useSafeComposer,
  useSafeComposerView,
  useSafeZccContext,
  useSafeZccNavigate,
  useVisibilitySettings
} from './safeSdk.ts';
import { SelectionContextMenu, useSelectionContextMenu } from './SelectionContextMenu.tsx';
import {
  IMPROVE_TONES,
  PRESET_IDS,
  PROMPT_STYLES,
  draftStorageKey,
  getPipelineLabel,
  usesSttApiKey
} from './studioConstants.ts';
import { encodeModelValue } from './studioFormatters.ts';
import { MicGlyph, StudioHeader, StudioHiddenNotice, StudioOverwriteBanner } from './StudioHeader.tsx';
import { StudioInspector } from './StudioInspector.tsx';
import { DraftStagePane, ResultStagePane, StudioBanners, StudioFooter } from './StudioStagePanes.tsx';
import { DRAFT_STUDIO_STYLES } from './studioStyles.ts';
import { StudioSettings } from './StudioSettings.tsx';
import { resolveDictationScope } from './useDictation.ts';
import { useStudioDraftPersistence } from './useStudioDraftPersistence.ts';
import { useStudioModels } from './useStudioModels.ts';
import { useStudioNotices } from './useStudioNotices.ts';
import { useStudioRefinementAndActions } from './useStudioRefinementAndActions.ts';
import { useStudioServerSync } from './useStudioServerSync.ts';
import { useStudioVoiceDictation } from './useStudioVoiceDictation.ts';

export { DRAFT_STUDIO_STYLES, draftStorageKey };
// Symbols moved to studioConstants.ts stay importable from here so existing consumers keep working.
export {
  IMPROVE_TONES,
  PRESET_IDS,
  PROMPT_STYLES,
  STT_PROVIDER_OPTIONS,
  STUDIO_PRESETS,
  VALID_PRESET_IDS,
  getActionButtonLabel,
  getPipelineLabel,
  usesSttApiKey
} from './studioConstants.ts';
export type {
  DiscoveredModelOption,
  ImproveToneOption,
  PresetDef,
  PromptStyleOption,
  ProviderOption,
  StudioPresetId,
  SttProviderOption
} from './studioConstants.ts';

export function DraftStudioDetachedPlaceholder({
  focusWindow,
  bringBack
}: PluginDetachedTabProps): React.ReactElement {
  ensureStylesInjected();
  return (
    <div className="ds-container" data-testid="ds-detached-placeholder">
      <style>{DRAFT_STUDIO_STYLES}</style>
      <div className="ds-empty-state">
        <div className="ds-empty-card">
          <div className="ds-empty-icon"><MicGlyph /></div>
          <div style={{ fontSize: 14, fontWeight: 600 }}>Draft Studio is open in its own window</div>
          <div style={{ fontSize: 12, color: 'var(--ds-text-muted)' }}>
            Focus the floating window or bring Draft Studio back to this project tab.
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
            <button type="button" className="ds-btn ds-btn-primary" onClick={focusWindow}>Focus Window</button>
            <button type="button" className="ds-btn" onClick={bringBack}>Bring Back</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export interface DraftStudioProps {
  /** Plugin id supplied by host slots (`projectTab`, `navPanel`) */
  pluginId?: string;
  /** Present when mounted inside a Zana project (`projectTab` slot) */
  projectId?: string;
  /** Optional sub-path supplied by `navPanel` slot */
  subPath?: string;
  /** Host-supplied actions for `header: 'custom'` project tabs */
  headerActions?: React.ReactNode;
  /** Optional custom session starter for tests */
  startSession?: (options?: StartRecordingOptions) => Promise<RecordingSession>;
}

function resolveInitialTab(subPath?: string): StudioTabId {
  const pending = consumePendingStudioTab();
  if (pending) return pending;
  if (subPath && subPath.replace(/^\/+/, '').toLowerCase() === DRAFT_STUDIO_HISTORY_SUBPATH) {
    return 'history';
  }
  return 'studio';
}

function useDraftStudioNavigation(subPath?: string) {
  const [activeTab, setActiveTab] = useState<StudioTabId>(() => resolveInitialTab(subPath));
  const [settingsOpen, setSettingsOpen] = useState(() => consumePendingStudioSettings());
  const [pendingLoadEntry, setPendingLoadEntry] = useState<HistoryEntry | null>(null);

  useEffect(() => {
    if (subPath && subPath.replace(/^\/+/, '').toLowerCase() === DRAFT_STUDIO_HISTORY_SUBPATH) {
      setSettingsOpen(false);
      setActiveTab('history');
    }
  }, [subPath]);

  useEffect(() => subscribeStudioTabRequests((tab) => {
    setSettingsOpen(false);
    setActiveTab(tab);
  }), []);

  useEffect(() => subscribeStudioSettingsRequests(() => {
    setSettingsOpen(true);
  }), []);

  return { activeTab, setActiveTab, settingsOpen, setSettingsOpen, pendingLoadEntry, setPendingLoadEntry };
}

function useDraftStudioController(props: DraftStudioProps) {
  const rpc = useDraftStudioRpc(props.pluginId);
  const composer = useSafeComposer();
  const composerView = useSafeComposerView();
  const zccContext = useSafeZccContext();
  const navigate = useSafeZccNavigate();
  const visibility = useVisibilitySettings();
  const activeThreadId = resolveDictationScope(composerView?.scope, zccContext).threadId;

  const nav = useDraftStudioNavigation(props.subPath);
  const notices = useStudioNotices();
  const [activityBusy, setActivityBusy] = useState(false);
  const draft = useStudioDraftPersistence(props.projectId, activityBusy);
  const draftInputRef = useRef<HTMLTextAreaElement>(null);
  const customPromptInputRef = useRef<HTMLTextAreaElement>(null);
  const pendingPreferenceSavesRef = useRef(0);
  const onPasteUnavailable = useCallback(() => {
    draftInputRef.current?.focus();
  }, []);

  const syncSettersRef = useRef({
    setAutoCleanupEnabled: (_v: boolean) => {},
    setSttKeyConfigured: (_v: boolean) => {},
    setAvailableSttProviders: (_v: string[]) => {},
    updateAudioPrefsIfChanged: (_p: ReturnType<typeof readCachedAudioPreferences>) => {},
    refreshStatus: () => {}
  });

  const sync = useStudioServerSync({
    rpc,
    setAutoCleanupEnabled: (v) => syncSettersRef.current.setAutoCleanupEnabled(v),
    setSttProvider: draft.setSttProvider,
    setSttModel: draft.setSttModel,
    setSttKeyConfigured: (v) => syncSettersRef.current.setSttKeyConfigured(v),
    setAvailableSttProviders: (v) => syncSettersRef.current.setAvailableSttProviders(v),
    updateAudioPrefsIfChanged: (p) => syncSettersRef.current.updateAudioPrefsIfChanged(p),
    pendingPreferenceSavesRef,
    onErrorNotice: (msg) => notices.flashStatusNotice(msg)
  });

  const models = useStudioModels({
    rpc,
    mountedRef: sync.mountedRef,
    composerProviderId: composerView?.providerId,
    composerFamilyId: composerView?.familyId,
    selectedProviderId: draft.selectedProviderId,
    setSelectedProviderId: draft.setSelectedProviderId,
    selectedModelId: draft.selectedModelId,
    setSelectedModelId: draft.setSelectedModelId,
    userManuallySelectedModel: draft.userManuallySelectedModel,
    onManualModelSelect: draft.markUserManuallySelected,
    savedLlmSettings: sync.savedLlmSettings,
    pendingPreferenceSavesRef,
    onModelsRealtimeRefresh: sync.refreshStatus,
    onErrorNotice: (msg) => notices.flashStatusNotice(msg)
  });

  const voice = useStudioVoiceDictation({
    rpc,
    mountedRef: sync.mountedRef,
    projectId: props.projectId,
    activeThreadId,
    sttProvider: draft.sttProvider,
    setSttProvider: draft.setSttProvider,
    setSttModel: draft.setSttModel,
    draftHistoryIdRef: draft.draftHistoryIdRef,
    updateDraftHistoryId: draft.updateDraftHistoryId,
    setInputText: draft.setInputText,
    refreshStatus: sync.refreshStatus,
    flashStatusNotice: notices.flashStatusNotice,
    startSession: props.startSession
  });

  syncSettersRef.current.setAutoCleanupEnabled = models.setAutoCleanupEnabled;
  syncSettersRef.current.setSttKeyConfigured = voice.setSttKeyConfigured;
  syncSettersRef.current.setAvailableSttProviders = voice.setAvailableSttProviders;
  syncSettersRef.current.updateAudioPrefsIfChanged = voice.updateAudioPrefsIfChanged;
  syncSettersRef.current.refreshStatus = sync.refreshStatus;

  const actions = useStudioRefinementAndActions({
    rpc, mountedRef: sync.mountedRef, composer, navigate,
    projectId: props.projectId, activeThreadId,
    inputText: draft.inputText, setInputText: draft.setInputText,
    outputText: draft.outputText, setOutputText: draft.setOutputText,
    draftHistoryIdRef: draft.draftHistoryIdRef, updateDraftHistoryId: draft.updateDraftHistoryId,
    resultHistoryIdRef: draft.resultHistoryIdRef, updateResultHistoryId: draft.updateResultHistoryId,
    selectedPresetId: draft.selectedPresetId, setSelectedPresetId: draft.setSelectedPresetId,
    selectedToneId: draft.selectedToneId, setSelectedToneId: draft.setSelectedToneId,
    selectedPromptStyle: draft.selectedPromptStyle, setSelectedPromptStyle: draft.setSelectedPromptStyle,
    targetLanguage: draft.targetLanguage, setTargetLanguage: draft.setTargetLanguage,
    customPrompt: draft.customPrompt, setCustomPrompt: draft.setCustomPrompt,
    activeProvider: models.activeProvider, activeModelId: models.activeModel?.id,
    setSettingsOpen: nav.setSettingsOpen, setActiveTab: nav.setActiveTab,
    setPendingLoadEntry: nav.setPendingLoadEntry,
    flashStatusNotice: notices.flashStatusNotice, flashInsertNotice: notices.flashInsertNotice,
    onPasteUnavailable
  });

  const busy = voice.isStarting || voice.isRecording || voice.isTranscribing || actions.isRefining;
  useEffect(() => { setActivityBusy(busy); }, [busy]);
  useEffect(() => { models.loadAvailableModels(); }, [models.loadAvailableModels]);

  return { rpc, visibility, nav, notices, draft, sync, models, voice, actions, draftInputRef, customPromptInputRef };
}

export function DraftStudio(props: DraftStudioProps): React.ReactElement {
  ensureStylesInjected();
  const c = useDraftStudioController(props);
  const [reenablingProjectTab, setReenablingProjectTab] = useState(false);
  const [reenableError, setReenableError] = useState<string | null>(null);
  const selectionMenu = useSelectionContextMenu({
    onCopied: () => c.notices.flashStatusNotice('Selected text copied to clipboard!'),
    onCopyFailed: () => c.notices.flashStatusNotice('Failed to copy to clipboard.', 3000)
  });

  const handleSettingsClosed = useCallback(() => {
    c.nav.setSettingsOpen(false);
    c.voice.updateAudioPrefsIfChanged(readCachedAudioPreferences());
    c.sync.loadStudioSettings();
    c.sync.refreshStatus();
    c.models.loadAvailableModels();
  }, [c.models, c.nav, c.sync, c.voice]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (!(e.ctrlKey || e.metaKey)) return;
    const key = e.key.toLowerCase();
    if (key === 'k') {
      e.preventDefault();
      c.nav.setSettingsOpen(false);
      c.nav.setActiveTab('studio');
      c.draft.setSelectedPresetId(PRESET_IDS.custom);
      setTimeout(() => c.customPromptInputRef.current?.focus(), 0);
    } else if (key === 'enter' && !c.nav.settingsOpen && c.nav.activeTab === 'studio') {
      e.preventDefault();
      void c.actions.handleRefineRef.current();
    }
  }, [c.actions.handleRefineRef, c.customPromptInputRef, c.draft, c.nav]);

  if (props.projectId && !c.visibility.showInProjects) {
    return (
      <StudioHiddenNotice
        pluginId={props.pluginId}
        headerActions={props.headerActions}
        reenablingProjectTab={reenablingProjectTab}
        reenableError={reenableError}
        onReenable={() => {
          if (!props.pluginId) return;
          setReenablingProjectTab(true);
          setReenableError(null);
          void updatePluginSettings(props.pluginId, { showInProjects: true })
            .catch((err) => setReenableError(err instanceof Error ? err.message : 'Could not update plugin settings.'))
            .finally(() => setReenablingProjectTab(false));
        }}
      />
    );
  }

  const { activeProvider, activeModel, providerOptions } = c.models;
  const activeToneLabel = IMPROVE_TONES.find((t) => t.id === c.draft.selectedToneId)?.label ?? c.draft.selectedToneId;
  const activePromptStyleLabel = PROMPT_STYLES.find((s) => s.id === c.draft.selectedPromptStyle)?.label ?? c.draft.selectedPromptStyle;
  const canRefine = Boolean(
    !c.actions.isRefining && c.draft.inputText.trim() && activeModel &&
    (c.draft.selectedPresetId !== PRESET_IDS.custom || c.draft.customPrompt.trim())
  );

  return (
    <div className="ds-container" onKeyDown={handleKeyDown}>
      <style>{DRAFT_STUDIO_STYLES}</style>
      <StudioHeader
        projectId={props.projectId}
        settingsOpen={c.nav.settingsOpen}
        activeTab={c.nav.activeTab}
        headerActions={props.headerActions}
        onSelectTab={(tab) => {
          c.nav.setPendingLoadEntry(null);
          selectionMenu.closeMenu();
          if (c.nav.settingsOpen) handleSettingsClosed();
          c.nav.setActiveTab(tab);
        }}
        onToggleSettings={() => {
          c.nav.setPendingLoadEntry(null);
          selectionMenu.closeMenu();
          if (c.nav.settingsOpen) handleSettingsClosed();
          else c.nav.setSettingsOpen(true);
        }}
      />

      {c.nav.pendingLoadEntry ? (
        <StudioOverwriteBanner
          onCancel={() => c.nav.setPendingLoadEntry(null)}
          onConfirm={() => c.actions.applyHistoryEntryToStudio(c.nav.pendingLoadEntry!)}
        />
      ) : null}

      {c.nav.settingsOpen ? (
        <StudioSettings rpc={c.rpc} pluginId={props.pluginId} onBack={handleSettingsClosed} />
      ) : c.nav.activeTab === 'history' ? (
        <div className="ds-history-tab-panel">
          <HistoryView
            rpc={c.rpc}
            projectId={props.projectId}
            onLoadIntoStudio={(entry) => {
              if (c.draft.inputText.trim() || c.draft.outputText.trim()) c.nav.setPendingLoadEntry(entry);
              else c.actions.applyHistoryEntryToStudio(entry);
            }}
            onInsertIntoComposer={c.actions.insertTextIntoComposer}
            onOpenSettings={() => c.nav.setSettingsOpen(true)}
            onStatusNotice={c.notices.flashStatusNotice}
          />
          <StudioFooter
            className="ds-panel-foot ds-history-foot"
            insertNotice={c.notices.insertNotice}
            statusNotice={c.notices.statusNotice}
          />
        </div>
      ) : (
        <div className="ds-studio-workspace">
          <main className="ds-stage">
            <StudioBanners
              dictationError={c.voice.dictationError}
              showMissingKeyBanner={Boolean(usesSttApiKey(c.draft.sttProvider) && !c.voice.sttKeyConfigured && !c.voice.dictationError)}
              modelErrorMessage={activeProvider?.error || c.models.modelsLoadError}
              sttProvider={c.draft.sttProvider}
              onSwitchToSystemStt={() => c.voice.handleSttProviderChange('system')}
            />
            <DraftStagePane
              inputText={c.draft.inputText}
              isCopiedInput={c.actions.isCopiedInput}
              textareaRef={c.draftInputRef}
              onChange={c.draft.setInputText}
              onPaste={() => void c.actions.handlePasteInput()}
              onCopy={() => void c.actions.handleCopyInput()}
              onClear={c.actions.handleClearDraft}
              onContextMenu={selectionMenu.handleContextMenu}
            />
            <div className="ds-pipeline-bridge" aria-hidden="true">
              <span className="ds-pipeline-chip">
                {getPipelineLabel(c.draft.selectedPresetId, activeToneLabel, c.draft.targetLanguage, activePromptStyleLabel)}
              </span>
            </div>
            <ResultStagePane
              outputText={c.draft.outputText}
              showDiff={c.actions.showDiff}
              diffTokens={c.actions.diffTokens}
              isCopiedOutput={c.actions.isCopiedOutput}
              insertNotice={c.notices.insertNotice}
              statusNotice={c.notices.statusNotice}
              lastUsedModel={c.actions.lastUsedModel}
              onSetShowDiff={c.actions.setShowDiff}
              onReplaceInput={c.actions.handleReplaceInput}
              onCopy={() => void c.actions.handleCopyOutput()}
              onClear={c.actions.handleClearResult}
              onChange={c.draft.setOutputText}
              onContextMenu={selectionMenu.handleContextMenu}
            />
          </main>

          <StudioInspector
            sttProvider={c.draft.sttProvider}
            sttModel={c.draft.sttModel}
            sttKeyConfigured={c.voice.sttKeyConfigured}
            visibleSttOptions={c.voice.visibleSttOptions}
            isCurrentSttAvailable={c.voice.isCurrentSttAvailable}
            isStarting={c.voice.isStarting}
            isRecording={c.voice.isRecording}
            isTranscribing={c.voice.isTranscribing}
            recordingSeconds={c.voice.recordingSeconds}
            audioLevel={c.voice.audioLevel}
            onToggleDictation={() => void c.voice.handleToggleDictation()}
            onSttProviderChange={c.voice.handleSttProviderChange}
            onSttModelChange={c.voice.handleSttModelChange}
            selectedPresetId={c.draft.selectedPresetId}
            selectedToneId={c.draft.selectedToneId}
            selectedPromptStyle={c.draft.selectedPromptStyle}
            targetLanguage={c.draft.targetLanguage}
            customPrompt={c.draft.customPrompt}
            customPromptInputRef={c.customPromptInputRef}
            isRefining={c.actions.isRefining}
            canRefine={canRefine}
            onSelectPreset={c.draft.setSelectedPresetId}
            onSelectTone={c.draft.setSelectedToneId}
            onSelectPromptStyle={c.draft.setSelectedPromptStyle}
            onTargetLanguageChange={c.draft.setTargetLanguage}
            onCustomPromptChange={c.draft.setCustomPrompt}
            providerOptions={providerOptions}
            selectedGroupedModelValue={activeProvider && activeModel ? encodeModelValue(activeProvider.id, activeModel.key || activeModel.id) : ''}
            hasAnyModels={providerOptions.some((p) => p.models.length > 0)}
            isLoadingModels={c.models.isLoadingModels}
            lastUsedModel={c.actions.lastUsedModel}
            autoCleanupEnabled={c.models.autoCleanupEnabled}
            activeModelSummary={activeModel ? activeModel.label || activeModel.id : activeProvider?.displayName ?? ''}
            onModelChange={c.models.handleGroupedModelChange}
            onRefreshModels={() => c.models.loadAvailableModels({ refresh: true })}
            onToggleAutoCleanup={c.models.handleToggleAutoCleanup}
            onRefine={() => void c.actions.handleRefine()}
            onInsertIntoComposer={() => c.actions.insertTextIntoComposer(c.draft.outputText || c.draft.inputText)}
            hasInputOrOutput={Boolean(c.draft.inputText || c.draft.outputText)}
            hasOutput={Boolean(c.draft.outputText)}
          />
        </div>
      )}

      <SelectionContextMenu
        menu={selectionMenu.menu}
        menuRef={selectionMenu.menuRef}
        onCopy={() => void selectionMenu.handleCopySelection()}
      />
    </div>
  );
}
