import type { PluginDetachedTabProps } from '@zana-ai/zcc-plugin-sdk/app';

/** Shown in the project while Git Tree is open in its own window. */
export function GitTreeDetachedPlaceholder({ focusWindow, bringBack }: PluginDetachedTabProps) {
  return (
    <div className="gg-root" data-testid="gg-detached-placeholder">
      <div className="gg-empty" style={{ gap: '12px' }}>
        <div style={{ fontSize: '14px', fontWeight: 600 }}>Git Tree is open in its own window</div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button type="button" className="gg-btn gg-btn-primary" onClick={focusWindow}>
            Focus Window
          </button>
          <button type="button" className="gg-btn" onClick={bringBack}>
            Bring Back Here
          </button>
        </div>
      </div>
    </div>
  );
}
