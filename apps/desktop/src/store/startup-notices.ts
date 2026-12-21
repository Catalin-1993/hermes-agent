import { computed } from 'nanostores'

import { Codecs, persistentAtom } from '@/lib/persisted'

import type { NotificationKind } from './notifications'

/**
 * What the agent has to say about the installation (a plugin that could not update itself, a migration's outcome, a
 * disk running full), listed in Brain's bell. The backend hands these to the next chat someone opens, once per agent,
 * so the same line arrives from every agent in turn: its key is made from its text, and one key is one row however
 * often it comes.
 */
export interface StartupNotice {
  at: number
  /** What to do about it, and why. */
  body: string
  /** When the person put it away. Kept a while, so the next agent repeating the line does not bring it back. */
  clearedAt?: number
  /** It tells of a crash: its row offers the logs and where to get help. */
  crash?: boolean
  /** What to do if it keeps happening, folded under the row's text. */
  detail?: string
  id: string
  kind: NotificationKind
  title: string
}

/** The keys the backend gives them: agent/status_output.py `_emit_startup_warning`, hermes_cli/prune_advisor.py. */
export const isStartupNoticeKey = (key: string | undefined): key is string =>
  key === 'sessions.auto_prune' || Boolean(key?.startsWith('startup-warning.'))

const MAX_NOTICES = 40
const CLEARED_FOR_MS = 7 * 24 * 60 * 60 * 1000

const isNotice = (value: unknown): value is StartupNotice =>
  Boolean(value) &&
  typeof value === 'object' &&
  typeof (value as StartupNotice).id === 'string' &&
  typeof (value as StartupNotice).title === 'string' &&
  typeof (value as StartupNotice).at === 'number'

const $kept = persistentAtom<StartupNotice[]>(
  'hermes.desktop.startup-notices.v1',
  [],
  Codecs.json(value => (Array.isArray(value) ? value.filter(isNotice) : []))
)

export const $startupNotices = computed($kept, kept => kept.filter(notice => !notice.clearedAt))

export function recordStartupNotice(notice: Omit<StartupNotice, 'at' | 'clearedAt'>, now = Date.now()): void {
  const kept = $kept.get().filter(({ clearedAt }) => !clearedAt || now - clearedAt < CLEARED_FOR_MS)
  const known = kept.find(({ id }) => id === notice.id)

  $kept.set(
    known
      ? kept.map(item => (item === known ? { ...item, ...notice } : item))
      : [{ ...notice, at: now }, ...kept].slice(0, MAX_NOTICES)
  )
}

export function clearStartupNotice(id: string, now = Date.now()): void {
  $kept.set($kept.get().map(notice => (notice.id === id ? { ...notice, clearedAt: now } : notice)))
}

/** The backend withdrew it (its question was answered): nothing to remember. */
export function withdrawStartupNotice(id: string): void {
  $kept.set($kept.get().filter(notice => notice.id !== id))
}

/** Hermes recovered from a crash. Each one is news, also when the row about the last one was put away. */
export function recordCrashNotice(
  notice: Pick<StartupNotice, 'body' | 'detail' | 'id' | 'title'>,
  now = Date.now()
): void {
  withdrawStartupNotice(notice.id)
  recordStartupNotice({ ...notice, crash: true, kind: 'warning' }, now)
}

/** The newest arrival, put away or not: clearing a row is not news. */
export const $startupNoticeNews = computed($kept, kept => String(Math.max(0, ...kept.map(({ at }) => at))))
