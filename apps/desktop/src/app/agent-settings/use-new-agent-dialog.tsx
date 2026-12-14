/**
 * New agent from a surface with a button of its own (a project's team, the Kanban team, a plugin through the SDK).
 * The dialog module loads on first use, so the SDK barrel does not pull the agent dialogs (and the stores and Bot
 * Mode they read) into its import graph.
 */

import { lazy, Suspense, useState } from 'react'

const LazyNewAgentDialog = lazy(() => import('./new-agent-dialog'))

/** `open()` shows the New agent dialog for the window's machine and profile; once the agent is made its page opens.
 *  Render `dialogs` beside the button. */
export function useNewAgentDialog() {
  const [opened, setOpened] = useState(0)

  return {
    dialogs: opened > 0 && (
      <Suspense fallback={null}>
        <LazyNewAgentDialog key={opened} onClose={() => setOpened(0)} />
      </Suspense>
    ),
    open: () => setOpened(count => count + 1)
  }
}
