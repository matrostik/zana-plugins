import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  ConfirmCredentialIdentityResult,
  DismissCredentialIdentityResult,
  RefreshCredentialsResult
} from '../shared/types.ts';

export type IdentityMismatch = Extract<RefreshCredentialsResult, { outcome: 'identity-mismatch' }>;

/** State of an in-flight or completed "Refresh credentials" action for one org. */
export interface CredentialRefreshState {
  orgKey: string;
  status: 'refreshing' | 'mismatch';
  mismatch?: IdentityMismatch;
}

export type RefreshCredentialsOutcome = 'refreshed' | 'reauthenticated' | 'mismatch' | 'failed';

export interface RefreshCredentialsOptions {
  /** Append "Run your query again." to the success notice (SQL / Data Graph calls are never replayed). */
  rerunHint?: boolean;
  /** Skip the silent retry and go straight to the browser login ("Try again" after a mismatch). */
  forceInteractive?: boolean;
}

type RpcCall = <T = unknown>(method: string, args?: Record<string, unknown>) => Promise<T>;

export interface UseCredentialRefreshDeps {
  projectId: string;
  rpcCall: RpcCall;
  /** True while the op started for `projectId` at generation `gen` is still relevant. */
  isOpCurrent: (projectId: string, gen: number) => boolean;
  getGeneration: () => number;
  /** Session restored for `orgKey` (same identity): clear the error, show `notice`, re-run reads. */
  onRestored: (orgKey: string, notice: string) => void;
  /**
   * "Keep new login" changed which user an org key resolves to. Must drop every cached scope and
   * reload the workbench + Data Spaces from scratch; resolves to false if the project changed meanwhile.
   */
  onIdentityChanged: (result: ConfirmCredentialIdentityResult) => Promise<boolean>;
  onError: (message: string) => void;
}

function toErrorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

function refreshNotice(outcome: 'refreshed' | 'reauthenticated', orgKey: string, rerunHint?: boolean): string {
  const base = outcome === 'refreshed' ? `Session for "${orgKey}" refreshed.` : `Signed in to "${orgKey}" again.`;
  return rerunHint ? `${base} Run your query again.` : base;
}

function requestRefresh(rpcCall: RpcCall, projectId: string, orgKey: string, options: RefreshCredentialsOptions) {
  return rpcCall<RefreshCredentialsResult>('orgs.refreshCredentials', {
    orgKey,
    projectId,
    allowInteractive: true,
    forceInteractive: options.forceInteractive === true
  });
}

function requestConfirm(rpcCall: RpcCall, projectId: string, mismatch: IdentityMismatch) {
  return rpcCall<ConfirmCredentialIdentityResult>('orgs.confirmCredentialIdentity', {
    orgKey: mismatch.orgKey,
    confirmationId: mismatch.confirmationId,
    projectId
  });
}

interface RefreshContext {
  /** Read after every await: a browser login can outlive several renders. */
  depsRef: { readonly current: UseCredentialRefreshDeps };
  setState: (next: CredentialRefreshState | null) => void;
  /** True while `attempt` is the newest refresh/confirm of this hook (older results are dropped). */
  isLatestAttempt: (attempt: number) => boolean;
  attempt: number;
}

/** Silent refresh → browser login; stages a mismatch prompt instead of accepting another identity. */
async function runRefresh(
  ctx: RefreshContext,
  orgKey: string,
  options: RefreshCredentialsOptions
): Promise<RefreshCredentialsOutcome> {
  const { projectId, isOpCurrent, getGeneration, rpcCall } = ctx.depsRef.current;
  const gen = getGeneration();
  if (!projectId || !isOpCurrent(projectId, gen)) return 'failed';
  const isCurrent = () => isOpCurrent(projectId, gen) && ctx.isLatestAttempt(ctx.attempt);
  ctx.setState({ orgKey, status: 'refreshing' });
  try {
    const res = await requestRefresh(rpcCall, projectId, orgKey, options);
    if (!isCurrent()) return 'failed';
    if (res.outcome === 'identity-mismatch') {
      ctx.setState({ orgKey, status: 'mismatch', mismatch: res });
      return 'mismatch';
    }
    ctx.setState(null);
    ctx.depsRef.current.onRestored(orgKey, refreshNotice(res.outcome, orgKey, options.rerunHint));
    return res.outcome;
  } catch (err) {
    if (isCurrent()) {
      ctx.setState(null);
      ctx.depsRef.current.onError(toErrorMessage(err));
    }
    return 'failed';
  }
}

/** Confirms the exact staged login, then lets the caller drop every cached scope and reload. */
async function runConfirm(ctx: RefreshContext, mismatch: IdentityMismatch): Promise<boolean> {
  const { projectId, isOpCurrent, getGeneration, rpcCall } = ctx.depsRef.current;
  const gen = getGeneration();
  const isCurrent = () => isOpCurrent(projectId, gen) && ctx.isLatestAttempt(ctx.attempt);
  try {
    const res = await requestConfirm(rpcCall, projectId, mismatch);
    if (!isCurrent()) return false;
    ctx.setState(null);
    const reloaded = await ctx.depsRef.current.onIdentityChanged(res);
    return reloaded && isCurrent();
  } catch (err) {
    if (isCurrent()) ctx.depsRef.current.onError(toErrorMessage(err));
    return false;
  }
}

/** Message when Dismiss leaves org keys blocked because the sf CLI still holds the unconfirmed login. */
function heldAfterDismissMessage(heldOrgKeys: readonly string[]): string | null {
  if (heldOrgKeys.length === 0) return null;
  return (
    `The Salesforce CLI still holds the new login, so ${heldOrgKeys.map((k) => `"${k}"`).join(', ')} stay blocked. ` +
    'Click "Refresh credentials" to sign in to the previous org again, or keep the new login.'
  );
}

/**
 * Discards the staged login on the server. The hold warning is only shown while the project and
 * attempt that issued the dismissal are still current; a late result must not leak into another project.
 */
async function runDismiss(ctx: RefreshContext, mismatch: IdentityMismatch): Promise<void> {
  const { projectId, isOpCurrent, getGeneration, rpcCall } = ctx.depsRef.current;
  const gen = getGeneration();
  const isCurrent = () => isOpCurrent(projectId, gen) && ctx.isLatestAttempt(ctx.attempt);
  try {
    const { orgKey, confirmationId } = mismatch;
    const res = await rpcCall<DismissCredentialIdentityResult>('orgs.dismissCredentialIdentity', { orgKey, confirmationId });
    const message = heldAfterDismissMessage(res?.heldOrgKeys ?? []);
    if (message && isCurrent()) ctx.depsRef.current.onError(message);
  } catch (err) {
    if (isCurrent()) ctx.depsRef.current.onError(toErrorMessage(err));
  }
}

/**
 * "Refresh credentials" state machine: silent token refresh → browser login → optional identity
 * mismatch prompt. "Keep new login" confirms the exact staged login (one-time `confirmationId`);
 * "Dismiss" discards it on the server so the alias stays on the previous login. Only the newest
 * refresh/confirm may update the state, so a slow login can't clobber a later one.
 */
export function useCredentialRefresh(deps: UseCredentialRefreshDeps) {
  const [credentialRefresh, setCredentialRefresh] = useState<CredentialRefreshState | null>(null);
  const depsRef = useRef(deps);
  depsRef.current = deps;
  const stateRef = useRef(credentialRefresh);
  stateRef.current = credentialRefresh;
  const attemptRef = useRef(0);

  useEffect(() => {
    attemptRef.current += 1;
    setCredentialRefresh(null);
  }, [deps.projectId]);

  const startAttempt = useCallback((): RefreshContext => {
    attemptRef.current += 1;
    return {
      depsRef,
      setState: setCredentialRefresh,
      isLatestAttempt: (attempt) => attemptRef.current === attempt,
      attempt: attemptRef.current
    };
  }, []);

  const refreshCredentials = useCallback(
    (orgKey: string, options: RefreshCredentialsOptions = {}) => runRefresh(startAttempt(), orgKey, options),
    [startAttempt]
  );
  const confirmCredentialIdentity = useCallback(
    (mismatch: IdentityMismatch) => runConfirm(startAttempt(), mismatch),
    [startAttempt]
  );
  const dismissCredentialRefresh = useCallback(() => {
    const mismatch = stateRef.current?.mismatch;
    if (!mismatch) {
      attemptRef.current += 1;
      setCredentialRefresh(null);
      return;
    }
    // Capture the project generation before bumping the attempt, so a late RPC result can be dropped.
    const ctx = startAttempt();
    setCredentialRefresh(null);
    void runDismiss(ctx, mismatch);
  }, [startAttempt]);

  return {
    credentialRefresh,
    refreshingOrgKey: credentialRefresh?.status === 'refreshing' ? credentialRefresh.orgKey : null,
    refreshCredentials,
    confirmCredentialIdentity,
    dismissCredentialRefresh
  };
}
