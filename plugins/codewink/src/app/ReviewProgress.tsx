import type { ReviewRunRow } from '../server/types.ts';
import { formatDuration } from './format.ts';

const RUN_STATUS_LABELS: Record<string, string> = {
  queued: 'Queued',
  running: 'Running',
  completed: 'Done',
  failed: 'Failed',
  cancelled: 'Stopped'
};

function isRunActive(status: string): boolean {
  return status === 'queued' || status === 'running';
}

/** How the review ends if the last running model is stopped; mirrors the outcome rules in service.ts. */
type LastStopOutcome = 'results' | 'failed' | 'cancelled';

/** Tooltip for a Stop button. */
function stopHint(lastStop: LastStopOutcome | null): string {
  if (lastStop === null) return 'Stop this model; the others keep running';
  if (lastStop === 'results') return 'Stopping the last running model ends the review with the results so far';
  if (lastStop === 'failed') return 'No model has finished and another one failed, so stopping this one ends the review as failed';
  return 'No model has finished yet, so stopping this one cancels the review';
}

function ModelProgressRow({ run, now, disabled, lastStop, onStop }: {
  run: ReviewRunRow;
  now: number;
  disabled: boolean;
  /** Set when this is the only running model: what stopping it does to the review. */
  lastStop: LastStopOutcome | null;
  onStop(): void;
}) {
  const label = `${run.providerId}/${run.model}`;
  return (
    <li className="cn-run-progress-row">
      <span className={`cn-run-dot cn-run-dot-${run.status}`} aria-hidden="true" />
      <span className="cn-mono cn-run-progress-model" title={label}>{label}</span>
      <span className="cn-muted cn-small">{RUN_STATUS_LABELS[run.status] ?? run.status}</span>
      <span className="cn-muted cn-small cn-mono">{run.status === 'queued' ? '–' : formatDuration(run.startedAt, run.completedAt ?? now)}</span>
      <span className="cn-spacer" />
      {isRunActive(run.status) ? (
        <button
          type="button"
          className="cn-btn cn-small"
          aria-label={`Stop ${label}`}
          title={stopHint(lastStop)}
          disabled={disabled}
          onClick={onStop}
        >
          Stop
        </button>
      ) : null}
    </li>
  );
}

/**
 * Live progress of a running review with one row per model. Each running model has its own Stop
 * action so a slow or stuck model can be dropped without losing the others; the whole review is
 * stopped from the action bar.
 */
export function ReviewProgress({ status, runs, elapsed, now, disabled, onStopModel }: {
  status: string;
  runs: ReviewRunRow[];
  elapsed: string;
  now: number;
  disabled: boolean;
  onStopModel(run: ReviewRunRow): void;
}) {
  const done = runs.filter((run) => run.status === 'completed').length;
  const activeCount = runs.filter((run) => isRunActive(run.status)).length;
  const lastStop: LastStopOutcome | null = activeCount !== 1
    ? null
    : done > 0 ? 'results' : runs.some((run) => run.status === 'failed') ? 'failed' : 'cancelled';
  return (
    <div className="cn-banner cn-review-progress" role="status" aria-busy="true">
      <div className="cn-inline">
        <span className="cn-spinner" aria-hidden="true" />
        <span>
          Review {status} · {done}/{runs.length} model(s) done · {elapsed}
        </span>
      </div>
      {runs.length > 0 ? (
        <ul className="cn-run-progress" aria-label="Model progress">
          {runs.map((run) => (
            <ModelProgressRow key={run.id} run={run} now={now} disabled={disabled} lastStop={lastStop} onStop={() => onStopModel(run)} />
          ))}
        </ul>
      ) : null}
    </div>
  );
}
