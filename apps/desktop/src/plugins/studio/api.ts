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

/** The steps of a project, in order; each is also the Studio tab where it is done. */
export type ProjectStep = Extract<StudioTabId, 'automations' | 'idea' | 'results' | 'work'>

export const PROJECT_STEPS: readonly ProjectStep[] = ['idea', 'work', 'automations', 'results']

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
  status: string
  title: string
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
