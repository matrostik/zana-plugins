import { useEffect, useMemo, useRef, useState } from 'react';
import * as ZccAppSdk from '@zana-ai/zcc-plugin-sdk/app';
import {
  setPluginSettings,
  useComposer,
  useComposerView,
  useRealtime,
  useRpc,
  useSettings,
  useZccContext,
  useZccNavigate,
  type ComposerView,
  type PluginComposerApi,
  type PluginSettingsState,
  type ZccContext,
  type ZccNavigate
} from '@zana-ai/zcc-plugin-sdk/app';
import { SETTINGS_CHANGED_EVENT } from '../shared/protocol.ts';
import {
  normalizeVisibilitySettings,
  type DraftStudioVisibilitySettings
} from '../shared/visibility.ts';

export const DRAFT_STUDIO_PLUGIN_ID = 'draft-studio';

type DirectCallPluginRpc = (pluginId: string, method: string, args?: unknown) => Promise<unknown>;

export function resolveDraftStudioPluginId(_pluginId?: string): string {
  return DRAFT_STUDIO_PLUGIN_ID;
}

function getDirectCallPluginRpc(): DirectCallPluginRpc | undefined {
  try {
    const fn = (ZccAppSdk as { callPluginRpc?: DirectCallPluginRpc }).callPluginRpc;
    return typeof fn === 'function' ? fn : undefined;
  } catch {
    return undefined;
  }
}

export function useSafeSettings(): PluginSettingsState | null {
  try {
    return typeof useSettings === 'function' ? useSettings() : null;
  } catch {
    return null;
  }
}

export function useSafeComposerView(): ComposerView | null {
  try {
    return typeof useComposerView === 'function' ? useComposerView() : null;
  } catch {
    return null;
  }
}

export function useSafeZccContext(): ZccContext | null {
  try {
    return typeof useZccContext === 'function' ? useZccContext() : null;
  } catch {
    return null;
  }
}

export function useSafeZccNavigate(): ZccNavigate | null {
  try {
    return typeof useZccNavigate === 'function' ? useZccNavigate() : null;
  } catch {
    return null;
  }
}

export function useSafeComposer(): PluginComposerApi | null {
  try {
    return typeof useComposer === 'function' ? useComposer() : null;
  } catch {
    return null;
  }
}

export function useSafeRpc(): { call<T = unknown>(method: string, input?: unknown): Promise<T> } | null {
  try {
    return typeof useRpc === 'function' ? useRpc() : null;
  } catch {
    return null;
  }
}

/**
 * Returns an RPC client targeting `draft-studio`, falling back to `callPluginRpc('draft-studio', ...)`
 * when a host slot boundary (such as `homepageSection`) passes a slot id instead of `'draft-studio'`.
 */
export function useDraftStudioRpc(slotPluginId?: string): { call<T = unknown>(method: string, input?: unknown): Promise<T> } {
  const slotRpc = useSafeRpc();
  const slotRpcRef = useRef(slotRpc);
  slotRpcRef.current = slotRpc;
  const slotPluginIdRef = useRef(slotPluginId);
  slotPluginIdRef.current = slotPluginId;

  return useMemo(
    () => ({
      async call<T = unknown>(method: string, input?: unknown): Promise<T> {
        const directCall = getDirectCallPluginRpc();
        const hasInput = input !== undefined;
        const callDirect = async (): Promise<T> => {
          if (!directCall) {
            throw new Error('Draft Studio RPC is unavailable in this environment.');
          }
          return (
            hasInput
              ? await directCall(DRAFT_STUDIO_PLUGIN_ID, method, input)
              : await directCall(DRAFT_STUDIO_PLUGIN_ID, method)
          ) as T;
        };

        if (slotPluginIdRef.current && slotPluginIdRef.current !== DRAFT_STUDIO_PLUGIN_ID && directCall) {
          return callDirect();
        }

        const activeSlotRpc = slotRpcRef.current;
        if (activeSlotRpc) {
          try {
            return hasInput
              ? await activeSlotRpc.call<T>(method, input)
              : await activeSlotRpc.call<T>(method);
          } catch (err) {
            if (directCall && err instanceof Error && /unknown rpc/i.test(err.message)) {
              return callDirect();
            }
            throw err;
          }
        }

        return callDirect();
      }
    }),
    []
  );
}

export function useSafeRealtime(channel: string, handler: (payload: unknown) => void): void {
  try {
    if (typeof useRealtime === 'function') {
      useRealtime(channel, handler);
    }
  } catch {
    // Ignore when realtime hook is unavailable in tests or older hosts.
  }
}

/**
 * Reads live Draft Studio visibility settings from host plugin settings,
 * syncing immediately with server realtime updates when settings change.
 */
export function useVisibilitySettings(): DraftStudioVisibilitySettings {
  const settings = useSafeSettings();
  const hostValues = settings?.values;
  const hostVisibility = normalizeVisibilitySettings(hostValues);
  const [realtimeOverride, setRealtimeOverride] = useState<DraftStudioVisibilitySettings | null>(null);

  useEffect(() => {
    setRealtimeOverride(null);
  }, [hostVisibility.showInProjects, hostVisibility.composerMicEnabled, hostVisibility.legacyMicScope]);

  useSafeRealtime(SETTINGS_CHANGED_EVENT, (payload) => {
    if (payload && typeof payload === 'object') {
      setRealtimeOverride(normalizeVisibilitySettings(payload as Record<string, unknown>));
    }
  });

  return realtimeOverride ?? hostVisibility;
}

export async function updatePluginSettings(
  pluginId: string | undefined,
  values: Record<string, string | boolean | undefined>
): Promise<void> {
  if (typeof setPluginSettings !== 'function') {
    throw new Error('Plugin settings API is unavailable in this environment.');
  }
  await setPluginSettings(resolveDraftStudioPluginId(pluginId), values);
}
