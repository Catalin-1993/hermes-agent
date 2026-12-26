/**
 * The workspace pane is the one host whose zone paints the page header
 * (#123597). These read the REAL `workspace` contribution registered by the
 * controller, render it through the real tree renderer, and check that a
 * `WorkspacePageHeaderControl` lands in that header — and renders inline
 * wherever the host context is absent.
 */
import { act, cleanup, render, screen, within } from '@testing-library/react'
import { type ReactNode, useEffect } from 'react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { group, split } from '@/components/pane-shell/tree/model'
import { paneChrome } from '@/components/pane-shell/tree/renderer/track-model'
import { TreeGroup } from '@/components/pane-shell/tree/renderer/tree-group'
import { $layoutTree, isPaneVisible, restoreTreePane } from '@/components/pane-shell/tree/store'
import { $overviewOpen, closeOverviewPane, OVERVIEW_PANE_ID } from '@/store/overview-pane'
import { $selectedStoredSessionId } from '@/store/session'
import { $shellChoice } from '@/store/shell-variant'
import { stubResizeObserver } from '@/test/jsdom'

import { $workspaceIsPage, WORKSPACE_PAGE_HEADER_AREA } from '../routes'

import { ContribWiringContext, WiredPane } from './context'
import type { WiringApi } from './types'
import { WorkspacePageHeaderControl } from './workspace-page-header'

const { registry } = await import('@/contrib/registry')

await import('./controller')

const workspace = () => registry.getArea('panes').find(c => c.id === 'workspace')!

const wiring = (chatRoutes: ReactNode) => ({ chatRoutes }) as unknown as WiringApi

const probe = (
  <WorkspacePageHeaderControl id="probe:ctl">
    <button type="button">probe-ctl</button>
  </WorkspacePageHeaderControl>
)

const workspaceZone = (chatRoutes: ReactNode) => (
  <MemoryRouter>
    <ContribWiringContext.Provider value={wiring(chatRoutes)}>
      <TreeGroup
        leftEdge
        node={{ active: 'workspace', id: 'main-zone', panes: ['workspace'], type: 'group' }}
        rightEdge
      />
    </ContribWiringContext.Provider>
  </MemoryRouter>
)

afterEach(() => {
  cleanup()
  act(() => $workspaceIsPage.set(false))
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it('keeps Overview folded when returning from another chat with a closed panel', () => {
  $shellChoice.set(true)
  $selectedStoredSessionId.set('fold-b')
  closeOverviewPane()
  $selectedStoredSessionId.set('fold-a')
  $layoutTree.set(split('row', [group(['workspace']), group([OVERVIEW_PANE_ID])]))
  try {
    restoreTreePane(OVERVIEW_PANE_ID)
    expect(isPaneVisible(OVERVIEW_PANE_ID)).toBe(true)
    const overview = registry.getArea('panes').find(c => c.id === OVERVIEW_PANE_ID)
    paneChrome(overview).onDragCollapse!()
    expect(isPaneVisible(OVERVIEW_PANE_ID)).toBe(false)
    $selectedStoredSessionId.set('fold-b')
    $selectedStoredSessionId.set('fold-a')
    expect(isPaneVisible(OVERVIEW_PANE_ID)).toBe(false)
    expect($overviewOpen.get()).toBe(false)
  } finally {
    closeOverviewPane()
    $layoutTree.set(null)
    $selectedStoredSessionId.set(null)
    $shellChoice.set(null)
  }
})

describe('workspace page header host', () => {
  it('projects a hosted control into the painted page header, not the pane body', () => {
    vi.stubGlobal('CSS', { escape: (value: string) => value })
    stubResizeObserver()
    act(() => $workspaceIsPage.set(true))

    const { container } = render(workspaceZone(probe))
    const header = container.querySelector<HTMLElement>('[data-panel-page-header]')

    expect(header).not.toBeNull()
    expect(within(header!).getAllByRole('button', { name: 'probe-ctl' })).toHaveLength(1)
    expect(screen.getAllByRole('button', { name: 'probe-ctl' })).toHaveLength(1)
    // One control stands in the header as its active tab.
    expect(header!.querySelector('[data-slot="pane-tab"][data-active="true"]')).not.toBeNull()
  })

  it('lets a bare control bring its own tabs instead of the active-tab shell', () => {
    vi.stubGlobal('CSS', { escape: (value: string) => value })
    stubResizeObserver()
    act(() => $workspaceIsPage.set(true))

    const bare = (
      <WorkspacePageHeaderControl bare id="probe:tabs">
        <div role="tablist">probe-tabs</div>
      </WorkspacePageHeaderControl>
    )

    const { container } = render(workspaceZone(bare))
    const header = container.querySelector<HTMLElement>('[data-panel-page-header]')

    expect(within(header!).getByRole('tablist').textContent).toBe('probe-tabs')
    expect(header!.querySelector('[data-slot="pane-tab"]')).toBeNull()
  })

  it('keeps one render identity and never remounts the pane across re-registration', () => {
    vi.stubGlobal('CSS', { escape: (value: string) => value })
    stubResizeObserver()

    let mounts = 0

    function MountCounter() {
      useEffect(() => {
        mounts += 1
      }, [])

      return <span>counter</span>
    }

    const render0 = workspace().render

    render(workspaceZone(<MountCounter />))

    act(() => $workspaceIsPage.set(true))
    expect(workspace().render).toBe(render0)
    act(() => $workspaceIsPage.set(false))
    expect(workspace().render).toBe(render0)

    const dispose = registry.register({ area: WORKSPACE_PAGE_HEADER_AREA, id: 'probe:area', render: () => null })
    act(() => $workspaceIsPage.set(true))
    act(() => dispose())

    expect(workspace().render).toBe(render0)
    expect(mounts).toBe(1)
  })

  it('renders inline and registers nothing outside the host (the HUD shape)', () => {
    const { container } = render(
      <ContribWiringContext.Provider value={wiring(probe)}>
        <WiredPane part="chatRoutes" />
      </ContribWiringContext.Provider>
    )

    expect(within(container).getAllByRole('button', { name: 'probe-ctl' })).toHaveLength(1)
    expect(registry.getArea(WORKSPACE_PAGE_HEADER_AREA)).toHaveLength(0)
  })
})

describe('a page drawn inside another page', () => {
  it("projects the front page's controls into the host's own header area, and keeps a kept-alive page inline", async () => {
    const { EmbeddedRoute } = await import('./embedded-route')
    const { Slot } = await import('@/contrib/react/slot')
    const { ROUTES_AREA } = await import('../routes')

    const page = (label: string) => () => (
      <WorkspacePageHeaderControl bare id={`probe:${label}`}>
        <button type="button">{label}</button>
      </WorkspacePageHeaderControl>
    )

    const disposers = [
      registry.register({ area: ROUTES_AREA, data: { path: '/front' }, id: 'front', render: page('front-ctl') }),
      registry.register({ area: ROUTES_AREA, data: { path: '/behind' }, id: 'behind', render: page('behind-ctl') })
    ]

    const { container } = render(
      <div>
        <header data-testid="host-header">
          <Slot area="host:page-header" />
        </header>
        <EmbeddedRoute headerArea="host:page-header" path="/front" />
        <div data-testid="behind">
          <EmbeddedRoute path="/behind" />
        </div>
      </div>
    )

    const header = within(screen.getByTestId('host-header'))

    expect(header.getAllByRole('button', { name: 'front-ctl' })).toHaveLength(1)
    expect(header.queryByRole('button', { name: 'behind-ctl' })).toBeNull()
    expect(within(screen.getByTestId('behind')).getAllByRole('button', { name: 'behind-ctl' })).toHaveLength(1)
    expect(within(container).getAllByRole('button', { name: 'front-ctl' })).toHaveLength(1)
    expect(registry.getArea(WORKSPACE_PAGE_HEADER_AREA)).toHaveLength(0)

    disposers.forEach(dispose => dispose())
  })
})
