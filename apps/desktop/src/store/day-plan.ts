import { randomUuid } from '@hermes/shared'

import { Codecs, persistentAtom } from '@/lib/persisted'
import { nominalDayStart } from '@/lib/time'

/**
 * Brain (Pro Mode): the day's list on the Home page's dashboard.
 *
 * One ordered list, and its first three rows ARE the priorities: ranking is the order, so pinning, dragging and
 * removing are all the same move and nothing can disagree about which three lead. The plan belongs to the person at
 * this computer, not to a profile or a connection, so its key carries no scope; it travels with the shared
 * preferences (lib/ui-preferences/keys.ts), which also keeps two open windows on the same list.
 */

/** How many rows lead the list. Three is the point of the method, so it is not a setting. */
export const PRIORITY_COUNT = 3

export interface DayTask {
  done: boolean
  id: string
  text: string
}

export interface DayPlan {
  /** Local calendar day the list was last touched on, `YYYY-MM-DD`. */
  day: string
  tasks: DayTask[]
}

const EMPTY: DayPlan = { day: '', tasks: [] }

/** The day `ms` belongs to, on the app's human clock: the small hours still belong to the evening before. */
export function planDay(ms: number): string {
  const start = new Date(nominalDayStart(ms))
  const pad = (value: number) => String(value).padStart(2, '0')

  return `${start.getFullYear()}-${pad(start.getMonth() + 1)}-${pad(start.getDate())}`
}

function sanitizePlan(value: unknown): DayPlan {
  const { day, tasks } = (value && typeof value === 'object' ? value : {}) as { day?: unknown; tasks?: unknown }

  if (typeof day !== 'string' || !Array.isArray(tasks)) {
    return EMPTY
  }

  return {
    day,
    tasks: tasks.flatMap((entry: unknown) => {
      const { done, id, text } = (entry && typeof entry === 'object' ? entry : {}) as Record<string, unknown>

      return typeof id === 'string' && typeof text === 'string' && text.trim()
        ? [{ done: done === true, id, text }]
        : []
    })
  }
}

export const $dayPlan = persistentAtom<DayPlan>('hermes.desktop.day-plan.v1', EMPTY, Codecs.json(sanitizePlan))

/** The plan as `today` opens it: a new day starts without what was finished, and keeps what was not, in order. */
export function openPlan(plan: DayPlan, today: string): DayPlan {
  // ISO days compare as text. A clock that went back (travel) does not start the day again.
  return plan.day >= today ? plan : { day: today, tasks: plan.tasks.filter(task => !task.done) }
}

function edit(change: (tasks: DayTask[]) => DayTask[]): void {
  const plan = openPlan($dayPlan.get(), planDay(Date.now()))
  const tasks = change(plan.tasks)

  if (tasks !== plan.tasks) {
    $dayPlan.set({ ...plan, tasks })
  }
}

/** One line, however it was typed or pasted. */
const tidy = (text: string) => text.replace(/\s+/g, ' ').trim()

export function addDayTask(text: string): void {
  const trimmed = tidy(text)

  if (trimmed) {
    edit(tasks => [...tasks, { done: false, id: randomUuid(), text: trimmed }])
  }
}

export function renameDayTask(id: string, text: string): void {
  const trimmed = tidy(text)

  if (trimmed) {
    edit(tasks => tasks.map(task => (task.id === id ? { ...task, text: trimmed } : task)))
  }
}

export function setDayTaskDone(id: string, done: boolean): void {
  edit(tasks => tasks.map(task => (task.id === id ? { ...task, done } : task)))
}

export function removeDayTask(id: string): void {
  edit(tasks => tasks.filter(task => task.id !== id))
}

/** Puts a task at `index`; the rows between shift by one, so what leaves the first three leads the rest. */
export function moveDayTask(id: string, index: number): void {
  edit(tasks => {
    const task = tasks.find(entry => entry.id === id)

    if (!task || tasks[index]?.id === id) {
      return tasks
    }

    const others = tasks.filter(entry => entry !== task)

    return [...others.slice(0, index), task, ...others.slice(index)]
  })
}
