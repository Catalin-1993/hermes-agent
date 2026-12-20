import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { $dayPlan, addDayTask, moveDayTask, openPlan, planDay, setDayTaskDone } from './day-plan'

const texts = () => $dayPlan.get().tasks.map(task => task.text)
const idOf = (text: string) => $dayPlan.get().tasks.find(task => task.text === text)!.id

beforeEach(() => {
  vi.useFakeTimers({ now: new Date(2026, 11, 20, 10) })
  $dayPlan.set({ day: '', tasks: [] })
})

afterEach(() => {
  vi.useRealTimers()
})

it('pins onto the top without losing a task: the last priority leads the rest', () => {
  for (const text of ['a', 'b', 'c', 'd', 'e']) {
    addDayTask(text)
  }

  moveDayTask(idOf('e'), 0)
  expect(texts()).toEqual(['e', 'a', 'b', 'c', 'd'])

  moveDayTask(idOf('e'), 3)
  expect(texts()).toEqual(['a', 'b', 'c', 'e', 'd'])
})

it('starts a new day without what was finished and keeps what was not, in order', () => {
  for (const text of ['a', 'b', 'c', 'd']) {
    addDayTask(text)
  }

  setDayTaskDone(idOf('b'), true)

  const today = planDay(Date.now())
  expect(openPlan($dayPlan.get(), today).tasks).toHaveLength(4)

  vi.setSystemTime(new Date(2026, 11, 21, 9))
  expect(openPlan($dayPlan.get(), planDay(Date.now())).tasks.map(task => task.text)).toEqual(['a', 'c', 'd'])

  // The first edit of the new day writes the opened list, not yesterday's.
  addDayTask('e')
  expect(texts()).toEqual(['a', 'c', 'd', 'e'])
})

it('keeps the small hours in the day they end', () => {
  expect(planDay(new Date(2026, 11, 21, 1).getTime())).toBe('2026-12-20')
  expect(planDay(new Date(2026, 11, 21, 5).getTime())).toBe('2026-12-21')
})
