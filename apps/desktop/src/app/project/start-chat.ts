/** What a click on a project's name does: opens a chat in the project's folder (the project bar there holds its hub),
 *  the blank one it already has open before a new one. */

import { frontUntouchedDraftTab } from '@/app/chat/reuse-draft-tab'
import { $askedProject } from '@/contrib/project-panel'
import { requestFreshSession } from '@/store/profile'
import { $projectTree, projectRootCwd, requestStartWorkSession } from '@/store/projects'

export function startProjectChat(id: string): void {
  const cwd = projectRootCwd($projectTree.get().find(node => node.id === id))
  $askedProject.set(id)

  if (!cwd) {
    requestFreshSession()
  } else if (!frontUntouchedDraftTab(cwd)) {
    requestStartWorkSession(cwd, undefined, { openTab: true })
  }
}

/** A chat that has begun puts a request it starts in a new chat of the project (its own composer is in use). */
export function startProjectDraft(folder: null | string, draft: string): void {
  if (folder) {
    requestStartWorkSession(folder, draft, { openTab: true })
  }
}
