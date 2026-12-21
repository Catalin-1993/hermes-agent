import { useStore } from '@nanostores/react'
import { computed } from 'nanostores'

import { Codecs, persistentAtom } from '@/lib/persisted'

import { provideBrainPresentation } from './shell-presentation'
import { $portalShell, $shellChoice } from './shell-variant'

/**
 * Brain: Pro Mode — the one switch (Settings, at the foot of the left rail) for everything Brain adds on top of the
 * community app. Brain is built on the community's interface (the redesigned shell, with its Agents section); Pro Mode
 * only adds Brain's pieces into it, each in its zone. Off (the default) is the community app as it ships.
 */
const PRO_MODE_KEY = 'hermes.desktop.pro-mode.v2'

export const $proMode = persistentAtom<boolean>(PRO_MODE_KEY, false, Codecs.bool)

provideBrainPresentation($proMode)

export function setProMode(on: boolean): void {
  $proMode.set(on)
}

export const useProMode = (): boolean => useStore($proMode)

/**
 * Whether the chat bar is Brain's own (its "+" menu with the Agents submenu and Brain's jobs, its pills and their
 * places): always in the classic interface, and in the community interface while Pro Mode is on. Off, the community
 * interface keeps its own chat bar as it ships.
 */
export const $brainComposer = computed([$proMode, $portalShell], (pro, portal) => pro || !portal)

export const useBrainComposer = (): boolean => useStore($brainComposer)

/** Mirrors Pro Mode onto `<html data-pro-mode>`, so Brain's own paint (its rails' gradient — app/pro/pro-surfaces.css)
 *  follows the switch; called once at boot, before the first render. */
export function installProModeAttribute(root: HTMLElement = window.document.documentElement): () => void {
  return $proMode.subscribe(on => root.toggleAttribute('data-pro-mode', on))
}

/**
 * Once per machine, at boot: the previous Pro Mode WAS the classic shell (it stored the shell choice `false`). Carry
 * that over as Pro Mode on, and hand the shell back to the community default, so an update lands in the same place
 * on the new base. Runs only while Pro Mode has never been stored.
 */
export function installProModeMigration(storage: Pick<Storage, 'getItem'> = window.localStorage): void {
  if (storage.getItem(PRO_MODE_KEY) !== null) {
    return
  }

  const wasClassic = $shellChoice.get() === false

  if (wasClassic) {
    $shellChoice.set(null)
  }

  $proMode.set(wasClassic)
}
