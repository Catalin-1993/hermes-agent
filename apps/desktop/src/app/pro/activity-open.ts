/** Brain (Pro Mode): what stands open in Activity, kept on this machine across launches. The page opens on where the
 *  work stands and what it made; everything under Details waits folded until it is asked for. */

import { persistentAtom } from '@/lib/persisted'
import { useStoreSelector } from '@/lib/use-session-slice'

import type { PaneOpen } from './pane-page'

/** The rows under Details, in their order on the page. */
export const ACTIVITY_DETAILS = ['screen', 'desktop', 'folder', 'routines', 'map', 'notes', 'steps', 'tools'] as const

export type ActivityPart = 'outputs' | 'progress' | (typeof ACTIVITY_DETAILS)[number]

const AT_FIRST: Partial<Record<ActivityPart, boolean>> = { outputs: true, progress: true }

const $open = persistentAtom<Partial<Record<ActivityPart, boolean>>>('hermes.desktop.activity-open.v1', {})

const isOpen = (map: Partial<Record<ActivityPart, boolean>>, part: ActivityPart) => map[part] ?? AT_FIRST[part] ?? false

export function useActivityPart(part: ActivityPart): PaneOpen {
  const open = useStoreSelector($open, map => isOpen(map, part))

  return { open, toggle: () => $open.set({ ...$open.get(), [part]: !open }) }
}

/** Every row under Details at once: folded while any of them stands open, else opened. */
export function useActivityDetails(): PaneOpen {
  const open = useStoreSelector($open, map => ACTIVITY_DETAILS.some(part => isOpen(map, part)))

  return {
    open,
    toggle: () => $open.set({ ...$open.get(), ...Object.fromEntries(ACTIVITY_DETAILS.map(part => [part, !open])) })
  }
}
