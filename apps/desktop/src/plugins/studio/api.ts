/**
 * Studio's data: the plugin's own `/api/plugins/studio/*` router (`plugins/studio/dashboard/plugin_api.py`),
 * reached through `ctx.rest` — the owner's projects, each beside its Kanban board, the cards on that board, and
 * what waits on them.
 */

import type { PluginRestOptions } from '@hermes/plugin-sdk'

import type { StudioTabId } from './tabs'

type Rest = <T>(path: string, opts?: PluginRestOptions) => Promise<T>

let rest: null | Rest = null

export function bindStudioApi(next: Rest): () => void {
  rest = next

  return () => {
    rest = null
  }
}

function call<T>(path: string, opts?: PluginRestOptions): Promise<T> {
  return rest ? rest<T>(path, opts) : Promise.reject(new Error('studio api not ready'))
}

/** The steps of a project, in order; each is also the Studio tab where it is done. The automations are part of
 *  the Work step (the backend reads a project an earlier Studio left at `automations` as `work`). */
export type ProjectStep = Extract<StudioTabId, 'idea' | 'results' | 'work'>

export const PROJECT_STEPS: readonly ProjectStep[] = ['idea', 'work', 'results']

export interface StudioProject {
  board: string
  color: string
  created_at: number
  goal: string
  id: string
  /** The Library folder the project's results are saved in; '' until the first save. */
  library_folder: string
  name: string
  step: ProjectStep
  updated_at: number
}

/** A card on a project's board: its column, who did it, and — once done — when, and what came of it. */
export interface ProjectCard {
  assignee: null | string
  /** Seconds since the epoch; null while the card is not done. */
  completed_at: null | number
  id: string
  /** Kanban's summary of what the finished card produced ('' when it gave none). */
  result: string
  /** Seconds since the epoch; null until a worker picks the card up. */
  started_at: null | number
  status: string
  title: string
}

/** One card, whole, as the Work zone's panel shows it. */
export interface CardDetail extends ProjectCard {
  /** Its comments, newest first. */
  activity: { at: null | number; author: string; text: string }[]
  body: string
  /** What a blocked card asks the owner ('' unless it is blocked). */
  question: string
}

/** A workflow, as the dashboard lists it. */
export interface Automation {
  id: string
  last_run: null | { created_at: number; id: string; status: string }
  name: string
  /** What starts it: `manual`, `schedule`, `webhook`, a chat platform… */
  trigger: string
}

export interface Automations {
  /** How the runs of the past seven days ended. */
  week: { failed: number; succeeded: number }
  workflows: Automation[]
}

/** A Kanban card that stopped for the owner (Blocked, or waiting for their Review), or a workflow run stopped
 *  at an Approval or an Answer step. */
export type WaitingItem =
  | { board: string; id: string; kind: 'card'; project: string; status: 'blocked' | 'review'; title: string }
  | { id: string; kind: 'run'; since: number; title: string; workflow: string }

export const projectsKey = ['studio', 'projects'] as const
export const waitingKey = ['studio', 'waiting'] as const

export const fetchProjects = () => call<{ projects: StudioProject[] }>('/projects').then(data => data.projects)

export const createProject = (body: { color: string; goal: string; name: string }) =>
  call<{ project: StudioProject }>('/projects', { body, method: 'POST' }).then(data => data.project)

export const updateProject = (
  id: string,
  body: { goal?: string; library_folder?: string; name?: string; step?: ProjectStep }
) =>
  call<{ project: StudioProject }>(`/projects/${encodeURIComponent(id)}`, { body, method: 'PATCH' }).then(
    data => data.project
  )

export const fetchWaiting = () => call<{ items: WaitingItem[] }>('/waiting').then(data => data.items)

export const fetchProjectCards = (id: string) =>
  call<{ cards: ProjectCard[] }>(`/projects/${encodeURIComponent(id)}/cards`).then(data => data.cards)

export const cardsKey = (project: string) => ['studio', 'cards', project] as const
export const cardKey = (project: string, card: string) => ['studio', 'card', project, card] as const
export const automationsKey = ['studio', 'automations'] as const

const cardPath = (project: string, card: string) =>
  `/projects/${encodeURIComponent(project)}/cards/${encodeURIComponent(card)}`

export const fetchCard = (project: string, card: string) =>
  call<{ card: CardDetail }>(cardPath(project, card)).then(data => data.card)

/** A new card on the project's board: an idea waits to be sorted (`triage`), anything else is ready to work. */
export const createCard = (project: string, body: { body?: string; title: string; triage: boolean }) =>
  call<{ id: string }>(`/projects/${encodeURIComponent(project)}/cards`, { body, method: 'POST' }).then(data => data.id)

export const answerCard = (project: string, card: string, text: string) =>
  call<{ ok: true }>(`${cardPath(project, card)}/answer`, { body: { text }, method: 'POST' })

export const reviewCard = (project: string, card: string, body: { approve: boolean; note?: string }) =>
  call<{ ok: true }>(`${cardPath(project, card)}/review`, { body, method: 'POST' })

export const fetchAutomations = () => call<Automations>('/automations')

/** Forget a project; its Kanban board and what it made stay. */
export const deleteProject = (id: string) =>
  call<{ ok: true }>(`/projects/${encodeURIComponent(id)}`, { method: 'DELETE' })
