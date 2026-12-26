import { useStore } from '@nanostores/react'
import { atom, computed } from 'nanostores'

import { Codecs, persistentAtom } from '@/lib/persisted'

import { $proMode } from './pro-mode'

/** Brain (Pro Mode): whether the installed apps stand in a menu of their own, opened beside the chat bar (Settings ›
 *  Appearance). Off, each is a row of the left menu. */
export const $appsMenu = persistentAtom<boolean>('hermes.desktop.apps-menu.v1', true, Codecs.bool)

/** The Apps menu holds the installed apps. */
export const $appsInMenu = computed([$proMode, $appsMenu], (pro, menu) => pro && menu)

export const useAppsInMenu = (): boolean => useStore($appsInMenu)

export function setAppsMenu(on: boolean): void {
  $appsMenu.set(on)
}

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
