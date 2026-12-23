/**
 * Brain: a plugin that draws a project's panel itself, in the side panel beside the project's chats, and keeps a
 * board of its own tied to every project, so there is one way to run projects.
 *
 * Register a data contribution on `PROJECT_PANEL_AREA`: while it stands, core's own project panel steps aside (the
 * Project hub button on a project's chats and the rail beside its empty chat). With a `menu` (`ProjectPanelMenu`),
 * Brain's tools menu lists the panel's doors while the chat works in a project, in Pro Mode. `$focusedProject`
 * names the project the focused chat works in, `$askedProject` the one whose name was just clicked (the panel opens
 * for it, wherever it was left closed), `$namedProjects` lists them all with the board tied to each, and
 * `projectsApi` makes one, adds a folder to one or ties its board.
 */

import { atom, computed } from 'nanostores'

import {
  $projects,
  $projectTree,
  addProjectFolder,
  createProject,
  projectIdForCwd,
  projectRootCwd,
  setProjectBoard
} from '@/store/projects'
import { $focusedWorkspaceCwd } from '@/store/session-states'

export const PROJECT_PANEL_AREA = 'project.panel'

export interface ProjectPanelMenu {
  /** `inPanel`: it opens in the panel itself, which is brought to the front. */
  menu: { icon: string; id: string; inPanel?: boolean; label: string; run: () => void }[]
  /** The panel's own pane. */
  paneId: string
}

export interface NamedProject {
  /** The board tied to the project, or null while none is. */
  boardSlug: null | string
  color: null | string
  /** The project's root folder ('' when it has none). */
  folder: string
  folders: string[]
  icon: null | string
  id: string
  name: string
}

/** Every project of the window's machine, with the board tied to each. */
export const $namedProjects = computed($projects, (projects): NamedProject[] =>
  projects
    .filter(project => !project.archived)
    .map(project => ({
      boardSlug: project.board_slug || null,
      color: project.color,
      folder: project.primary_path || project.folders[0]?.path || '',
      folders: project.folders.map(folder => folder.path),
      icon: project.icon,
      id: project.id,
      name: project.name
    }))
)

// Read again with every refresh of the tree; the same project keeps its object, so only a real change is heard.
let lastFocused: NamedProject | null = null

/** The named project the focused chat works in (by its folder), or null outside one. */
export const $focusedProject = computed(
  [$focusedWorkspaceCwd, $projectTree, $namedProjects],
  (cwd, tree, named): NamedProject | null => {
    const id = projectIdForCwd(cwd || '')
    const node = tree.find(project => project.id === id)

    if (!node || node.isAuto || node.isNoProject) {
      return null
    }

    // The list holds one agent's projects; with everyone's shown it is not read, and the tree's own words stand in.
    const project: NamedProject = named.find(row => row.id === node.id) ?? {
      boardSlug: null,
      color: node.color ?? null,
      folder: projectRootCwd(node),
      folders: node.folders ?? [],
      icon: node.icon ?? null,
      id: node.id,
      name: node.label
    }

    if (JSON.stringify(project) !== JSON.stringify(lastFocused)) {
      lastFocused = project
    }

    return lastFocused
  }
)

/** Set by a click on a project's name, and cleared by the panel that opened for it. */
export const $askedProject = atom<null | string>(null)

export const projectsApi = {
  addFolder: (id: string, path: string, label?: string) => addProjectFolder(id, path, { label }),
  /** A project at `folder`, tied to `boardSlug`; null when the machine refused it. */
  create: async (input: { boardSlug: string; color?: string; folder: string; name: string }) =>
    (
      await createProject({
        background: true,
        boardSlug: input.boardSlug,
        color: input.color || undefined,
        folders: [input.folder],
        name: input.name,
        primaryPath: input.folder
      })
    )?.id ?? null,
  setBoard: setProjectBoard
}
