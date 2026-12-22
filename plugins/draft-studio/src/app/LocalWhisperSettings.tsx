import React, { useCallback, useEffect, useRef, useState } from 'react';
import { isCleanupActive } from '../shared/cleanupPreferences.ts';
import {
  LOCAL_WHISPER_METHODS,
  type LocalWhisperAccelerator,
  type LocalWhisperModelView,
  type LocalWhisperResponse,
  type LocalWhisperStateView
} from '../shared/protocol.ts';

type Rpc = { call(method: string, input?: unknown): Promise<unknown> };

/** Poll fast while something is changing, slowly otherwise to notice a crashed server. */
export const BUSY_POLL_MS = 500;
export const IDLE_POLL_MS = 5000;

export function formatSize(bytes: number): string {
  if (bytes >= 1000 ** 3) return `${(bytes / 1000 ** 3).toFixed(1)} GB`;
  return `${Math.round(bytes / 1000 ** 2)} MB`;
}

export function acceleratorLabel(accelerator: LocalWhisperAccelerator | undefined): string {
  if (accelerator === 'metal') return 'Metal GPU';
  if (accelerator === 'vulkan') return 'Vulkan GPU';
  return 'CPU';
}

function describeAccelerators(availableAccelerators: LocalWhisperAccelerator[]): string {
  const gpu = availableAccelerators.find((acc) => acc !== 'cpu');
  if (gpu === 'vulkan') {
    return 'Use Vulkan GPU acceleration when supported. Falls back to CPU automatically when CPU is installed, or switch to CPU anytime.';
  }
  if (gpu === 'metal') return 'Use Apple Metal GPU acceleration when supported, or switch to CPU.';
  return 'Choose which hardware backend Local Whisper uses for transcription.';
}

function isBusy(state: LocalWhisperStateView): boolean {
  return state.runtime.status === 'installing' || state.server.state === 'starting' || state.models.some((m) => m.status === 'downloading');
}

function isResponse(value: unknown): value is LocalWhisperResponse {
  return typeof value === 'object' && value !== null && typeof (value as { ok?: unknown }).ok === 'boolean';
}

/** Loads Local Whisper state, polls while it changes, and runs actions. */
function useLocalWhisper(rpc: Rpc) {
  const [state, setState] = useState<LocalWhisperStateView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const mounted = useRef(true);

  const apply = useCallback((value: unknown) => {
    if (!mounted.current) return;
    if (!isResponse(value)) {
      setError('Local Whisper returned an unexpected response.');
      return;
    }
    if (value.state) setState(value.state);
    setError(value.ok ? null : value.message);
  }, []);

  const refresh = useCallback(
    () => rpc.call(LOCAL_WHISPER_METHODS.state).then(apply, () => mounted.current && setError('Could not load Local Whisper status.')),
    [rpc, apply]
  );

  const run = useCallback(
    async (key: string, method: string, input?: unknown) => {
      setPending(key);
      try {
        apply(await rpc.call(method, input));
      } catch {
        if (mounted.current) setError('Local Whisper request failed. Try again.');
      } finally {
        if (mounted.current) setPending(null);
      }
    },
    [rpc, apply]
  );

  useEffect(() => {
    mounted.current = true;
    void refresh();
    return () => {
      mounted.current = false;
    };
  }, [refresh]);

  const busy = state ? isBusy(state) : false;
  useEffect(() => {
    const timer = setInterval(() => void refresh(), busy ? BUSY_POLL_MS : IDLE_POLL_MS);
    return () => clearInterval(timer);
  }, [busy, refresh]);

  return { state, error, pending, run };
}

function StatusDot({ tone }: { tone: 'ok' | 'warn' | 'err' | 'busy' | 'idle' }) {
  const colors = { ok: 'var(--ds-success)', warn: 'var(--ds-warn)', err: 'var(--ds-danger)', busy: 'var(--ds-accent)', idle: 'var(--ds-text-muted)' };
  return <span aria-hidden="true" style={{ width: 9, height: 9, borderRadius: '50%', marginTop: 4, flex: 'none', background: colors[tone] }} />;
}

function ProgressBar({ value, label }: { value: number; label: string }) {
  const percent = Math.round(value * 100);
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} style={{ height: 5, minWidth: 80, background: 'var(--ds-bg-hover)', borderRadius: 3, overflow: 'hidden' }}>
      <div style={{ width: `${percent}%`, height: '100%', background: 'var(--ds-accent)' }} />
    </div>
  );
}

const rowStyle: React.CSSProperties = { display: 'flex', gap: 10, alignItems: 'flex-start', padding: '10px 12px', borderRadius: 6, border: '1px solid var(--ds-border)' };
const mutedSmall: React.CSSProperties = { color: 'var(--ds-text-muted)', fontSize: 11 };

interface RuntimeView {
  tone: 'ok' | 'warn' | 'err' | 'busy' | 'idle';
  title: string;
  detail: string;
  action?: { label: string; method: string; primary?: boolean };
}

/** Describes the runtime and server row. Pure, so each state is easy to test. */
export function describeRuntime(state: LocalWhisperStateView): RuntimeView {
  const { runtime, server, activeModelId } = state;
  const accelSuffix = runtime.accelerator ? ` · ${acceleratorLabel(runtime.accelerator)}` : '';
  if (runtime.status === 'not-installed') {
    const reqText = runtime.requirements.length > 0 ? `requires ${runtime.requirements.join(', ')}` : 'no extra components';
    return {
      tone: 'idle',
      title: 'Runtime not installed',
      detail: `whisper.cpp ${runtime.version}${accelSuffix} · ${reqText}`,
      action: { label: 'Install runtime', method: LOCAL_WHISPER_METHODS.installRuntime, primary: true }
    };
  }
  if (runtime.status === 'installing') {
    return {
      tone: 'busy',
      title: `Installing runtime… ${Math.round((runtime.progress ?? 0) * 100)}%`,
      detail: 'Verifying the download as it arrives.',
      action: { label: 'Cancel', method: LOCAL_WHISPER_METHODS.cancelRuntimeInstall }
    };
  }
  if (server.state === 'running') {
    return {
      tone: 'ok',
      title: 'Running',
      detail: `Model ${server.modelId}${accelSuffix} · on this device (127.0.0.1) · managed by Draft Studio`,
      action: { label: 'Stop', method: LOCAL_WHISPER_METHODS.stop }
    };
  }
  if (server.state === 'starting') return { tone: 'busy', title: 'Starting…', detail: `Loading model ${server.modelId}.` };
  if (server.state === 'crashed') {
    return {
      tone: 'err',
      title: 'Stopped unexpectedly',
      detail: `Exit code ${server.exitCode ?? 'unknown'}. Logs contain no audio or transcripts.`,
      action: { label: 'Restart', method: LOCAL_WHISPER_METHODS.start, primary: true }
    };
  }
  if (!activeModelId) return { tone: 'warn', title: 'Runtime installed', detail: `Download a model below and choose Use to start.${accelSuffix}` };
  return {
    tone: 'warn',
    title: 'Stopped',
    detail: `Starts automatically when you dictate.${accelSuffix}`,
    action: { label: 'Start', method: LOCAL_WHISPER_METHODS.start }
  };
}

function ModelRow({ model, state, pending, onRun }: { model: LocalWhisperModelView; state: LocalWhisperStateView; pending: string | null; onRun: (key: string, method: string, input?: unknown) => void }) {
  const active = state.activeModelId === model.id;
  const canUse = state.runtime.status === 'installed' && !active;
  const busyKey = (action: string) => `${action}:${model.id}`;
  const input = { modelId: model.id };
  let status: React.ReactNode = null;
  let actions: React.ReactNode;
  if (model.status === 'downloading') {
    status = <><ProgressBar value={model.progress ?? 0} label={`Downloading ${model.label}`} /><span style={mutedSmall}>{Math.round((model.progress ?? 0) * 100)}% of {formatSize(model.sizeBytes)}</span></>;
    actions = <button type="button" className="ds-btn" onClick={() => onRun(busyKey('cancel'), LOCAL_WHISPER_METHODS.cancelModelDownload, input)}>Cancel</button>;
  } else if (model.status === 'available') {
    actions = <button type="button" className="ds-btn" disabled={pending === busyKey('download')} onClick={() => onRun(busyKey('download'), LOCAL_WHISPER_METHODS.downloadModel, input)}>Download {formatSize(model.sizeBytes)}</button>;
  } else {
    status = active ? <span className="ds-tag">Active</span> : pending === busyKey('use') ? <span className="ds-tag">Loading…</span> : <span className="ds-tag">Installed</span>;
    actions = (
      <>
        {canUse && <button type="button" className="ds-btn" disabled={pending !== null} onClick={() => onRun(busyKey('use'), LOCAL_WHISPER_METHODS.selectModel, input)}>Use</button>}
        <button type="button" className="ds-btn ds-btn-danger" disabled={active || pending !== null} title={active ? 'Choose another model before removing this one' : undefined} aria-label={`Remove ${model.label}`} onClick={() => onRun(busyKey('remove'), LOCAL_WHISPER_METHODS.removeModel, input)}>Remove</button>
      </>
    );
  }
  return (
    <tr style={active ? { background: 'color-mix(in srgb, var(--ds-accent) 10%, transparent)' } : undefined}>
      <td style={{ padding: '8px 6px' }}>
        <strong>{model.label}</strong> {model.recommended && <span className="ds-tag">Recommended</span>}
      </td>
      <td style={{ padding: '8px 6px', ...mutedSmall }}>{formatSize(model.sizeBytes)} disk{model.memoryEstimate ? <><br />{model.memoryEstimate} RAM</> : null}</td>
      <td style={{ padding: '8px 6px' }}><div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>{status}</div></td>
      <td style={{ padding: '8px 6px', textAlign: 'right', whiteSpace: 'nowrap' }}><div style={{ display: 'inline-flex', gap: 6 }}>{actions}</div></td>
    </tr>
  );
}

/** Whether audio and text stay on this device with the current speech and cleanup choices. */
export function describePrivacy(
  sttProvider: string | undefined,
  llmProvider: string | undefined,
  cleanupEnabled?: boolean | string
): { offline: boolean; text: string } {
  const local = sttProvider === 'local-whisper';
  const cleanupOff = !isCleanupActive({ llmProvider, cleanupEnabled });
  if (local && cleanupOff) return { offline: true, text: 'Audio and text stay on this device.' };
  if (local) return { offline: false, text: 'Audio stays on this device. Cleanup sends the transcript to your selected cleanup model.' };
  return { offline: false, text: 'Audio leaves this device for transcription.' };
}

export interface LocalWhisperSettingsProps {
  rpc: Rpc;
  sttProvider?: string;
  llmProvider?: string;
  cleanupEnabled?: boolean | string;
  /** Saves a settings patch through the page's settings store. */
  onApplyPreset: (patch: Record<string, string>) => void;
  /** Fires when Local Whisper transitions between ready and not ready. */
  onReadyChange?: (ready: boolean) => void;
}

/** Settings → Local Whisper: runtime status, model catalog, and the offline preset. */
export function LocalWhisperSettings({ rpc, sttProvider, llmProvider, cleanupEnabled, onApplyPreset, onReadyChange }: LocalWhisperSettingsProps) {
  const { state, error, pending, run } = useLocalWhisper(rpc);
  const ready = Boolean(state?.platform.supported && state.runtime.status === 'installed' && state.activeModelId !== null);
  const lastReadyRef = useRef<boolean | null>(null);
  const onReadyChangeRef = useRef(onReadyChange);
  onReadyChangeRef.current = onReadyChange;

  useEffect(() => {
    if (!state) return;
    if (lastReadyRef.current !== null && lastReadyRef.current !== ready) onReadyChangeRef.current?.(ready);
    lastReadyRef.current = ready;
  }, [state, ready]);

  const accelerators = state?.runtime.availableAccelerators ?? [];
  const accelDisabled = pending !== null || state?.runtime.status === 'installing' || state?.server.state === 'starting';

  return (
    <section className="ds-pane" style={{ flex: 'none' }} aria-labelledby="ds-lw-title">
      <SettingsHeader state={state} ready={ready} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14, padding: 14 }}>
        <p style={{ ...mutedSmall, margin: 0 }}>Transcribe on this device. Audio is never sent anywhere when Local Whisper is the speech provider.</p>
        {(error || state?.lastError) && <div role="alert" style={{ ...rowStyle, borderColor: 'var(--ds-danger)', color: 'var(--ds-danger)', fontSize: 12 }}>{error ?? state?.lastError?.message}</div>}
        {state && !state.platform.supported && <div style={rowStyle}><StatusDot tone="err" /><div><strong>Not available on this computer</strong><div style={mutedSmall}>{state.platform.message}</div></div></div>}
        {state?.platform.supported && <RuntimeRow state={state} pending={pending} onRun={run} />}
        {state?.platform.supported && accelerators.length > 1 && (
          <AcceleratorRow
            accelerator={state.runtime.accelerator}
            availableAccelerators={accelerators}
            disabled={accelDisabled}
            onSelect={(acc) => run(`accel:${acc}`, LOCAL_WHISPER_METHODS.setAccelerator, { accelerator: acc })}
          />
        )}
        {state?.platform.supported && <ModelsSection state={state} pending={pending} onRun={run} />}
        <PrivacyRow sttProvider={sttProvider} llmProvider={llmProvider} cleanupEnabled={cleanupEnabled} onApplyPreset={onApplyPreset} />
      </div>
    </section>
  );
}

function SettingsHeader({ state, ready }: { state: LocalWhisperStateView | null; ready: boolean }) {
  return (
    <div className="ds-pane-header">
      <h2 id="ds-lw-title" className="ds-pane-title" style={{ margin: 0 }}>Local Whisper</h2>
      <div style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
        {state?.platform.supported && state.runtime.accelerator && (
          <span className="ds-tag">{acceleratorLabel(state.runtime.accelerator)}</span>
        )}
        <span className="ds-tag">{!state ? 'Loading…' : !state.platform.supported ? 'Unavailable' : ready ? 'Ready' : 'Not set up'}</span>
      </div>
    </div>
  );
}

interface AcceleratorRowProps {
  accelerator: LocalWhisperAccelerator | undefined;
  availableAccelerators: LocalWhisperAccelerator[];
  disabled: boolean;
  onSelect: (accelerator: LocalWhisperAccelerator) => void;
}

function AcceleratorRow({ accelerator, availableAccelerators, disabled, onSelect }: AcceleratorRowProps) {
  return (
    <div style={{ ...rowStyle, alignItems: 'center' }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <strong>Hardware acceleration</strong>
        <div style={mutedSmall}>{describeAccelerators(availableAccelerators)}</div>
      </div>
      <div style={{ display: 'inline-flex', gap: 6 }}>
        {availableAccelerators.map((acc) => {
          const selected = accelerator === acc;
          return (
            <button
              key={acc}
              type="button"
              className={selected ? 'ds-btn ds-btn-primary' : 'ds-btn'}
              aria-pressed={selected}
              disabled={selected || disabled}
              onClick={() => onSelect(acc)}
            >
              {acceleratorLabel(acc)}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ModelsSection({ state, pending, onRun }: { state: LocalWhisperStateView; pending: string | null; onRun: (key: string, method: string, input?: unknown) => void }) {
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <span className="ds-field-label">Models · multilingual</span>
        <span style={mutedSmall}>Stored in this computer's app data</span>
      </div>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
        <thead><tr>{['Model', 'Size', 'Status', ''].map((h) => <th key={h} style={{ textAlign: 'left', ...mutedSmall, fontWeight: 600, padding: '4px 6px' }}>{h}</th>)}</tr></thead>
        <tbody>{state.models.map((model) => <ModelRow key={model.id} model={model} state={state} pending={pending} onRun={onRun} />)}</tbody>
      </table>
    </div>
  );
}

function PrivacyRow({
  sttProvider,
  llmProvider,
  cleanupEnabled,
  onApplyPreset
}: {
  sttProvider?: string;
  llmProvider?: string;
  cleanupEnabled?: boolean | string;
  onApplyPreset: (patch: Record<string, string>) => void;
}) {
  const privacy = describePrivacy(sttProvider, llmProvider, cleanupEnabled);
  return (
    <div style={rowStyle}>
      <StatusDot tone={privacy.offline ? 'ok' : 'warn'} />
      <div style={{ flex: 1 }}><strong>{privacy.offline ? 'Fully offline' : 'Not fully offline'}</strong><div style={mutedSmall}>{privacy.text}</div></div>
      {!privacy.offline && (
        <button
          type="button"
          className="ds-btn"
          onClick={() => onApplyPreset({ sttProvider: 'local-whisper', cleanupEnabled: 'false' })}
        >
          Use offline preset
        </button>
      )}
    </div>
  );
}

function RuntimeRow({ state, pending, onRun }: { state: LocalWhisperStateView; pending: string | null; onRun: (key: string, method: string, input?: unknown) => void }) {
  const view = describeRuntime(state);
  return (
    <div style={rowStyle} aria-live="polite">
      <StatusDot tone={view.tone} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <strong>{view.title}</strong>
        <div style={mutedSmall}>{view.detail}</div>
        {state.runtime.status === 'installing' && <div style={{ marginTop: 6 }}><ProgressBar value={state.runtime.progress ?? 0} label="Installing runtime" /></div>}
      </div>
      <div style={{ display: 'inline-flex', gap: 6 }}>
        {state.runtime.status === 'installed' && state.runtime.updateAvailable && (
          <button type="button" className="ds-btn" disabled={pending !== null} onClick={() => onRun('runtime', LOCAL_WHISPER_METHODS.installRuntime)}>
            Update runtime
          </button>
        )}
        {view.action && (
          <button type="button" className={view.action.primary ? 'ds-btn ds-btn-primary' : 'ds-btn'} disabled={pending === 'runtime'} onClick={() => onRun('runtime', view.action!.method)}>
            {view.action.label}
          </button>
        )}
      </div>
    </div>
  );
}
