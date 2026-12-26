/**
 * The project a chat works in, said in its column's tab row, so each column says which project its open chat is in.
 * The community's row starts with it (`ProjectTabName`); in Brain it stands in the open tab, before the chat's own
 * name (`ProjectBeforeChatName`). A chat outside a named project shows nothing.
 */

import { useStore } from '@nanostores/react'

import { useStoresSelector } from '@/lib/use-session-slice'
import { projectForCwd } from '@/store/project-cwd-match'
import { $projectTree } from '@/store/project-tree'
import {
  $cronSessions,
  $currentCwd,
  $messagingSessions,
  $selectedStoredSessionId,
  $sessions,
  $unlistedSessionOwnerRows,
  $workspaceCwdOwner,
  workspaceCwdBelongsToSelectedSession
} from '@/store/session'
import { TILE_PANE_PREFIX } from '@/store/session-focus'
import { $sessionStates, $sessionTiles, storedSessionCwd, tileWorkspaceCwd } from '@/store/session-states'

import { ProjectTile } from './project-tile'

/** What the folder of a chat on screen is read from. */
const FOLDER_STORES = [
  $cronSessions,
  $currentCwd,
  $messagingSessions,
  $selectedStoredSessionId,
  $sessionStates,
  $sessionTiles,
  $sessions,
  $unlistedSessionOwnerRows,
  $workspaceCwdOwner
]

/** The folder of the chat in a pane: one open in a tab of its own, or the main chat. A group chat or a page works in
 *  none. */
function paneWorkspaceCwd(paneId: string): string {
  if (paneId.startsWith(TILE_PANE_PREFIX)) {
    return tileWorkspaceCwd(paneId.slice(TILE_PANE_PREFIX.length))
  }

  if (paneId !== 'workspace') {
    return ''
  }

  const mainCwd = workspaceCwdBelongsToSelectedSession() ? $currentCwd.get().trim() : ''
  const selected = $selectedStoredSessionId.get()

  return mainCwd || (selected ? storedSessionCwd(selected, undefined) : '')
}

/** The named project the chat in a pane works in. */
function usePaneProject(paneId: string) {
  const tree = useStore($projectTree)
  const cwd = useStoresSelector(FOLDER_STORES, () => paneWorkspaceCwd(paneId))
  const project = projectForCwd(tree, cwd)

  return project && !project.isAuto && !project.isNoProject ? project : null
}

/** In a tab's name, before the chat's: only the open tab shows it (app/pro/pro-tabs.css), so the row says one project
 *  and the lists of tabs keep the chats' names alone. */
export function ProjectBeforeChatName({ paneId }: { paneId: string }) {
  const project = usePaneProject(paneId)

  return project && <span className="chat-tab-project">{project.label}</span>
}

export function ProjectTabName({ paneId }: { paneId: string }) {
  const project = usePaneProject(paneId)

  if (!project) {
    return null
  }

  return (
    <div
      className="flex max-w-56 min-w-0 shrink-0 items-center gap-2 self-center pr-3 pl-2.5 [-webkit-app-region:no-drag]"
      data-project-tab-name={project.id}
      title={project.label}
    >
      <ProjectTile project={project} />
      <span className="min-w-0 truncate text-[0.875rem] font-semibold text-foreground">{project.label}</span>
    </div>
  )
}
