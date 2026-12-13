import { useStore } from '@nanostores/react'
import { useRef, useState } from 'react'

import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  useSheetExitPayload
} from '@/components/ui/sheet'
import type { AutomationBlueprint, CronJob } from '@/hermes'
import { useI18n } from '@/i18n'
import { $interfaceMode } from '@/store/interface-mode'
import { notify, notifyError } from '@/store/notifications'
import { $activeGatewayProfile } from '@/store/profile'

import { jobIsScriptOnly } from '../cron/cron-job-model'

import {
  blankDraft,
  type DraftError,
  draftFromJob,
  draftFromTemplate,
  type RoutineDraft,
  validateDraft
} from './routine-draft'
import { DeliveryField, ScheduleField } from './routine-fields'
import { focusDraftError, saveRoutine, useAnnounceCreated, useRoutineTemplates } from './routine-form'
import { routineTitle } from './routine-model'
import {
  AdvancedFields,
  AgentField,
  ConversationField,
  type StartFrom,
  StartFromField,
  useHasAgentChoice
} from './routine-sheet-fields'
import { ROUTINE_FORM_ID, RoutineSheetFooter } from './routine-sheet-footer'
import type { RoutineSource } from './routine-source'
import { RoutineTemplates } from './routine-templates'
import { InstructionField, NameField } from './routine-text-fields'
import { useRoutinesCopy } from './routines-copy'
import {
  $routineSheet,
  closeRoutineSheet,
  refOf,
  sameRoutine,
  selectRoutine,
  type RoutineSheet as SheetState
} from './routines-store'

interface RoutineSheetProps {
  source: RoutineSource
  /** Delete was confirmed in the edit sheet's footer: the page holds it, with Undo. */
  onDelete: (job: CronJob) => void
}

interface ActiveRoutineSheet {
  job: CronJob | null
  key: string
  sheet: SheetState
}

/** The one place a routine is created or changed (rev 1394:21355): a sheet from the stage's end, full
 *  width on compact. Esc, the scrim, × and Cancel close it; focus returns to what opened it. */
export function RoutineSheet({ onDelete, source }: RoutineSheetProps) {
  const sheet = useStore($routineSheet)
  const editing = sheet.mode === 'edit' ? (source.jobs.find(job => sameRoutine(job, sheet.ref)) ?? null) : null
  // An edit whose routine left the list (deleted elsewhere) has nothing to show.
  const open = sheet.mode === 'create' || editing !== null
  // Opened by a store write, not a Radix trigger: remember what had focus so closing returns there.
  const opener = useRef<HTMLElement | null>(null)
  const liveKey = editing ? `edit:${editing.id}` : sheet.mode === 'create' ? `create:${sheet.profile ?? ''}` : null
  const { payload: active, release } = useSheetExitPayload<ActiveRoutineSheet>(
    open && liveKey ? { job: editing, key: liveKey, sheet } : null
  )

  return (
    <Sheet onOpenChange={next => !next && closeRoutineSheet()} open={open}>
      <SheetContent
        className="routines-sheet"
        // The page's control language (buttons, fields, selects) applies inside the sheet too.
        data-page-surface=""
        onCloseAutoFocus={event => {
          if (opener.current?.isConnected) {
            event.preventDefault()
            opener.current.focus({ preventScroll: true })
          }

          opener.current = null
        }}
        onExitComplete={release}
        onOpenAutoFocus={() => {
          opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
        }}
        side="right"
      >
        {active && (
          <RoutineSheetBody
            job={active.job}
            key={active.key}
            onDelete={onDelete}
            sheet={active.sheet}
            source={source}
          />
        )}
      </SheetContent>
    </Sheet>
  )
}

interface BodyProps {
  sheet: SheetState
  job: CronJob | null
  source: RoutineSource
  onDelete: (job: CronJob) => void
}

function initialDraft(sheet: SheetState, job: CronJob | null, fallbackProfile: string): RoutineDraft {
  if (job) {
    return draftFromJob(job)
  }

  return blankDraft((sheet.mode === 'create' && sheet.profile) || fallbackProfile || 'default')
}

function RoutineSheetBody({ job, onDelete, sheet, source }: BodyProps) {
  const { t } = useI18n()
  const copy = useRoutinesCopy()
  const announceCreated = useAnnounceCreated()
  const activeProfile = useStore($activeGatewayProfile)
  const developer = useStore($interfaceMode) === 'advanced'
  const agentChoice = useHasAgentChoice()
  const [draft, setDraft] = useState(() => initialDraft(sheet, job, activeProfile))
  const [start, setStart] = useState<null | StartFrom>(null)
  const [template, setTemplate] = useState<AutomationBlueprint | null>(null)
  const [error, setError] = useState<DraftError | null>(null)
  const [saving, setSaving] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const templates = useRoutineTemplates(source, draft.profile, !job && start === 'template')
  const set = (patch: Partial<RoutineDraft>) => setDraft(current => ({ ...current, ...patch }))
  const choosing = !job && start === 'template' && !template
  const showFields = Boolean(job) || start === 'blank' || Boolean(template)

  const pickStart = (next: StartFrom) => {
    setStart(next)
    setTemplate(null)

    if (next === 'blank') {
      set({ skills: [] })
    }
  }

  const pickTemplate = (picked: AutomationBlueprint) => {
    setTemplate(picked)
    setDraft(current => draftFromTemplate(picked, current))
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    const invalid = validateDraft(draft, job ?? undefined)
    setError(invalid)

    if (invalid) {
      focusDraftError(invalid)

      return
    }

    setSaving(true)

    try {
      const saved = await saveRoutine(job, draft, source)

      if (saved) {
        if (job) {
          notify({ kind: 'success', message: routineTitle(saved), title: t.cron.updated })
        } else {
          announceCreated(saved, draft)
        }

        closeRoutineSheet()
        selectRoutine(refOf(saved))
      }
    } catch (err) {
      notifyError(err, t.cron.failedSave)
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <div className="routines-sheet-scroll" data-sheet-scroll="">
        <SheetHeader className="routines-sheet-header">
          <SheetTitle>{job ? copy.editTitle(routineTitle(job)) : copy.createTitle}</SheetTitle>
          <SheetDescription className="sr-only">{job ? routineTitle(job) : copy.emptyDescription}</SheetDescription>
        </SheetHeader>
        <form className="routines-form" id={ROUTINE_FORM_ID} noValidate onSubmit={submit}>
          {agentChoice && (
            <AgentField locked={Boolean(job)} onChange={profile => set({ profile })} profile={draft.profile} />
          )}
          {!job && <StartFromField onChange={pickStart} value={start} />}
          {choosing && (
            <RoutineTemplates
              failed={templates.isError}
              loading={templates.isPending}
              onPick={pickTemplate}
              onRetry={() => void templates.refetch()}
              templates={templates.data ?? []}
            />
          )}
          {template && (
            <p className="routines-field-note">
              {copy.fromTemplate(template.title)}{' '}
              <Button onClick={() => setTemplate(null)} size="inline" type="button" variant="textStrong">
                {copy.actions.change}
              </Button>
            </p>
          )}
          {showFields && (
            <RoutineFields
              developer={developer}
              draft={draft}
              error={error}
              job={job}
              set={patch => {
                set(patch)
                setError(null)
              }}
              source={source}
            />
          )}
        </form>
      </div>
      <RoutineSheetFooter
        confirmingDelete={confirmingDelete}
        draft={draft}
        job={job}
        onConfirmDelete={setConfirmingDelete}
        onDelete={() => {
          if (job) {
            closeRoutineSheet()
            onDelete(job)
          }
        }}
        ready={showFields}
        saving={saving}
        source={source}
      />
    </>
  )
}

interface FieldsProps {
  draft: RoutineDraft
  set: (patch: Partial<RoutineDraft>) => void
  error: DraftError | null
  job: CronJob | null
  source: RoutineSource
  developer: boolean
}

/** Name, instruction, frequency, where results go, and Advanced. */
function RoutineFields({ developer, draft, error, job, set, source }: FieldsProps) {
  const scriptOnly = job ? jobIsScriptOnly(job) : false

  return (
    <>
      <NameField onChange={name => set({ name })} value={draft.name} />
      <InstructionField
        invalid={error === 'prompt'}
        onChange={prompt => set({ prompt })}
        scriptOnly={scriptOnly}
        value={draft.prompt}
      />
      <ScheduleField invalid={error === 'schedule'} onChange={pick => set({ pick })} pick={draft.pick} />
      {!scriptOnly && <ConversationField onChange={conversation => set({ conversation })} value={draft.conversation} />}
      <DeliveryField
        onChange={deliver => set({ deliver })}
        profile={draft.profile}
        source={source}
        value={draft.deliver}
      />
      <AdvancedFields
        draft={draft}
        routineId={developer && job ? job.id : undefined}
        scriptOnly={scriptOnly}
        set={set}
      />
    </>
  )
}
