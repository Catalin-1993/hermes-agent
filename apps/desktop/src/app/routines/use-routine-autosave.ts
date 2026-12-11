import { useCallback, useEffect, useRef, useState } from 'react'

import type { CronJob } from '@/hermes'
import { useI18n } from '@/i18n'
import { notifyError } from '@/store/notifications'

import { type DraftError, draftFromJob, type RoutineDraft, validateDraft } from './routine-draft'
import { saveRoutine } from './routine-form'
import type { RoutineSource } from './routine-source'

const SAVE_DELAY_MS = 800

export type RoutineSaveState = 'failed' | 'idle' | 'saved' | 'saving'

/** What a person can edit of a routine, as one comparable value (its run bookkeeping is not in it). */
const editable = (job: CronJob) => JSON.stringify(draftFromJob(job, 0))

export interface RoutineAutosave {
  draft: RoutineDraft
  error: DraftError | null
  /** Save what is waiting now: a field lost focus, or the routine is about to run. False when it was not saved. */
  flush: () => Promise<boolean>
  saveState: RoutineSaveState
  set: (patch: Partial<RoutineDraft>) => void
}

/** An open routine while it is edited in place: the draft is this window's, saved shortly after the last
 *  change and at once when the routine closes. A save's answer never replaces the draft, so it cannot undo
 *  a later keystroke; a change made elsewhere is taken in while nothing here waits to be saved. */
export function useRoutineAutosave(job: CronJob, source: RoutineSource): RoutineAutosave {
  const { t } = useI18n()
  const [draft, setDraft] = useState(() => draftFromJob(job))
  const [error, setError] = useState<DraftError | null>(null)
  const [saveState, setSaveState] = useState<RoutineSaveState>('idle')

  const work = useRef({
    /** The routine as last read or saved: an update sends only what differs from it. */
    base: job,
    draft,
    pending: false,
    saving: null as null | Promise<boolean>,
    seen: editable(job),
    timer: undefined as number | undefined
  }).current

  const latest = useRef({ failed: t.cron.failedSave, source })
  latest.current = { failed: t.cron.failedSave, source }

  const flush = useCallback(async () => {
    window.clearTimeout(work.timer)
    await work.saving

    if (!work.pending) {
      return true
    }

    const invalid = validateDraft(work.draft, work.base)

    if (invalid) {
      setError(invalid)
      setSaveState('failed')

      return false
    }

    work.pending = false
    setSaveState('saving')

    work.saving = saveRoutine(work.base, work.draft, latest.current.source)
      .then(saved => {
        if (saved) {
          work.base = saved
          work.seen = editable(saved)
        }

        setSaveState(work.pending ? 'saving' : 'saved')

        return true
      })
      .catch((failure: unknown) => {
        setSaveState('failed')
        notifyError(failure, latest.current.failed, { id: 'routine-autosave' })

        return false
      })
      .finally(() => {
        work.saving = null
      })

    return work.saving
  }, [work])

  useEffect(() => {
    const next = editable(job)
    work.base = job

    if (next === work.seen) {
      return
    }

    work.seen = next

    if (!work.pending && !work.saving) {
      work.draft = draftFromJob(job)
      setDraft(work.draft)
    }
  }, [job, work])

  useEffect(() => () => void flush(), [flush])

  const set = useCallback(
    (patch: Partial<RoutineDraft>) => {
      work.draft = { ...work.draft, ...patch }
      work.pending = true
      setDraft(work.draft)
      setError(null)
      setSaveState('saving')
      window.clearTimeout(work.timer)

      // A schedule typed in words means something else halfway ("every 2 h" of "every 2 hours"), so it
      // waits for the field to be left.
      if (patch.pick?.frequency !== 'custom') {
        work.timer = window.setTimeout(() => void flush(), SAVE_DELAY_MS)
      }
    },
    [flush, work]
  )

  return { draft, error, flush, saveState, set }
}
