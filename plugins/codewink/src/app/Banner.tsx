import type { ReactNode } from 'react';

export type BannerTone = 'info' | 'error' | 'warn';

const TONE_CLASS: Record<BannerTone, string> = {
  info: '',
  error: ' cn-banner-error',
  warn: ' cn-banner-warn'
};

/**
 * A message banner. It shows a close button only when `onDismiss` is given; the caller owns the
 * message state and clears it there, so a later occurrence of the same message always shows again.
 * Omit `onDismiss` for messages that must stay visible, such as a view that cannot load.
 */
export function Banner({
  tone = 'info',
  role,
  children,
  onDismiss
}: {
  tone?: BannerTone;
  role?: 'status' | 'alert';
  children: ReactNode;
  onDismiss?: () => void;
}) {
  if (!onDismiss) {
    return <div className={`cn-banner${TONE_CLASS[tone]}`} role={role}>{children}</div>;
  }
  return (
    <div className={`cn-banner cn-banner-dismissible${TONE_CLASS[tone]}`} role={role}>
      <div className="cn-banner-body">{children}</div>
      <button type="button" className="cn-banner-close" aria-label="Dismiss message" title="Dismiss" onClick={onDismiss}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </button>
    </div>
  );
}
