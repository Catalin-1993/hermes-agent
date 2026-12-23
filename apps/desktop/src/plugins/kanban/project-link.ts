/**
 * One way to run projects: every project in the sidebar has a board of its own, and every board a project.
 *
 * - `linkProjects()` ties what already belongs together (a board whose project id or work folder is the
 *   project's) and gives each board no project holds a project of its own: its work folder, else the board's Lead
 *   folder. A second board working in a project's folder stays with that project: one folder is one project. Each
 *   project also holds the Lead folder of every board it has, so their Lead chats are listed under it.
 * - `boardForProject(project)` answers the project's board, making one (named after the project, working in its
 *   folder) the first time the project is opened.
 */

import { atom, type NamedProject, projectsApi, queryClient } from '@hermes/plugin-sdk'

import { boardsKey, createBoard, fetchBoards, kanbanConnectionScope, writeLeadBrief } from './api'
import { leadBrief } from './lead-session'
import type { BoardMeta } from './types'

/** Project id → its board, once read or made. The project names its board too, but only where the list of projects is
 *  read: with every agent's projects shown at once, it is not. */
export const $projectBoards = atom<Readonly<Record<string, string>>>({})

/** The board every machine starts with: not a project of its own. */
const DEFAULT_BOARD = 'default'

const freshBoards = async (): Promise<BoardMeta[]> => {
  const scope = kanbanConnectionScope()
  await queryClient.invalidateQueries({ queryKey: boardsKey(scope) })

  return (await queryClient.fetchQuery({ queryFn: fetchBoards, queryKey: boardsKey(scope) })).boards
}

const samePath = (a?: null | string, b?: null | string) =>
  Boolean(a && b) && a!.replace(/\/+$/, '') === b!.replace(/\/+$/, '')

/** A slug for a new board from the project's name, unique among `taken`. */
export function boardSlugFor(name: string, taken: ReadonlySet<string>): string {
  const base =
    name
      .normalize('NFKD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'project'

  let slug = base

  for (let n = 2; taken.has(slug) || slug === DEFAULT_BOARD; n += 1) {
    slug = `${base}-${n}`
  }

  return slug
}

/** The board's Lead folder (its brief written there), kept among the project's folders. */
async function holdLeadFolder(project: NamedProject, board: BoardMeta): Promise<string> {
  const { cwd } = await writeLeadBrief(
    board.slug,
    `# Project Lead\n\n${leadBrief({ description: board.description ?? '', name: board.name || board.slug, slug: board.slug })}\n`
  )

  if (!project.folders.some(folder => samePath(folder, cwd))) {
    await projectsApi.addFolder(project.id, cwd, 'Lead')
  }

  return cwd
}

/** Whether the project already lists the board's Lead folder (`…/boards/<slug>/lead`). */
const holdsLead = (project: NamedProject, slug: string) =>
  project.folders.some(folder => folder.replace(/\/+$/, '').endsWith(`/boards/${slug}/lead`))

/** The board a project already has: tied to it, or pointing at it by id or work folder. */
const boardOf = (project: NamedProject, boards: BoardMeta[]) =>
  boards.find(board => board.slug === project.boardSlug) ??
  boards.find(board => board.project_id === project.id) ??
  boards.find(board => project.folders.some(folder => samePath(folder, board.default_workdir)))

const making = new Map<string, Promise<string>>()

/** One board per project, even when several surfaces ask at once. */
export function boardForProject(project: NamedProject): Promise<string> {
  let run = making.get(project.id)

  if (!run) {
    run = makeBoard(project).finally(() => making.delete(project.id))
    making.set(project.id, run)
  }

  return run
}

async function makeBoard(project: NamedProject): Promise<string> {
  const boards = await freshBoards()
  let board = boardOf(project, boards)

  if (!board) {
    const slug = boardSlugFor(project.name, new Set(boards.map(b => b.slug)))
    await createBoard(slug, project.name, project.id)
    board = (await freshBoards()).find(b => b.slug === slug) ?? { name: project.name, slug }
  }

  $projectBoards.set({ ...$projectBoards.get(), [project.id]: board.slug })

  if (project.boardSlug !== board.slug) {
    await projectsApi.setBoard(project.id, board.slug)
  }

  if (!holdsLead(project, board.slug)) {
    await holdLeadFolder(project, board)
  }

  return board.slug
}

let running: null | Promise<void> = null

/** Ties every project to its board and every board to a project; one pass at a time. */
export function linkProjects(projects: NamedProject[]): Promise<void> {
  running ??= link(projects).finally(() => {
    running = null
  })

  return running
}

/** Whether the board works for the project: it names it, or works in one of its folders. */
const worksFor = (board: BoardMeta, project: NamedProject) =>
  board.project_id === project.id || project.folders.some(folder => samePath(folder, board.default_workdir))

async function link(projects: NamedProject[]) {
  const boards = (await freshBoards()).filter(board => board.slug !== DEFAULT_BOARD)
  const known = [...projects]
  const held = new Set<string>()

  for (const project of projects) {
    const board = boardOf(project, boards)

    if (board) {
      held.add(board.slug)

      if (project.boardSlug !== board.slug) {
        await projectsApi.setBoard(project.id, board.slug)
      }

      if (!holdsLead(project, board.slug)) {
        await holdLeadFolder(project, board)
      }
    }
  }

  for (const board of boards) {
    if (held.has(board.slug)) {
      continue
    }

    const owner = known.find(project => worksFor(board, project))

    if (owner) {
      if (!holdsLead(owner, board.slug)) {
        await holdLeadFolder(owner, board)
      }

      continue
    }

    const folder =
      board.default_workdir ||
      (
        await writeLeadBrief(
          board.slug,
          `# Project Lead\n\n${leadBrief({ description: board.description ?? '', name: board.name || board.slug, slug: board.slug })}\n`
        )
      ).cwd

    const id = await projectsApi.create({
      boardSlug: board.slug,
      color: board.color?.startsWith('#') ? board.color : undefined,
      folder,
      name: board.name || board.slug
    })

    if (id) {
      const made: NamedProject = {
        boardSlug: board.slug,
        color: null,
        folder,
        folders: [folder],
        icon: null,
        id,
        name: board.name || board.slug
      }

      known.push(made)

      if (board.default_workdir) {
        await holdLeadFolder(made, board)
      }
    }
  }
}
