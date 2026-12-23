import { useStore } from '@nanostores/react'
import { type ReactNode, useState } from 'react'

import { Button } from '@/components/ui/button'
import { type AutomationBlueprint, type CronJob } from '@/hermes'
import { useI18n } from '@/i18n'
import { useRootAttribute } from '@/lib/root-attribute'
import { firstRunText, nextFirstRun } from '@/lib/routine-first-run'
import { useToastFloor } from '@/lib/toast-floor'
import { useAgentLabel } from '@/store/agent-label'
import { $interfaceMode } from '@/store/interface-mode'
import { notifyError } from '@/store/notifications'

import { startSimplifiedAgentSession } from '../chat/sidebar/simplified-new-session-model'
import { jobIsScriptOnly } from '../cron/cron-job-model'
import type { SessionOwner } from '../open-stored-session'

import { KeptConversation, useDeliveryLabel } from './routine-detail'
import {
  blankDraft,
  type DraftError,
  draftFromTemplate,
  draftWithRequest,
  requestFromDraft,
  type RoutineDraft,
  validateDraft
} from './routine-draft'
import { DeliveryField, ScheduleField } from './routine-fields'
import { focusDraftError, useCreateRoutine, useDraftRefusal, useMakeRoutine, useRoutineTemplates } from './routine-form'
import {
  deliveryTargets,
  routineConversation,
  routineNameParts,
  routinePaused,
  routineStatus,
  routineTitle,
  withRoutineNameTag
} from './routine-model'
import { RoutineBanner, StatusChip } from './routine-parts'
import { RoutineRunList } from './routine-run-list'
import { capitalized, describePick, formatMoment } from './routine-schedule'
import { AdvancedFields, AgentField, ConversationField, useHasAgentChoice } from './routine-sheet-fields'
import { seedChatDraft } from './routine-sheet-footer'
import type { RoutineSource } from './routine-source'
import { RoutineTemplates } from './routine-templates'
import { InstructionField, NameField } from './routine-text-fields'
import { useRoutinesCopy } from './routines-copy'
import type { RoutineEditorView, RoutineStep } from './routines-embed'
import { closeRoutineSheet } from './routines-store'
import type { RoutineActions } from './use-routine-actions'
import { useRoutineAutosave } from './use-routine-autosave'

// A routine created or changed inside the page that shows it (routines-embed.tsx): the same fields as the
// routine sheet, handed over in the parts the page's own side panel is made of.

type Render = (view: RoutineEditorView) => ReactNode

/** The panel's scale for the app's fields (routines.css). */
function Inspector({ children, onLeave }: { children: ReactNode; onLeave?: () => void }) {
  return (
    <div className="routines-inspector" onBlur={onLeave}>
      {children}
    </div>
  )
}

interface PartsInput {
  draft: RoutineDraft
  error: DraftError | null
  job: CronJob | null
  /** A field was left: what it holds is final. */
  onLeave?: () => void
  onOpenSession: (sessionId: string, owner?: SessionOwner) => void
  set: (patch: Partial<RoutineDraft>) => void
  source: RoutineSource
}

/** When it runs next, in words; '' while nothing is picked for a new one. */
function useNextRun(job: CronJob | null, pick: RoutineDraft['pick']): string {
  const { locale } = useI18n()
  const copy = useRoutinesCopy()

  if (!job) {
    const first = nextFirstRun(pick, Date.now())
    const when = first ? firstRunText(first, locale, Date.now()) : ''

    return when && (first?.style === 'once' ? copy.runsOnce(when) : copy.firstRun(when))
  }

  if (routinePaused(job)) {
    return copy.status.paused
  }

  return job.next_run_at ? `${copy.nextRunLabel}: ${formatMoment(job.next_run_at, locale)}` : copy.notScheduled
}

/** The three steps that sum the form up: when it runs, what is done, where it goes. */
function useRoutineSteps(draft: RoutineDraft, nextRun: string, scriptOnly: boolean): RoutineStep[] {
  const { locale, t } = useI18n()
  const copy = useRoutinesCopy()
  const agentLabel = useAgentLabel()
  const deliveryLabel = useDeliveryLabel()
  const words = { copy, dayName: (day: string) => t.cron.days[day] ?? day, locale }
  const frequency = draft.pick ? describePick(draft.pick, words) : null
  const prompt = draft.prompt.trim()
  const kept = draft.conversation === 'same'
  const places = deliveryLabel({ deliver: draft.deliver, id: '', profile: draft.profile } as CronJob)

  return [
    {
      detail: nextRun,
      id: 'when',
      missing: !frequency,
      title: frequency ?? copy.selectFrequency
    },
    {
      detail: prompt || (scriptOnly ? copy.scriptRoutine : copy.instructionRequired),
      id: 'task',
      missing: !prompt && !scriptOnly,
      title: agentLabel(draft.profile)
    },
    {
      // With a conversation of its own, "kept in Runs only" would be untrue: it names the other places, if any.
      detail: kept && !deliveryTargets(draft.deliver).length ? copy.conversation.sameHint : places,
      id: 'results',
      missing: false,
      title: kept ? copy.conversation.same : copy.conversation.new
    }
  ]
}

/** The form's sections, with the steps that sum them up. */
function useRoutineParts({ draft, error, job, onLeave, onOpenSession, set, source }: PartsInput) {
  const { locale } = useI18n()
  const agentChoice = useHasAgentChoice()
  const developer = useStore($interfaceMode) === 'advanced'
  const scriptOnly = job ? jobIsScriptOnly(job) : false
  const nextRun = useNextRun(job, draft.pick)
  const steps = useRoutineSteps(draft, nextRun, scriptOnly)

  const sections: RoutineEditorView['sections'] = {
    about: (
      <Inspector onLeave={onLeave}>
        <NameField onChange={name => set({ name })} value={draft.name} />
      </Inspector>
    ),
    advanced: (
      <Inspector onLeave={onLeave}>
        <AdvancedFields
          draft={draft}
          routineId={developer && job ? job.id : undefined}
          scriptOnly={scriptOnly}
          set={set}
        />
      </Inspector>
    ),
    results: (
      <Inspector onLeave={onLeave}>
        {!scriptOnly && (
          <ConversationField onChange={conversation => set({ conversation })} value={draft.conversation} />
        )}
        {job && draft.conversation === 'same' && routineConversation(job.deliver) === 'same' && (
          <KeptConversation job={job} onOpenSession={onOpenSession} source={source} />
        )}
        <DeliveryField
          onChange={deliver => set({ deliver })}
          profile={draft.profile}
          source={source}
          value={draft.deliver}
        />
      </Inspector>
    ),
    task: (
      <Inspector onLeave={onLeave}>
        {agentChoice && (
          <AgentField locked={Boolean(job)} onChange={profile => set({ profile })} profile={draft.profile} />
        )}
        <InstructionField
          invalid={error === 'prompt'}
          onChange={prompt => set({ prompt })}
          scriptOnly={scriptOnly}
          value={draft.prompt}
        />
      </Inspector>
    ),
    when: (
      <Inspector onLeave={onLeave}>
        <ScheduleField invalid={error === 'schedule'} onChange={pick => set({ pick })} pick={draft.pick} />
        {nextRun && <p className="routines-field-note">{capitalized(nextRun, locale)}</p>}
      </Inspector>
    )
  }

  return { sections, steps }
}

interface OpenRoutineProps {
  actions: RoutineActions
  job: CronJob
  onOpenSession: (sessionId: string, owner?: SessionOwner) => void
  render: Render
  source: RoutineSource
}

/** An existing routine, its changes saved as they are made. */
export function OpenRoutineEditor({ actions, job, onOpenSession, render, source }: OpenRoutineProps) {
  const { draft, error, flush, saveState, set } = useRoutineAutosave(job, source)
  const parts = useRoutineParts({ draft, error, job, onLeave: () => void flush(), onOpenSession, set, source })
  const { t } = useI18n()
  const refusal = useDraftRefusal()
  const live = actions.isLive(job)
  const status = routineStatus(job, live)

  return render({
    ...parts,
    apply: async request => {
      // The agent a routine belongs to is settled when it is made.
      const next = { ...draftWithRequest(draft, request), profile: draft.profile }
      refusal(next, job)
      set(next)

      if (!(await flush())) {
        throw new Error(t.cron.failedSave)
      }

      return routineTitle({ ...job, name: next.name })
    },
    creating: false,
    flush,
    footer: null,
    name: routineTitle({ ...job, name: draft.name }),
    problem: (
      <div className="routines-inspector">
        <RoutineBanner busy={actions.isBusy(job) || live} job={job} onRetry={() => void actions.runNow(job)} />
      </div>
    ),
    rename: label => {
      set({ name: withRoutineNameTag(routineNameParts(job.name).tag, label.trim()) })
      void flush()
    },
    request: requestFromDraft(draft),
    runs: (
      <div className="routines-inspector">
        <RoutineRunList job={job} live={live} onOpenSession={onOpenSession} source={source} />
      </div>
    ),
    saveState,
    starters: [],
    status: <StatusChip status={status} />,
    templates: null
  })
}

interface NewRoutineProps {
  /** The agent a new routine starts on. */
  profile: string
  render: Render
  source: RoutineSource
}

/** A routine being set up: blank, or filled from a template, made when Create is pressed. */
export function NewRoutineEditor({ profile, render, source }: NewRoutineProps) {
  const { t } = useI18n()
  const copy = useRoutinesCopy()
  const createRoutine = useCreateRoutine(source)
  const makeRoutine = useMakeRoutine(source)
  const [draft, setDraft] = useState(() => blankDraft(profile))
  const [error, setError] = useState<DraftError | null>(null)
  const [saving, setSaving] = useState(false)
  const [choosing, setChoosing] = useState(false)
  const [template, setTemplate] = useState<AutomationBlueprint | null>(null)
  const templates = useRoutineTemplates(source, draft.profile, choosing)

  const set = (patch: Partial<RoutineDraft>) => {
    setDraft(current => ({ ...current, ...patch }))
    setError(null)
  }

  const parts = useRoutineParts({ draft, error, job: null, onOpenSession: () => undefined, set, source })

  const create = async () => {
    const invalid = validateDraft(draft)
    setError(invalid)

    if (invalid) {
      setChoosing(false)
      // The fields are back on screen on the next frame when the templates stood in their place.
      requestAnimationFrame(() => focusDraftError(invalid))

      return
    }

    setSaving(true)

    try {
      await createRoutine(draft)
    } catch (failure) {
      notifyError(failure, t.cron.failedSave)
    } finally {
      setSaving(false)
    }
  }

  return render({
    ...parts,
    apply: request => {
      const next = draftWithRequest(draft, request)
      // Not made after all (the server refused it): what was asked for waits in the form.
      setDraft(next)

      return makeRoutine(next)
    },
    creating: true,
    flush: async () => true,
    footer: <CreateBar onCreate={() => void create()} saving={saving} />,
    name: draft.name.trim(),
    problem: null,
    rename: name => set({ name }),
    request: requestFromDraft(draft),
    runs: null,
    saveState: 'idle',
    starters: [
      {
        active: choosing,
        icon: 'folder-library',
        id: 'template',
        label: template?.title ?? copy.template,
        run: () => setChoosing(!choosing)
      },
      {
        active: false,
        icon: 'comment-discussion',
        id: 'chat',
        label: copy.createInChat,
        run: () => {
          closeRoutineSheet()
          startSimplifiedAgentSession({ connectionId: source.connectionId, profile: draft.profile })
          seedChatDraft(copy.askInChatPrompt)
        }
      }
    ],
    status: null,
    templates: choosing ? (
      <Inspector>
        <RoutineTemplates
          failed={templates.isError}
          loading={templates.isPending}
          onPick={picked => {
            setTemplate(picked)
            setDraft(current => draftFromTemplate(picked, current))
            setError(null)
            setChoosing(false)
          }}
          onRetry={() => void templates.refetch()}
          templates={templates.data ?? []}
        />
      </Inspector>
    ) : null
  })
}

/** Cancel and Create at the panel's foot; toasts rest above it. */
function CreateBar({ onCreate, saving }: { onCreate: () => void; saving: boolean }) {
  const { t } = useI18n()
  const floor = useToastFloor<HTMLDivElement>()

  useRootAttribute('data-corner-actions', true)

  return (
    <div className="routines-create-bar" ref={floor}>
      <Button disabled={saving} onClick={closeRoutineSheet} type="button" variant="ghost">
        {t.common.cancel}
      </Button>
      <Button loading={saving} onClick={onCreate} type="button">
        {t.cron.createAction}
      </Button>
    </div>
  )
}
