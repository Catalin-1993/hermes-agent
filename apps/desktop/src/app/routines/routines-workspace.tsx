import './routines.css'

import { useStore } from '@nanostores/react'
import { useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router'

import { type CronJob, updateCronJob } from '@/hermes'
import { useI18n } from '@/i18n'
import { setCronFocusJobId } from '@/store/cron'
import { notifyError } from '@/store/notifications'
import { usePortalShell } from '@/store/shell-variant'

import { openStoredSession } from '../open-stored-session'
import { CRON_ROUTE } from '../routes'

import { DeletedBanner } from './routine-deleted-banner'
import { RoutineDetail } from './routine-detail'
import {
  neighbourInList,
  routineNameParts,
  routinePaused,
  routinesInPanelOrder,
  routineSpent,
  routineStatus,
  routineTitle,
  withRoutineNameTag
} from './routine-model'
import { describeSchedule } from './routine-schedule'
import { RoutineSheet } from './routine-sheet'
import { type RoutineSource, useRailRoutineSource } from './routine-source'
import { useRoutinesCopy } from './routines-copy'
import {
  type RoutineEntry,
  type RoutineEntryAction,
  RoutinesWorkspaceContext,
  type RoutinesWorkspaceProps
} from './routines-embed'
import {
  $routineSelection,
  closeRoutineSheet,
  openRoutineSheet,
  refOf,
  routineKey,
  sameRoutine,
  selectRoutine
} from './routines-store'
import { useHeldDelete } from './use-held-delete'
import { useListOnNextVisit } from './use-list-on-next-visit'
import { type RoutineActions, useRoutineActions } from './use-routine-actions'

/** The routines for a page that embeds them (routines-embed.tsx). In the classic shell, which
 *  has its own Scheduled jobs page and not this sheet, a routine opens there. */
export function RoutinesWorkspace({ children, hides }: RoutinesWorkspaceProps) {
  const all = useRailRoutineSource()
  const source = useMemo(() => (hides ? { ...all, jobs: all.jobs.filter(job => !hides(job)) } : all), [all, hides])
  const actions = useRoutineActions(source)
  const held = useHeldDelete(source)
  const portal = usePortalShell()
  const navigate = useNavigate()
  const selection = useStore($routineSelection)
  const selected = portal && source.jobs.find(candidate => sameRoutine(candidate, selection))

  // The sheet is store state: leaving the page with one open must not leave it waiting for the next visit.
  useEffect(() => () => closeRoutineSheet(), [])
  useListOnNextVisit()

  const classic = (open: CronJob | null) => {
    setCronFocusJobId(open?.id ?? null)
    void navigate(CRON_ROUTE)
  }

  // Deleting the open routine lands on the next one in the list; deleting another leaves the stage as it is.
  const remove = (gone: CronJob) => {
    if (sameRoutine(gone, $routineSelection.get())) {
      const next = neighbourInList(routinesInPanelOrder(source.jobs), other => sameRoutine(other, refOf(gone)))
      selectRoutine(next ? refOf(next) : null)
    }

    void held.hold(gone)
  }

  const entryOf = useEntry({
    actions,
    edit: target => (portal ? openRoutineSheet({ mode: 'edit', ref: refOf(target) }) : classic(target)),
    open: target => (portal ? selectRoutine(refOf(target)) : classic(target)),
    remove,
    source
  })

  const routines = routinesInPanelOrder(source.jobs).map(entryOf)

  return (
    <RoutinesWorkspaceContext.Provider
      value={{
        close: () => selectRoutine(null),
        create: () => (portal ? openRoutineSheet({ mode: 'create', profile: null }) : classic(null)),
        deletedNotice: <DeletedBanner held={held} />,
        loading: source.loading,
        routines,
        shown: (selected && routines.find(entry => entry.key === routineKey(selected))) || null,
        stage: routine => <RoutineStage actions={actions} routine={routine} source={source} />
      }}
    >
      {children}
      {portal && <RoutineSheet onDelete={remove} source={source} />}
    </RoutinesWorkspaceContext.Provider>
  )
}

interface EntryVerbs {
  actions: RoutineActions
  edit: (job: CronJob) => void
  open: (job: CronJob) => void
  remove: (job: CronJob) => void
  source: RoutineSource
}

/** A routine's row: its words in the app's language and everything its menu can do. */
function useEntry({ actions, edit, open, remove, source }: EntryVerbs): (job: CronJob) => RoutineEntry {
  const { locale, t } = useI18n()
  const copy = useRoutinesCopy()
  const c = t.cron
  const words = { copy, dayName: (day: string) => c.days[day] ?? day, locale }

  const rename = (job: CronJob, label: string) =>
    source
      .mutate(() =>
        updateCronJob(
          job.id,
          { name: withRoutineNameTag(routineNameParts(job.name).tag, label.trim()) },
          source.scopeFor(job)
        )
      )
      .catch((error: unknown) => notifyError(error, c.failedUpdate))

  return job => {
    const live = actions.isLive(job)
    const paused = routinePaused(job)
    const status = routineStatus(job, live)

    const runOrStop: RoutineEntryAction = live
      ? {
          disabled: actions.isStopping(job),
          icon: 'debug-stop',
          id: 'stop',
          label: c.control.stop,
          run: () => void actions.stop(job)
        }
      : {
          disabled: actions.isBusy(job),
          icon: 'play',
          id: 'run',
          label: copy.actions.runNow,
          run: () => void actions.runNow(job)
        }

    // A routine with no runs left has nothing to pause or resume.
    const toggle: RoutineEntryAction[] = routineSpent(job)
      ? []
      : [
          {
            disabled: actions.isBusy(job),
            icon: paused ? 'debug-continue' : 'debug-pause',
            id: 'toggle',
            label: paused ? c.resume : c.pause,
            run: () => void actions.pauseResume(job)
          }
        ]

    return {
      actions: [
        runOrStop,
        ...toggle,
        { icon: 'edit', id: 'edit', label: c.edit, run: () => edit(job) },
        { danger: true, icon: 'trash', id: 'delete', label: copy.actions.delete, run: () => remove(job) }
      ],
      frequency: describeSchedule(job.schedule, words, job.next_run_at),
      key: routineKey(job),
      lastRunAt: job.last_run_at ? Date.parse(job.last_run_at) : null,
      name: routineTitle(job),
      open: () => open(job),
      rename: label => void rename(job, label),
      status,
      statusLabel: copy.status[status]
    }
  }
}

interface RoutineStageProps {
  actions: RoutineActions
  routine: RoutineEntry
  source: RoutineSource
}

function RoutineStage({ actions, routine, source }: RoutineStageProps) {
  const navigate = useNavigate()
  const job = source.jobs.find(candidate => routineKey(candidate) === routine.key)

  return job ? (
    <div className="routines-embed" data-page-surface="">
      <div className="routines-stage page-stage" data-scrolls="">
        <RoutineDetail
          actions={actions}
          embedded
          job={job}
          onOpenSession={(id, owner) => openStoredSession(navigate, id, owner)}
          source={source}
        />
      </div>
    </div>
  ) : null
}
