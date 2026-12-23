/**
 * Brain (Pro Mode): what the side panel's first tab shows. The three lines open Activity; the panel's own button opens
 * the tools menu (tools-menu.tsx) in the same place, full height. Each button closes the panel when it is pressed
 * again, and the menu gives the tab back to Activity as soon as something else is in front.
 */

import { atom, computed } from 'nanostores'

import {
  $builtInToolOpen,
  $developerToolShown,
  $overviewPaneVisible,
  toggleDeveloperToolPanel,
  toggleOverviewPane
} from '@/app/redesign/developer-tool-panel'
import { $overviewOpen, openOverviewPane } from '@/store/overview-pane'

export type BrainPanelView = 'activity' | 'tools'

export const $brainPanelView = atom<BrainPanelView>('activity')

export function toggleBrainPanel(view: BrainPanelView): void {
  const showing = $overviewPaneVisible.get()

  if (showing && $brainPanelView.get() !== view) {
    $brainPanelView.set(view)

    return
  }

  // Closed, the panel takes every page it holds with it; opened again, they come back behind the one asked for.
  if (showing || !$developerToolShown.get()) {
    toggleDeveloperToolPanel()
  }

  // Another page came to the front, or there is no panel here to close, only a sheet over a narrow window.
  if ($overviewPaneVisible.get() === showing) {
    toggleOverviewPane()
  }

  if (!showing) {
    $brainPanelView.set(view)
  }
}

/** The menu is a way to somewhere, not a place: out of sight, the tab is Activity again. */
export function bindBrainPanelView(): void {
  $brainPanelView.subscribe(view => document.documentElement.toggleAttribute('data-brain-tools', view === 'tools'))
  $overviewPaneVisible.listen(visible => {
    if (!visible) {
      $brainPanelView.set('activity')
    }
  })
}

const $activityMissing = computed([$builtInToolOpen, $overviewOpen], (open, activity) => open && !activity)

/** Activity is the panel's first page, whatever opened the panel: a tool's key, an agent's Browser page, the tools a
 *  chat had open at the last launch. It joins behind the page in front, once the change has settled: a panel closed
 *  page by page stays closed. */
export function keepActivityInPanel(): () => void {
  return $activityMissing.subscribe(missing => {
    if (missing) {
      queueMicrotask(() => $activityMissing.get() && openOverviewPane())
    }
  })
}
