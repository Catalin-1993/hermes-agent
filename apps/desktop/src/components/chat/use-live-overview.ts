import { useStore } from '@nanostores/react'
import { useMemo } from 'react'

import { nextRunOverdueMs } from '@/app/cron/job-state'
import { routinePaused } from '@/app/routines/routine-model'
import type { SessionInfo } from '@/hermes'
import { $cronJobs } from '@/store/cron'
import { $cronSessions, $messagingSessions, $sessions } from '@/store/session'
import {
  $sessionDotStateById,
  type SessionDotState,
  sessionStatusBucket,
  sessionStatusRank
} from '@/store/session-dot-state'
import type { CronJob } from '@/types/cron'

export interface LiveChat {
  session: SessionInfo
  state: SessionDotState
}

/** Every chat with something to say right now, loudest first: waiting on you, at work, finished and not yet read. */
export function liveChats(
  sessions: readonly SessionInfo[],
  states: Readonly<Record<string, SessionDotState>>
): LiveChat[] {
  const seen = new Set<string>()

  return sessions
    .flatMap(session => {
      const state = states[session.id]
      const bucket = state && sessionStatusBucket(state)

      if (!state || bucket === 'idle' || bucket === 'draft' || seen.has(session.id)) {
        return []
      }

      seen.add(session.id)

      return [{ session, state }]
    })
    .sort((a, b) => sessionStatusRank(a.state) - sessionStatusRank(b.state))
}

/** The scheduled job that runs next. A slot long past belongs to a stopped scheduler, so it is never "next". */
export function nextScheduled(jobs: readonly CronJob[], now = Date.now()): CronJob | undefined {
  return jobs
    .filter(
      job =>
        !routinePaused(job) && !Number.isNaN(Date.parse(job.next_run_at ?? '')) && nextRunOverdueMs(job, now) === null
    )
    .sort((a, b) => Date.parse(a.next_run_at!) - Date.parse(b.next_run_at!))[0]
}

/** What Brain is doing, from the stores the sidebar already keeps live: nothing here polls or asks the backend. */
export function useLiveOverview(): { chats: LiveChat[]; next?: CronJob } {
  const sessions = useStore($sessions)
  const messaging = useStore($messagingSessions)
  const scheduled = useStore($cronSessions)
  const states = useStore($sessionDotStateById)
  const jobs = useStore($cronJobs)

  const chats = useMemo(
    () => liveChats([...sessions, ...messaging, ...scheduled], states),
    [messaging, scheduled, sessions, states]
  )

  return { chats, next: useMemo(() => nextScheduled(jobs), [jobs]) }
}
