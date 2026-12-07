import { useStore } from '@nanostores/react'
import { computed } from 'nanostores'

import { $portalPreferred, setPortalPreferred } from './shell-variant'

/**
 * Brain: Pro Mode — the one switch (Settings, at the foot of the left rail) between the community app and Brain.
 * Off: the community's interface (the redesigned shell, with its Agents section), as close to the original as the
 * fork gets. On: Brain's interface and everything Brain adds on top — the + menu tiles and jobs, the model menu's
 * Context / Usage, Identity in the profile menu and the Pro panel on the right (Board · Screen · Changes · Context).
 * It is the shell choice read the other way round, so the two can never disagree; off is the default.
 */
export const $proMode = computed($portalPreferred, portal => !portal)

export function setProMode(on: boolean): void {
  setPortalPreferred(!on)
}

export const useProMode = (): boolean => useStore($proMode)
