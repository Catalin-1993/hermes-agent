/**
 * The project a chat works in, in its column's tab row: each column says which project its open chat is in. Shows
 * nothing for a chat outside a named project, so in Brain it stands at the row's end, where its coming and going moves
 * no tab.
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

export function ProjectTabName({ paneId }: { paneId: string }) {
  const tree = useStore($projectTree)
  const cwd = useStoresSelector(FOLDER_STORES, () => paneWorkspaceCwd(paneId))
  const project = projectForCwd(tree, cwd)

  if (!project || project.isAuto || project.isNoProject) {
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
