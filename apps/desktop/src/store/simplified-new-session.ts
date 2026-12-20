import { $portalShell } from './shell-variant'

/** Opens a chat with this window's own fresh draft, or with the agent the redesigned New-chat row
 *  targets; answers whether it opened one. */
type NewSessionCommand = () => boolean

/** Newest last. Brain (Pro Mode) mounts a second row in its menu, which comes and goes with the menu's width. */
const claimants: NewSessionCommand[] = []

/** The mounted redesigned sidebar's New-chat row claims the New session command while it is on
 *  screen; returns the release. The command answers whether it opened a chat, so a row that has
 *  nothing to start hands the chord back instead of eating it. */
export function claimSimplifiedNewSession(command: NewSessionCommand): () => void {
  claimants.push(command)

  return () => {
    const at = claimants.lastIndexOf(command)

    if (at >= 0) {
      claimants.splice(at, 1)
    }
  }
}

/** Runs the claimed command when the portal shell has one mounted; a `false` answer — no portal
 *  shell, no sidebar row mounted, or a row that could not open a chat — keeps the caller's own
 *  fresh-draft path, so the shortcut never dies on a sidebar it cannot reach. */
export function requestSimplifiedNewSession(): boolean {
  return $portalShell.get() && (claimants.at(-1)?.() ?? false)
}
