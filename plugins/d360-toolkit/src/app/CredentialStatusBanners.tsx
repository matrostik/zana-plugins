import type { OrgIdentity } from '../shared/types.ts';
import type { CredentialRefreshState, IdentityMismatch } from './useCredentialRefresh.ts';

/**
 * Banners for the project's org lifecycle: no org bound yet, a credential refresh in progress, and
 * a browser login that signed in as a different user/org than before.
 */
export function CredentialStatusBanners(props: {
  needsOrg: boolean;
  detectedSfDefaultOrg: string | null | undefined;
  credentialRefresh: CredentialRefreshState | null;
  onKeepNewLogin: (mismatch: IdentityMismatch) => void;
  onRetryLogin: (orgKey: string) => void;
  onDismissMismatch: () => void;
}) {
  const { credentialRefresh } = props;
  const mismatch = credentialRefresh?.status === 'mismatch' ? credentialRefresh.mismatch : undefined;
  return (
    <>
      {props.needsOrg && <NeedsOrgBanner detectedSfDefaultOrg={props.detectedSfDefaultOrg} />}
      {credentialRefresh?.status === 'refreshing' && <RefreshingBanner orgKey={credentialRefresh.orgKey} />}
      {mismatch && (
        <IdentityMismatchBanner
          mismatch={mismatch}
          onKeep={() => props.onKeepNewLogin(mismatch)}
          onRetry={() => props.onRetryLogin(mismatch.orgKey)}
          onDismiss={props.onDismissMismatch}
        />
      )}
    </>
  );
}

function NeedsOrgBanner({ detectedSfDefaultOrg }: { detectedSfDefaultOrg: string | null | undefined }) {
  return (
    <div className="d360-setup-banner d360-needs-org-banner" role="status" data-testid="d360-needs-org">
      <span>
        <strong>Choose a Salesforce org for this project.</strong>{' '}
        {detectedSfDefaultOrg
          ? `Detected sf target-org "${detectedSfDefaultOrg}" — confirm it or pick another org below.`
          : 'Pick an org below or connect a new one.'}
      </span>
    </div>
  );
}

function RefreshingBanner({ orgKey }: { orgKey: string }) {
  return (
    <div className="d360-setup-banner" role="status" data-testid="d360-refreshing-credentials">
      <span>
        <span className="d360-spinner" aria-hidden="true" /> Refreshing credentials for <code>{orgKey}</code>… If a
        browser window opens, finish signing in there.
      </span>
    </div>
  );
}

function describeIdentity(id: OrgIdentity): string {
  return id.orgId ? `${id.username} (${id.orgId})` : id.username;
}

function IdentityMismatchBanner({
  mismatch,
  onKeep,
  onRetry,
  onDismiss
}: {
  mismatch: IdentityMismatch;
  onKeep: () => void;
  onRetry: () => void;
  onDismiss: () => void;
}) {
  const previous = mismatch.expected ? (
    <>
      was <code>{describeIdentity(mismatch.expected)}</code>, now
    </>
  ) : (
    <>previous user is unknown; signed in as</>
  );
  return (
    <div className="d360-prod-strip d360-identity-mismatch" role="alert" data-testid="d360-identity-mismatch">
      <span>
        <strong>{mismatch.expected ? 'Signed in as a different user or org.' : 'Confirm the new login.'}</strong>{' '}
        <code>{mismatch.orgKey}</code> {previous} <code>{describeIdentity(mismatch.actual)}</code>.{' '}
        {mismatch.credentialsReplaced ? (
          <span data-testid="d360-identity-mismatch-replaced">
            The Salesforce CLI already saved this login over the previous one, so D360 Toolkit blocks this org until
            you choose.
          </span>
        ) : (
          'Nothing changes until you choose.'
        )}
        {mismatch.sharedWith.length > 0 && (
          <>
            {' '}
            <span data-testid="d360-identity-mismatch-shared">
              Keep new login also switches: {mismatch.sharedWith.map((p) => p.name).join(', ')}.
            </span>
          </>
        )}
      </span>
      <div style={{ display: 'flex', gap: 6 }}>
        <button className="d360-btn d360-btn-sm d360-btn-primary" onClick={onKeep}>
          Keep new login
        </button>
        <button className="d360-btn d360-btn-sm" onClick={onRetry}>
          Try again
        </button>
        <button className="d360-btn d360-btn-sm" onClick={onDismiss}>
          Dismiss
        </button>
      </div>
    </div>
  );
}
