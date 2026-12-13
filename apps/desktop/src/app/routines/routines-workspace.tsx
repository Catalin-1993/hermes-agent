import './routines.css'

import { useStore } from '@nanostores/react'
import { useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router'

import type { CronJob } from '@/hermes'
import { useI18n } from '@/i18n'
import { queryClient } from '@/lib/query-client'
import { setCronFocusJobId } from '@/store/cron'
import { $activeGatewayProfile } from '@/store/profile'
import { usePortalShell } from '@/store/shell-variant'

import { openStoredSession, type SessionOwner } from '../open-stored-session'
import { CRON_ROUTE } from '../routes'

import { DeletedBanner } from './routine-deleted-banner'
import { blankDraft, draftWithRequest } from './routine-draft'
import { NewRoutineEditor, OpenRoutineEditor } from './routine-editor'
import { deliveryPlacesQuery } from './routine-fields'
import { useMakeRoutine } from './routine-form'
import {
  neighbourInList,
  offeredPlaces,
  routinePaused,
  routinesInPanelOrder,
  routineSpent,
  routineStatus,
  routineTitle
} from './routine-model'
import { describeSchedule } from './routine-schedule'
import { type RoutineSource, useRailRoutineSource } from './routine-source'
import { useRoutinesCopy } from './routines-copy'
import {
  type RoutineEntry,
  type RoutineEntryAction,
  RoutinesWorkspaceContext,
  type RoutinesWorkspaceProps,
  type RoutinesWorkspaceValue
} from './routines-embed'
import {
  $routineSelection,
  $routineSheet,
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
 *  has its own Scheduled jobs page, a routine opens there. */
export function RoutinesWorkspace({ children, hides }: RoutinesWorkspaceProps) {
  const all = useRailRoutineSource()
  const source = useMemo(() => (hides ? { ...all, jobs: all.jobs.filter(job => !hides(job)) } : all), [all, hides])
  const actions = useRoutineActions(source)
  const held = useHeldDelete(source)
  const portal = usePortalShell()
  const navigate = useNavigate()
  const selection = useStore($routineSelection)
  const creating = useStore($routineSheet)
  const activeProfile = useStore($activeGatewayProfile)
  const homeProfile = activeProfile || 'default'
  const make = useMakeRoutine(source)
  const selected = portal && source.jobs.find(candidate => sameRoutine(candidate, selection))

  // The new routine is store state: leaving the page with one open must not leave it waiting for the next visit.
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
    open: target => {
      if (portal) {
        closeRoutineSheet()
        selectRoutine(refOf(target))
      } else {
        classic(target)
      }
    },
    remove,
    source
  })

  const routines = routinesInPanelOrder(source.jobs).map(entryOf)
  const openSession = (id: string, owner?: SessionOwner) => openStoredSession(navigate, id, owner)

  const editor: RoutinesWorkspaceValue['editor'] = (routine, render) => {
    if (!routine) {
      const profile = (creating.mode === 'create' && creating.profile) || homeProfile

      return <NewRoutineEditor profile={profile} render={render} source={source} />
    }

    const job = source.jobs.find(candidate => routineKey(candidate) === routine.key)

    return job ? (
      <OpenRoutineEditor
        actions={actions}
        job={job}
        key={routine.key}
        onOpenSession={openSession}
        render={render}
        source={source}
      />
    ) : null
  }

  return (
    <RoutinesWorkspaceContext.Provider
      value={{
        add: request => make(draftWithRequest(blankDraft(homeProfile), request)),
        close: () => {
          closeRoutineSheet()
          selectRoutine(null)
        },
        create: () => (portal ? openRoutineSheet({ mode: 'create', profile: null }) : classic(null)),
        creating: portal && creating.mode === 'create',
        deletedNotice: <DeletedBanner held={held} />,
        editor,
        loading: source.loading,
        places: async agent => {
          const profile = agent || homeProfile
          const targets = await queryClient.fetchQuery(deliveryPlacesQuery(source, profile))

          return offeredPlaces(targets, profile)
            .filter(target => target.home_target_set || target.id.startsWith('bot-chat'))
            .map(({ id, name }) => ({ id, name }))
        },
        routines,
        shown: (selected && routines.find(entry => entry.key === routineKey(selected))) || null
      }}
    >
      {children}
    </RoutinesWorkspaceContext.Provider>
  )
}

interface EntryVerbs {
  actions: RoutineActions
  open: (job: CronJob) => void
  remove: (job: CronJob) => void
  source: RoutineSource
}

/** A routine's row: its words in the app's language and everything its menu can do. */
function useEntry({ actions, open, remove, source }: EntryVerbs): (job: CronJob) => RoutineEntry {
  const { locale, t } = useI18n()
  const copy = useRoutinesCopy()
  const c = t.cron
  const words = { copy, dayName: (day: string) => c.days[day] ?? day, locale }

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
        { icon: 'edit', id: 'edit', label: c.edit, run: () => open(job) },
        { danger: true, icon: 'trash', id: 'delete', label: copy.actions.delete, run: () => remove(job) }
      ],
      frequency: describeSchedule(job.schedule, words, job.next_run_at),
      key: routineKey(job),
      lastRunAt: job.last_run_at ? Date.parse(job.last_run_at) : null,
      name: routineTitle(job),
      open: () => open(job),
      status,
      statusLabel: copy.status[status]
    }
  }
}
