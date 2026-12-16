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

/** Tooltip for a Stop button; stopping the last running model either finalizes or cancels the review. */
function stopHint(isLastActive: boolean, hasResults: boolean): string {
  if (!isLastActive) return 'Stop this model; the others keep running';
  return hasResults ? 'Stopping the last running model ends the review with the results so far' : 'No model has finished yet, so stopping this one cancels the review';
}

function ModelProgressRow({ run, now, disabled, isLastActive, hasResults, onStop }: {
  run: ReviewRunRow;
  now: number;
  disabled: boolean;
  isLastActive: boolean;
  hasResults: boolean;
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
          title={stopHint(isLastActive, hasResults)}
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
            <ModelProgressRow key={run.id} run={run} now={now} disabled={disabled} isLastActive={activeCount === 1} hasResults={done > 0} onStop={() => onStopModel(run)} />
          ))}
        </ul>
      ) : null}
    </div>
  );
}
