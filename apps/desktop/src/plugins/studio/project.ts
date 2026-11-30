/**
 * The project Studio is open on. Its id is remembered on this device (`ctx.storage`), and choosing a project
 * opens its Kanban board in the Work tab: Studio asks the Kanban plugin for the board with the
 * `hermes:kanban:open-board` window event, the one door Kanban keeps for a page that holds its board.
 */

import { atom, type PluginStorage, useQuery, useValue } from '@hermes/plugin-sdk'

import { fetchProjects, projectsKey, type StudioProject } from './api'

const STORAGE_KEY = 'project'

export const $projectId = atom<null | string>(null)

/** The New project dialog is open — from Home, or from the project menu in the header. */
export const $newProjectOpen = atom(false)

/** Remember the open project on this device; returns the disposer. */
export function bindProjectStorage(storage: PluginStorage): () => void {
  $projectId.set(storage.get<null | string>(STORAGE_KEY, null))

  return $projectId.listen(id => (id ? storage.set(STORAGE_KEY, id) : storage.remove(STORAGE_KEY)))
}

/** Ask the Kanban page for a board, so the Work tab shows that project's board rather than its list. */
export function openBoard(slug: string): void {
  window.dispatchEvent(new CustomEvent('hermes:kanban:open-board', { detail: { slug } }))
}

export function selectProject(project: StudioProject): void {
  $projectId.set(project.id)
  openBoard(project.board)
}

/** The owner's projects, and the one Studio is open on (null while none is chosen, or it is gone). */
export function useProjects(): { current: null | StudioProject; loading: boolean; projects: StudioProject[] } {
  const id = useValue($projectId)
  const query = useQuery({ queryFn: fetchProjects, queryKey: projectsKey })
  const projects = query.data ?? []

  return { current: projects.find(project => project.id === id) ?? null, loading: query.isPending, projects }
}
