/** Home's numbers, from what the page already holds (the board, the run history, the controls, the goals). Pure, so
 *  they are tested. */

import type { InboxItem, InboxKind } from './inbox-model'
import { INBOX_KINDS } from './inbox-model'
import type { ActivityDay, AgentControl, BoardGoal, KanbanActivity } from './types'

/** This week's finished runs against the week before, from a run history of at least 14 days (oldest first). */
export interface WeekCompare {
  /** Finished per day this week, oldest first (the sparkline). */
  days: number[]
  last: number
  /** Change in %, null when last week had none to compare with. */
  change: null | number
  now: number
}

export function compareWeeks(days: readonly ActivityDay[]): WeekCompare {
  const recent = days.slice(-7).map(day => day.completed)
  const before = days.slice(-14, -7).map(day => day.completed)
  const now = recent.reduce((sum, value) => sum + value, 0)
  const last = before.reduce((sum, value) => sum + value, 0)

  return { change: last ? Math.round(((now - last) / last) * 100) : null, days: recent, last, now }
}

/** How many wait on the owner of each kind, in the Inbox's order, kinds with none left out. */
export function kindCounts(items: readonly InboxItem[]): { count: number; kind: InboxKind }[] {
  return INBOX_KINDS.map(kind => ({ count: items.filter(item => item.kind === kind).length, kind })).filter(
    entry => entry.count > 0
  )
}

/** When the longest-waiting thing started waiting (epoch seconds), 0 when none says. */
export function oldestSince(items: readonly InboxItem[]): number {
  const known = items.map(item => item.since).filter(since => since > 0)

  return known.length ? Math.min(...known) : 0
}

export interface BudgetSummary {
  /** Agents with a spend or a limit, the biggest spender first. */
  agents: AgentControl[]
  budget: number
  /** What this month will come to at the pace so far, null early in the month or with nothing spent. */
  pace: null | number
  spend: number
}

/** The month's spend across the team, its limits, and where the pace leads by the month's end. */
export function summarizeBudget(agents: readonly AgentControl[], today: Date): BudgetSummary {
  const counted = agents
    .filter(agent => (agent.month_spend_usd ?? 0) > 0 || (agent.monthly_budget_usd ?? 0) > 0)
    .sort((a, b) => (b.month_spend_usd ?? 0) - (a.month_spend_usd ?? 0))

  const spend = counted.reduce((sum, agent) => sum + (agent.month_spend_usd ?? 0), 0)
  const budget = counted.reduce((sum, agent) => sum + (agent.monthly_budget_usd ?? 0), 0)
  const day = today.getDate()
  const length = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate()

  return { agents: counted, budget, pace: spend > 0 && day >= 3 ? (spend / day) * length : null, spend }
}

/** One step on the objective's road: the goals in date order, the finished ones behind, the open ones ahead. */
export interface Milestone {
  current: boolean
  done: boolean
  goal: BoardGoal
}

/** The goals as a road toward the primary one: achieved and active goals by date (undated last), at most `limit`,
 *  always keeping the current one in view. Dropped goals are not on the road. */
export function milestones(goals: readonly BoardGoal[], currentId: null | number, limit = 5): Milestone[] {
  const due = (goal: BoardGoal) => goal.target_date ?? '9999-12-31'

  const road = goals
    .filter(goal => goal.status !== 'dropped')
    .sort((a, b) => due(a).localeCompare(due(b)) || a.id - b.id)
    .map(goal => ({ current: goal.id === currentId, done: goal.status === 'achieved', goal }))

  if (road.length <= limit) {
    return road
  }

  // Keep the current step in view with as many before it as fit, the later ones after.
  const at = Math.max(
    0,
    road.findIndex(step => step.current)
  )

  const start = Math.min(Math.max(0, at - Math.floor(limit / 2)), road.length - limit)

  return road.slice(start, start + limit)
}

export interface RhythmDay extends ActivityDay {
  /** Each agent's finished runs that day, the busiest first. */
  agents: { count: number; name: string }[]
  total: number
}

/** The last `span` days of the run history, each with its total and who finished what. */
export function rhythmDays(activity: KanbanActivity, span: number): RhythmDay[] {
  const offset = Math.max(0, activity.days.length - span)

  return activity.days.slice(offset).map((day, index) => ({
    ...day,
    agents: Object.entries(activity.by_profile ?? {})
      .map(([name, counts]) => ({ count: counts[offset + index] ?? 0, name }))
      .filter(entry => entry.count > 0)
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
    total: day.completed + day.failed + day.blocked + day.other
  }))
}

export interface RhythmStats {
  /** Finished per day on average, over the span. */
  average: number
  blocked: number
  completed: number
  failed: number
  /** Completed over finished in %, null when none finished. */
  rate: null | number
}

export function rhythmStats(days: readonly RhythmDay[]): RhythmStats {
  const sum = (pick: (day: RhythmDay) => number) => days.reduce((total, day) => total + pick(day), 0)
  const completed = sum(day => day.completed)
  const failed = sum(day => day.failed)
  const finished = completed + failed

  return {
    average: days.length ? completed / days.length : 0,
    blocked: sum(day => day.blocked),
    completed,
    failed,
    rate: finished ? Math.round((completed / finished) * 100) : null
  }
}

/** The feed's events gathered into runs of consecutive events about the same card, so its title shows once. */
export function activityRuns<T extends { task_id: string }>(events: T[]): T[][] {
  return events.reduce<T[][]>((runs, event) => {
    const last = runs.at(-1)

    if (last?.[0].task_id === event.task_id) {
      last.push(event)
    } else {
      runs.push([event])
    }

    return runs
  }, [])
}
