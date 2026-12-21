/** Brain (Pro Mode): the corner's two doors to the side panel, and what the panel's menu opens. */
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { $overviewPaneVisible } from '@/app/redesign/developer-tool-panel'
import { group, split } from '@/components/pane-shell/tree/model'
import {
  $collapsedTreeSides,
  $hiddenTreePanes,
  $layoutTree,
  isPaneVisible,
  setTreePaneHidden
} from '@/components/pane-shell/tree/store'
import { RootTooltipProvider } from '@/components/ui/tooltip'
import { $focusedProject, PROJECT_PANEL_AREA, type ProjectPanelMenu } from '@/contrib/project-panel'
import { registry } from '@/contrib/registry'
import { en } from '@/i18n/en'
import { setInterfaceMode } from '@/store/interface-mode'
import { OVERVIEW_PANE_ID } from '@/store/overview-pane'
import { setProMode } from '@/store/pro-mode'
import { $shellChoice } from '@/store/shell-variant'
import { $sideConversationOpener } from '@/store/side-chat'

import { $brainPanelView, bindBrainPanelView } from './brain-panel'
import { BrainPanelButton, BrainToolsMenu } from './tools-menu'

bindBrainPanelView()

const pane = (id: string, placement = 'right') =>
  registry.register({ area: 'panes', data: { placement }, id, render: () => null })

let stops: (() => void)[] = []

beforeEach(() => {
  $shellChoice.set(true)
  setInterfaceMode('advanced')
  setProMode(true)
  stops = [pane('workspace', 'main'), pane(OVERVIEW_PANE_ID), pane('test-project')]
  $layoutTree.set(split('row', [group(['workspace']), group([OVERVIEW_PANE_ID, 'test-project'])]))
  $collapsedTreeSides.set(new Set(['right']))
})

afterEach(() => {
  cleanup()
  act(() => {
    stops.forEach(stop => stop())
    setProMode(false)
    $sideConversationOpener.set(null)
    $layoutTree.set(null)
    $hiddenTreePanes.set(new Set())
    $collapsedTreeSides.set(new Set())
    $brainPanelView.set('activity')
  })
  vi.restoreAllMocks()
})

const corner = () =>
  render(
    <RootTooltipProvider>
      <BrainPanelButton view="activity" />
      <BrainPanelButton view="tools" />
    </RootTooltipProvider>
  )

const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const showing = () => ($overviewPaneVisible.get() ? $brainPanelView.get() : null)

it('opens Activity from the three lines and the menu from the panel button, each closing on a second press', () => {
  corner()

  press(en.pro.tabs.activity)
  expect(showing()).toBe('activity')

  // The other button swaps what the open panel shows, without closing it.
  press(en.pro.menu)
  expect(showing()).toBe('tools')
  expect(screen.getByRole('button', { name: en.pro.menu }).getAttribute('aria-pressed')).toBe('true')

  press(en.pro.menu)
  expect(showing()).toBeNull()

  // Closed, the panel button lands on the menu again, and the three lines on Activity.
  press(en.pro.menu)
  expect(showing()).toBe('tools')
  press(en.pro.menu)
  press(en.pro.tabs.activity)
  expect(showing()).toBe('activity')
})

it('gives the tab back to Activity once something else is in front', () => {
  corner()
  press(en.pro.menu)
  act(() => setTreePaneHidden(OVERVIEW_PANE_ID, true))

  expect($brainPanelView.get()).toBe('activity')
})

it('lists every tool and the window’s layout, and a side conversation takes the menu’s room', () => {
  const beside = vi.fn()
  $sideConversationOpener.set(beside)
  corner()
  press(en.pro.menu)
  render(<BrainToolsMenu />)

  for (const name of [en.sidebar.files, 'Browser', 'Terminal', 'Review', en.titlebar.layoutEditor]) {
    expect(screen.getByRole('button', { name })).toBeTruthy()
  }

  press(en.pro.tools.sideConversation)
  expect(beside).toHaveBeenCalledOnce()
  expect(showing()).toBeNull()
})

it('lists the project’s doors only in a project, and brings its panel forward for one that opens there', () => {
  const setup = vi.fn()
  stops.push(
    registry.register({
      area: PROJECT_PANEL_AREA,
      data: {
        menu: [{ icon: 'settings', id: 'setup', inPanel: true, label: 'Setup', run: setup }],
        paneId: 'test-project'
      } satisfies ProjectPanelMenu,
      id: 'test-project-panel'
    })
  )
  corner()
  press(en.pro.menu)
  render(<BrainToolsMenu />)
  expect(screen.queryByRole('button', { name: 'Setup' })).toBeNull()

  vi.spyOn($focusedProject, 'get').mockReturnValue({ id: 'p1' } as ReturnType<typeof $focusedProject.get>)
  cleanup()
  render(<BrainToolsMenu />)
  press('Setup')

  expect(setup).toHaveBeenCalledOnce()
  expect(isPaneVisible('test-project')).toBe(true)
})
