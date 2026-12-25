/**
 * Frontend runtime hooks and types exported by `@zana-ai/zcc-plugin-sdk/app`
 * that the vendored contract file does not declare yet.
 */
declare module '@zana-ai/zcc-plugin-sdk/app' {
  export interface ZccContext {
    projectId: string | null;
    threadId: string | null;
  }

  export interface PluginDetachedTabProps {
    pluginId: string;
    projectId: string;
    focusWindow(): void;
    bringBack(): void;
  }

  export function useZccContext(): ZccContext;
}
