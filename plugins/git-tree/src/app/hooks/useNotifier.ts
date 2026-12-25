import { useMemo, useState } from 'react';

export interface Banner {
  kind: 'error' | 'info';
  text: string;
}

export interface Notifier {
  info(text: string): void;
  error(text: string): void;
  clear(): void;
  /**
   * Runs a task and shows its error in the banner. Pass `isStale` for a request that a newer one
   * can replace: an error that arrives once it is stale is not worth showing.
   */
  attempt(task: () => Promise<void>, isStale?: () => boolean): Promise<void>;
}

export function errorText(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

/** The single message shown above the graph. The notifier keeps its identity between renders. */
export function useNotifier(): { banner: Banner | null; notifier: Notifier } {
  const [banner, setBanner] = useState<Banner | null>(null);
  const notifier = useMemo<Notifier>(
    () => ({
      info: (text) => setBanner({ kind: 'info', text }),
      error: (text) => setBanner({ kind: 'error', text }),
      clear: () => setBanner(null),
      async attempt(task, isStale) {
        try {
          await task();
        } catch (err) {
          if (!isStale?.()) setBanner({ kind: 'error', text: errorText(err) });
        }
      }
    }),
    []
  );
  return { banner, notifier };
}
