import { describe, expect, it } from 'vitest'

import {
  activityRuns,
  compareWeeks,
  milestones,
  oldestSince,
  rhythmDays,
  rhythmStats,
  summarizeBudget
} from './home-model'
import type { InboxItem } from './inbox-model'
import type { ActivityDay, AgentControl, BoardGoal, KanbanActivity } from './types'

const day = (date: string, completed: number, failed = 0, blocked = 0): ActivityDay => ({
  blocked,
  completed,
  date,
  failed,
  other: 0
})

const fortnight = (counts: number[]) =>
  counts.map((count, index) => day(`2026-12-${String(index + 1).padStart(2, '0')}`, count))

const agent = (profile: string, spend: null | number, budget: null | number, paused = false): AgentControl => ({
  month_spend_usd: spend,
  monthly_budget_usd: budget,
  pause_reason: null,
  paused,
  paused_at: null,
  profile,
  unpriced_sessions: 0
})

const goal = (id: number, status: BoardGoal['status'], target_date: null | string): BoardGoal => ({
  blocked: 0,
  cards: [],
  created_at: 0,
  done: 0,
  id,
  linked: [],
  open: 0,
  owner: null,
  percent: 0,
  running: 0,
  status,
  target_date,
  title: `Goal ${id}`,
  total: 0,
  why: ''
})

describe('Home numbers', () => {
  it('compares this week with the week before', () => {
    const week = compareWeeks(fortnight([1, 1, 1, 2, 1, 2, 1, 2, 2, 1, 3, 2, 1, 1]))

    expect(week).toMatchObject({ last: 9, now: 12, change: 33 })
    expect(week.days).toEqual([2, 2, 1, 3, 2, 1, 1])
  })

  it('has no change to show when last week had nothing', () => {
    expect(compareWeeks(fortnight([0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 2])).change).toBeNull()
  })

  it('adds up the month across agents and projects the pace to the month end', () => {
    const summary = summarizeBudget(
      [agent('nova', 25, 25, true), agent('leo', 18, 60), agent('idle', null, null), agent('mara', 9, 50)],
      new Date(2026, 11, 10)
    )

    expect(summary.agents.map(entry => entry.profile)).toEqual(['nova', 'leo', 'mara'])
    expect(summary.spend).toBe(52)
    expect(summary.budget).toBe(135)
    expect(summary.pace).toBeCloseTo((52 / 10) * 31)
  })

  it('does not guess a pace in the first days of the month', () => {
    expect(summarizeBudget([agent('leo', 4, 60)], new Date(2026, 11, 2)).pace).toBeNull()
  })

  it('names when the longest-waiting thing started, ignoring unknown times', () => {
    const items = [{ since: 0 }, { since: 300 }, { since: 120 }] as InboxItem[]

    expect(oldestSince(items)).toBe(120)
    expect(oldestSince([])).toBe(0)
  })

  it('lays the goals out as a road in date order and keeps the current one in view', () => {
    const goals = [
      goal(1, 'achieved', '2026-11-01'),
      goal(2, 'dropped', '2026-11-05'),
      goal(3, 'active', null),
      goal(4, 'achieved', '2026-11-20'),
      goal(5, 'active', '2026-12-18'),
      goal(6, 'active', '2026-12-30'),
      goal(7, 'active', '2027-01-15')
    ]

    // Six steps on the road (the dropped goal is off it, the undated one last); four fit, two of them behind.
    const road = milestones(goals, 5, 4)

    expect(road.map(step => step.goal.id)).toEqual([1, 4, 5, 6])
    expect(road.find(step => step.current)?.goal.id).toBe(5)
    expect(road[0]!.done).toBe(true)
    expect(milestones(goals, 7, 4).map(step => step.goal.id)).toEqual([5, 6, 7, 3])
    expect(milestones(goals, 5).map(step => step.goal.id)).not.toContain(2)
  })

  it('gives each day of the rhythm its total and who finished what', () => {
    const activity = {
      by_profile: { leo: [0, 3, 1], mara: [1, 2, 0] },
      days: [day('2026-12-09', 1), day('2026-12-10', 5, 1), day('2026-12-11', 1, 0, 1)],
      events: [],
      now: 0,
      success_rate: null,
      totals: { blocked: 1, completed: 7, failed: 1, other: 0 }
    } satisfies KanbanActivity

    const days = rhythmDays(activity, 2)

    expect(days.map(entry => entry.date)).toEqual(['2026-12-10', '2026-12-11'])
    expect(days[0]).toMatchObject({
      total: 6,
      agents: [
        { count: 3, name: 'leo' },
        { count: 2, name: 'mara' }
      ]
    })
    expect(days[1]!.agents).toEqual([{ count: 1, name: 'leo' }])
    expect(rhythmStats(days)).toMatchObject({ average: 3, blocked: 1, completed: 6, failed: 1, rate: 86 })
  })
})

describe('activityRuns', () => {
  it('gathers only consecutive events about the same card', () => {
    const events = ['a', 'a', 'b', 'a'].map((task_id, id) => ({ id, task_id }))

    expect(activityRuns(events).map(run => run.map(event => event.id))).toEqual([[0, 1], [2], [3]])
  })
})
