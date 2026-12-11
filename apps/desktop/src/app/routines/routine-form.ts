import { useQuery } from '@tanstack/react-query'

import { createCronJob, type CronJob, getAutomationBlueprints, updateCronJob } from '@/hermes'
import { useI18n } from '@/i18n'
import { firstRunText, nextFirstRun } from '@/lib/routine-first-run'
import { notify } from '@/store/notifications'

import { createPayload, type DraftError, type RoutineDraft, updatePayload, validateDraft } from './routine-draft'
import { routineTitle } from './routine-model'
import type { RoutineSource } from './routine-source'
import { useRoutinesCopy } from './routines-copy'
import { closeRoutineSheet, refOf, selectRoutine } from './routines-store'

// What the routine sheet and the in-page routine editor do alike around their own layouts.

/** Where each draft error sends focus: the field that has to change. */
const ERROR_FIELD: Record<DraftError, string> = { prompt: 'routine-instruction', schedule: 'routine-frequency' }

export function focusDraftError(error: DraftError): void {
  const field = document.getElementById(ERROR_FIELD[error])

  const control = field?.matches('input, textarea')
    ? field
    : field?.querySelector<HTMLElement>('button, input, textarea')

  control?.focus()
}

/** The ready-made catalog for the agent a new routine is for, read once a template is wanted. */
export function useRoutineTemplates(source: RoutineSource, profile: string, wanted: boolean) {
  return useQuery({
    enabled: wanted && Boolean(profile),
    queryFn: async () => (await getAutomationBlueprints(profile, source.connectionId)).blueprints,
    queryKey: ['cron-blueprints', source.connectionId ?? '', profile]
  })
}

/** Create through the ordinary job path, or update only what changed; null when a switch made the
 *  answer stale. */
export function saveRoutine(job: CronJob | null, draft: RoutineDraft, source: RoutineSource): Promise<CronJob | null> {
  return source.mutate(() =>
    job
      ? updateCronJob(job.id, updatePayload(draft, job), source.scopeFor(job))
      : createCronJob(createPayload(draft), source.createScope(draft.profile))
  )
}

/** "Created", with when the new routine first runs (rev 1406:24302). */
export function useAnnounceCreated(): (saved: CronJob, draft: RoutineDraft) => void {
  const { locale, t } = useI18n()
  const copy = useRoutinesCopy()

  return (saved, draft) => {
    const first = nextFirstRun(draft.pick, Date.now())
    const when = first ? copy.firstRun(firstRunText(first, locale, Date.now())) : ''

    notify({
      kind: 'success',
      message: [routineTitle(saved), when].filter(Boolean).join(' · '),
      title: t.cron.created
    })
  }
}

/** Create a routine where the page shows it: made and open, which says it all (no notice over the page's chat bar). Null when a switch made the answer stale. */
export function useCreateRoutine(source: RoutineSource): (draft: RoutineDraft) => Promise<CronJob | null> {
  return async draft => {
    const saved = await saveRoutine(null, draft, source)

    if (saved) {
      closeRoutineSheet()
      selectRoutine(refOf(saved))
    }

    return saved
  }
}

/** `useCreateRoutine` for a routine asked for in words: its name once made, or why it was not, as an error. */
export function useMakeRoutine(source: RoutineSource): (draft: RoutineDraft) => Promise<string> {
  const create = useCreateRoutine(source)
  const refusal = useDraftRefusal()
  const { t } = useI18n()

  return async draft => {
    refusal(draft)
    const saved = await create(draft)

    if (!saved) {
      throw new Error(t.cron.failedSave)
    }

    return routineTitle(saved)
  }
}

/** Throws what a draft still misses, in the form's own words. */
export function useDraftRefusal(): (draft: RoutineDraft, job?: CronJob) => void {
  const copy = useRoutinesCopy()

  return (draft, job) => {
    const invalid = validateDraft(draft, job)

    if (invalid) {
      throw new Error(invalid === 'prompt' ? copy.instructionRequired : copy.scheduleRequired)
    }
  }
}
