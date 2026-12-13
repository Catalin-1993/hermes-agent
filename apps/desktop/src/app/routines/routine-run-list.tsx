import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { Codicon } from '@/components/ui/codicon'

import { StatusLabel } from '../redesign/status-label'

import { RUN_TONE } from './routine-model'
import { RUN_LABEL_TONE } from './routine-parts'
import {
  MoreRuns,
  type RoutineRunsProps,
  type RunRowProps,
  RUNS_CAP,
  useRoutineRuns,
  useRunFacts
} from './routine-runs'
import { useRoutinesCopy } from './routines-copy'

/** Run history for a side panel: one row per run, the whole row opening its chat. */
export function RoutineRunList(props: RoutineRunsProps) {
  const copy = useRoutinesCopy()
  const { list, loadingMore, loadMore, more, pending, starting } = useRoutineRuns(props)

  if (pending) {
    return null
  }

  if (!list.length && !starting) {
    return (
      <div className="routines-run-list-empty">
        <Codicon aria-hidden name="history" size="1.5rem" />
        <p>{copy.noRuns}</p>
      </div>
    )
  }

  return (
    <div aria-label={copy.runs} className="routines-run-list" role="list">
      {starting && (
        <div className="routines-run-item" role="listitem">
          <span className="routines-run-item-text">
            <span>{copy.startingRun}</span>
          </span>
          <StatusLabel tone={RUN_LABEL_TONE[RUN_TONE.running]}>{copy.runChips.running}</StatusLabel>
        </div>
      )}
      {list.map(run => (
        <RunItem job={props.job} key={run.id} onOpenSession={props.onOpenSession} run={run} />
      ))}
      {more && <MoreRuns loading={loadingMore} onReach={loadMore} />}
      {!more && list.length >= RUNS_CAP && <p className="routines-runs-note">{copy.newestRuns(RUNS_CAP)}</p>}
    </div>
  )
}

function RunItem(props: RunRowProps) {
  const copy = useRoutinesCopy()
  const [showReason, setShowReason] = useState(false)
  const { chip, duration, failed, open, reason, when } = useRunFacts(props)
  const act = open ?? (reason ? () => setShowReason(!showReason) : null)

  const body = (
    <>
      <span className="routines-run-item-text">
        <span>{when}</span>
        {duration && <span className="routines-run-item-meta">{duration}</span>}
      </span>
      {chip && <StatusLabel tone={RUN_LABEL_TONE[RUN_TONE[chip]]}>{copy.runChips[chip]}</StatusLabel>}
      {act && <Codicon aria-hidden name={open ? 'chevron-right' : 'chevron-down'} size="0.8125rem" />}
    </>
  )

  return (
    <div role="listitem">
      {act ? (
        <Button
          aria-expanded={open ? undefined : showReason}
          aria-label={`${when} · ${failed ? copy.actions.viewError : copy.actions.view}`}
          className="routines-run-item"
          onClick={act}
          type="button"
          variant="ghost"
        >
          {body}
        </Button>
      ) : (
        <div className="routines-run-item">{body}</div>
      )}
      {showReason && reason && <p className="routines-run-item-reason">{reason}</p>}
    </div>
  )
}
