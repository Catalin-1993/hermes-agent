/**
 * What the dashboard and the Work zone read from a project's cards: Kanban's many columns folded into the five
 * lanes a person follows, the project's numbers, who is working on what (and who is stuck), and how many cards
 * were finished each day. Pure, so it reads the same in a test as in the app.
 */

import type { ProjectCard } from './api'
import { localDay } from './results'

export type LaneId = 'doing' | 'done' | 'review' | 'sort' | 'todo'

/** The lanes, in board order, each with the Kanban columns it gathers. */
export const LANES: readonly { id: LaneId; statuses: readonly string[] }[] = [
  { id: 'sort', statuses: ['triage'] },
  { id: 'todo', statuses: ['todo', 'ready', 'scheduled'] },
  { id: 'doing', statuses: ['running', 'blocked'] },
  { id: 'review', statuses: ['review'] },
  { id: 'done', statuses: ['done'] }
]

const LANE_OF = new Map(LANES.flatMap(lane => lane.statuses.map(status => [status, lane.id] as const)))

export function laneOf(card: Pick<ProjectCard, 'status'>): LaneId | null {
  return LANE_OF.get(card.status) ?? null
}

/** The cards of each lane; a blocked card leads its lane, so the one that needs the owner is seen first. */
export function lanes(cards: readonly ProjectCard[]): Record<LaneId, ProjectCard[]> {
  const out: Record<LaneId, ProjectCard[]> = { doing: [], done: [], review: [], sort: [], todo: [] }

  for (const card of cards) {
    const lane = laneOf(card)

    if (lane) {
      out[lane].push(card)
    }
  }

  out.doing.sort((a, b) => Number(b.status === 'blocked') - Number(a.status === 'blocked'))
  out.done.sort((a, b) => (b.completed_at ?? 0) - (a.completed_at ?? 0))

  return out
}

export interface ProjectNumbers {
  blocked: number
  done: number
  review: number
  running: number
  total: number
}

export function projectNumbers(cards: readonly ProjectCard[]): ProjectNumbers {
  const count = (status: string) => cards.filter(card => card.status === status).length

  return {
    blocked: count('blocked'),
    done: count('done'),
    review: count('review'),
    running: count('running'),
    total: cards.filter(card => laneOf(card)).length
  }
}

export interface AgentState {
  blocked: number
  name: string
  /** The card it works on now, else the next one waiting for it; null when it has nothing open. */
  on: null | string
  state: 'blocked' | 'idle' | 'working'
}

/** Everyone a card is assigned to, the stuck first, then those working. */
export function agents(cards: readonly ProjectCard[]): AgentState[] {
  const byName = new Map<string, ProjectCard[]>()

  for (const card of cards) {
    if (card.assignee && card.status !== 'done' && laneOf(card)) {
      byName.set(card.assignee, [...(byName.get(card.assignee) ?? []), card])
    }
  }

  const rank = { blocked: 0, idle: 2, working: 1 } as const

  return [...byName.entries()]
    .map(([name, own]) => {
      const blocked = own.filter(card => card.status === 'blocked').length
      const running = own.find(card => card.status === 'running')
      const state: AgentState['state'] = blocked ? 'blocked' : running ? 'working' : 'idle'

      return { blocked, name, on: (running ?? own[0])?.title ?? null, state }
    })
    .sort((a, b) => rank[a.state] - rank[b.state] || a.name.localeCompare(b.name))
}

/** How many cards were finished on each of the last `days` days, the oldest first, ending on `today`. */
export function finishedPerDay(
  cards: readonly ProjectCard[],
  today: Date,
  days = 14
): { count: number; day: string }[] {
  const counts = new Map<string, number>()

  for (const card of cards) {
    if (card.status === 'done' && card.completed_at) {
      const day = localDay(new Date(card.completed_at * 1000))
      counts.set(day, (counts.get(day) ?? 0) + 1)
    }
  }

  return Array.from({ length: days }, (_, index) => {
    const at = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (days - 1 - index))
    const day = localDay(at)

    return { count: counts.get(day) ?? 0, day }
  })
}
