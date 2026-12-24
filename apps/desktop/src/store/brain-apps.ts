import { atom } from 'nanostores'

import { Codecs, persistentAtom } from '@/lib/persisted'

/** Brain (Pro Mode): the button the Apps menu was opened from, which the focus goes back to; null while it is shut.
 *  Every chat bar has a button and the window has one menu (app/pro/brain-apps-menu.tsx). */
export const $brainAppsOpener = atom<HTMLElement | null>(null)

/** One row of the menu. */
export const RECENT_APPS_LIMIT = 5

/** Apps by when they were last on screen, newest first. An app that is off keeps its place for when it is back. */
export const $recentApps = persistentAtom<string[]>('hermes.desktop.recent-apps.v1', [], Codecs.stringArray)

export function noteAppOpened(id: string): void {
  const recent = $recentApps.get()

  if (recent[0] !== id) {
    $recentApps.set([id, ...recent.filter(entry => entry !== id)].slice(0, RECENT_APPS_LIMIT * 2))
  }
}
