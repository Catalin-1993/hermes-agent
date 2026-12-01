/**
 * The project Studio is open on. Its id is remembered on this device (`ctx.storage`), and choosing a project
 * opens its Kanban board in the Work tab: Studio asks the Kanban plugin for the board with the
 * `hermes:kanban:open-board` window event, the one door Kanban keeps for a page that holds its board.
 *
 * The other pages Studio gathers (the Whiteboard of the Idea step, the Data report of Results) keep one board,
 * one report, per project, and follow the open one through two window events:
 *
 *   hermes-studio:hello    detail {}                      a page asks; Studio sets `project` in place
 *                                                         ({ id, name }, or null while none is open)
 *   hermes-studio:project  detail { id, name } | null     Studio says the open project changed
 *
 * A page acts on them only while it is drawn inside Studio (`[data-studio]`) and Studio answered (`project` was
 * set): a Studio too old to answer leaves the page with its own picker, as when it is opened on its own.
 */

import { atom, type PluginStorage, useQuery, useValue } from '@hermes/plugin-sdk'
import { useEffect } from 'react'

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

export const STUDIO_HELLO = 'hermes-studio:hello'
export const STUDIO_PROJECT = 'hermes-studio:project'

/** The open project, as the gathered pages hear it. */
export interface AnnouncedProject {
  id: string
  name: string
}

let announced: AnnouncedProject | null = null

function answerHello(event: Event): void {
  const detail: unknown = (event as CustomEvent).detail

  if (detail && typeof detail === 'object') {
    ;(detail as { project: AnnouncedProject | null }).project = announced
  }
}

/** Answer the gathered pages that ask which project is open; returns the disposer. */
export function bindProjectAnnouncer(): () => void {
  window.addEventListener(STUDIO_HELLO, answerHello)

  return () => {
    window.removeEventListener(STUDIO_HELLO, answerHello)
    announced = null
  }
}

/** Tell the gathered pages whenever the open project (or its name) changes. */
export function useAnnounceProject(): void {
  const { current } = useProjects()
  const id = current?.id ?? null
  const name = current?.name ?? ''

  useEffect(() => {
    announced = id ? { id, name } : null
    window.dispatchEvent(new CustomEvent(STUDIO_PROJECT, { detail: announced }))
  }, [id, name])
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
