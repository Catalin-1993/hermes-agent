import { computed } from 'nanostores'

import { Codecs, persistentAtom } from '@/lib/persisted'

import { $introSplash, setIntroSplash } from './intro-splash'
import { $proMode } from './pro-mode'

/** Brain (Pro Mode): whether an empty chat opens on the day's list instead of the brain and its greeting. */
export const $dayDashboard = persistentAtom<boolean>('hermes.desktop.day-dashboard.v1', false, Codecs.bool)

export type HomeFace = 'brain' | 'dashboard' | 'none'

/**
 * What an empty chat shows. One place, one face: the dashboard stands in for the brain while it is on, and the
 * brain's own choice is left as it was, so turning the dashboard (or Pro Mode) off brings back the page from before.
 */
export const $homeFace = computed([$proMode, $dayDashboard, $introSplash], (pro, dashboard, splash): HomeFace => {
  if (pro && dashboard) {
    return 'dashboard'
  }

  return splash ? 'brain' : 'none'
})

export function setDayDashboard(on: boolean): void {
  $dayDashboard.set(on)
}

/** The brain's switch. Asking for the brain is asking for it on the page, so it takes the dashboard's place. */
export function setBrainFace(on: boolean): void {
  if (on) {
    setDayDashboard(false)
  }

  setIntroSplash(on)
}
