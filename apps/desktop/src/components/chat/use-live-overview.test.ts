import { describe, expect, it } from 'vitest'

import type { SessionInfo } from '@/hermes'
import type { CronJob } from '@/types/cron'

import { liveChats, nextScheduled } from './use-live-overview'

const chat = (id: string) => ({ id }) as SessionInfo

describe('liveChats', () => {
  it('lists only chats with something to say, the one waiting on you first, each once', () => {
    const chats = liveChats([chat('read'), chat('work'), chat('idle'), chat('ask'), chat('work')], {
      ask: 'needs-input',
      idle: 'idle',
      read: 'unread',
      work: 'background'
    })

    expect(chats.map(entry => entry.session.id)).toEqual(['ask', 'work', 'read'])
  })
})

describe('nextScheduled', () => {
  const now = Date.parse('2026-12-20T08:00:00Z')

  const job = (id: string, next_run_at: null | string, rest: Partial<CronJob> = {}) =>
    ({ enabled: true, id, next_run_at, ...rest }) as CronJob

  it('takes the soonest run still ahead, never a paused job or a slot a stopped scheduler left behind', () => {
    const jobs = [
      job('later', '2026-12-20T18:00:00Z'),
      job('stale', '2026-12-18T08:00:00Z'),
      job('paused', '2026-12-20T08:10:00Z', { enabled: false, state: 'paused' }),
      job('never', null),
      job('soon', '2026-12-20T09:00:00Z')
    ]

    expect(nextScheduled(jobs, now)?.id).toBe('soon')
    expect(nextScheduled([], now)).toBeUndefined()
  })
})
