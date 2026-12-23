/** Brain (Pro Mode): what the Home page says under its greeting. It follows the clock and the day of the week, and
 *  speaks first of what is going on: a chat that waits, one at work, the day's list, the next scheduled job. */

import { useStore } from '@nanostores/react'
import { useEffect, useState } from 'react'

import { routineTitle } from '@/app/routines/routine-model'
import { type Translations, useI18n } from '@/i18n'
import { sessionTitle } from '@/lib/chat-runtime'
import { fmtClock, MINUTE } from '@/lib/time'
import { $dayPlan, type DayTask, openPlan, PRIORITY_COUNT } from '@/store/day-plan'
import { sessionStatusBucket } from '@/store/session-dot-state'

import { useLiveOverview } from './use-live-overview'
import { usePlanDay } from './use-plan-day'

export type DayPart = 'afternoon' | 'evening' | 'morning'

/** Which greeting a local hour gets: morning 5–11, afternoon 12–17, else evening. */
export function dayPart(hour: number): DayPart {
  if (hour >= 5 && hour < 12) {
    return 'morning'
  }

  return hour >= 12 && hour < 18 ? 'afternoon' : 'evening'
}

/** The hour on this computer's own clock, in its own time zone. A window left open overnight, or carried to another
 *  zone, turns with it. */
export function useLocalHour(): number {
  const [hour, setHour] = useState(() => new Date().getHours())

  useEffect(() => {
    const check = () => setHour(new Date().getHours())
    const timer = window.setInterval(check, MINUTE)

    window.addEventListener('focus', check)

    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', check)
    }
  }, [])

  return hour
}

type WelcomeWords = Translations['pro']['welcome']

interface Happenings {
  /** The next scheduled job, when it runs within {@link SOON_MS}. */
  next?: { at: string; title: string }
  tasks: readonly DayTask[]
  /** The title of a chat that waits for an answer. */
  waiting?: string
  working: number
}

const SOON_MS = 3 * 60 * MINUTE
const MAX_QUOTE = 56

const quote = (text: string) => (text.length > MAX_QUOTE ? `${text.slice(0, MAX_QUOTE - 1).trimEnd()}…` : text)

/** The lines about right now, most pressing first. */
export function happeningLines({ next, tasks, waiting, working }: Happenings, words: WelcomeWords): string[] {
  const priorities = tasks.slice(0, PRIORITY_COUNT)
  const priority = priorities.find(task => !task.done)

  return [
    waiting && words.waiting(quote(waiting)),
    working > 0 && words.working(working),
    priority && words.priority(quote(priority.text)),
    priorities.length === PRIORITY_COUNT && !priority && words.prioritiesDone,
    next && words.next(quote(next.title), next.at)
  ].filter(line => typeof line === 'string')
}

/** The lines for the hour and the weekday (0 is Sunday), whatever is going on. */
export function hourLines(hour: number, weekday: number, words: WelcomeWords): string[] {
  const late = hour >= 23 || hour < 5
  const part = dayPart(hour)

  return [
    ...(late ? words.night : words[part]),
    ...(!late && weekday === 1 && part === 'morning' ? words.monday : []),
    ...(!late && weekday === 5 && part !== 'morning' ? words.friday : []),
    ...(weekday === 0 || weekday === 6 ? words.weekend : []),
    ...words.anytime
  ]
}

/** One line for this visit. `seed` stays the same while the page is open, so the line changes only with what it says. */
export function useWelcomeLine(hour: number, seed: number): string {
  const words = useI18n().t.pro.welcome
  const { chats, next } = useLiveOverview()
  const { day } = usePlanDay()
  const { tasks } = openPlan(useStore($dayPlan), day)
  const waiting = chats.find(chat => sessionStatusBucket(chat.state) === 'needs-input')
  const at = Date.parse(next?.next_run_at ?? '')

  const now = happeningLines(
    {
      next: next && at - Date.now() < SOON_MS ? { at: fmtClock.format(at), title: routineTitle(next) } : undefined,
      tasks,
      waiting: waiting && sessionTitle(waiting.session),
      working: chats.filter(chat => sessionStatusBucket(chat.state) === 'working').length
    },
    words
  )

  // One visit in four asks something else, so a standing task does not make the page repeat itself.
  const lines = now.length > 0 && seed % 4 !== 0 ? now : hourLines(hour, new Date().getDay(), words)

  return lines[Math.floor(seed / 4) % lines.length]
}
