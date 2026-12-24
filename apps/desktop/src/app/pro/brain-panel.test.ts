// @vitest-environment jsdom
/** Brain's side panel: Notifications, Activity and Menu are three views of its first page, each behind a button of its own. */
import { afterEach, beforeEach, expect, it } from 'vitest'

import { $overviewPaneVisible } from '@/app/redesign/developer-tool-panel'
import { group, split } from '@/components/pane-shell/tree/model'
import { $hiddenTreePanes, $layoutTree, isPaneVisible, revealTreePane } from '@/components/pane-shell/tree/store'
import { registry } from '@/contrib/registry'
import { $overviewOpen, closeOverviewPane, OVERVIEW_PANE_ID } from '@/store/overview-pane'
import { $proMode } from '@/store/pro-mode'
import { $shellChoice } from '@/store/shell-variant'

import { $brainPanelView, bindBrainPanelView, keepActivityInPanel, toggleBrainPanel } from './brain-panel'

let stops: (() => void)[] = []

beforeEach(() => {
  $shellChoice.set(true)
  $proMode.set(true)
  stops.push(
    registry.register({
      area: 'panes',
      data: { placement: 'right', uncloseable: true },
      id: OVERVIEW_PANE_ID,
      render: () => null
    })
  )
  bindBrainPanelView()
  $layoutTree.set(split('row', [group(['workspace']), group([OVERVIEW_PANE_ID, 'files'], { active: 'files' })]))
  $hiddenTreePanes.set(new Set([OVERVIEW_PANE_ID, 'files']))
})

afterEach(() => {
  stops.forEach(stop => stop())
  stops = []
  closeOverviewPane()
  $brainPanelView.set('activity')
  $hiddenTreePanes.set(new Set())
  $layoutTree.set(null)
  $proMode.set(false)
  $shellChoice.set(null)
})

it('opens each view from its button, swaps between them in place, and closes on the same button', () => {
  for (const view of ['activity', 'tools', 'notifications'] as const) {
    toggleBrainPanel(view)
    expect($overviewPaneVisible.get()).toBe(true)
    expect($brainPanelView.get()).toBe(view)
  }

  toggleBrainPanel('notifications')
  expect($overviewPaneVisible.get()).toBe(false)
})

it('gives the page back to Activity once something else is in front', () => {
  toggleBrainPanel('notifications')
  $hiddenTreePanes.set(new Set())
  revealTreePane('files')

  expect(isPaneVisible('files')).toBe(true)
  expect($brainPanelView.get()).toBe('activity')
})

it('keeps Activity in the panel whatever opened it, behind the page in front', async () => {
  stops.push(keepActivityInPanel())
  $hiddenTreePanes.set(new Set())
  revealTreePane('files')
  await Promise.resolve()

  expect($overviewOpen.get()).toBe(true)
  expect(isPaneVisible('files')).toBe(true)
})
