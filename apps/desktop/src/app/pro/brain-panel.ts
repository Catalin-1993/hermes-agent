/**
 * Brain (Pro Mode): what the side panel's first tab shows. The three lines open Activity; the panel's own button opens
 * the tools menu (tools-menu.tsx) in the same place, full height. Each button closes the panel when it is pressed
 * again, and the menu gives the tab back to Activity as soon as something else is in front.
 */

import { atom } from 'nanostores'

import { $overviewPaneVisible, toggleOverviewPane } from '@/app/redesign/developer-tool-panel'

export type BrainPanelView = 'activity' | 'tools'

export const $brainPanelView = atom<BrainPanelView>('activity')

export function toggleBrainPanel(view: BrainPanelView): void {
  const showing = $overviewPaneVisible.get()
  const same = $brainPanelView.get() === view

  if (showing && !same) {
    $brainPanelView.set(view)

    return
  }

  toggleOverviewPane()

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
