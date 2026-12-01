import { WorkspacePageHeaderControl } from '@hermes/plugin-sdk'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

// The real plugin context and registry, so Studio registers the way the loader registers it.
// eslint-disable-next-line no-restricted-imports
import { createPluginContext } from '@/contrib/plugin'
// eslint-disable-next-line no-restricted-imports
import { registry } from '@/contrib/registry'
// eslint-disable-next-line no-restricted-imports
import { applySidebarNavPrefs, SIDEBAR_NAV_PREFS_AREA } from '@/store/sidebar-nav'

import { $studioTab, $studioTool } from './navigation'
import { StudioPage } from './page'
import studio from './plugin'

const GATHERED_ROWS = ['whiteboard:nav', 'kanban:nav', 'workflows:nav', 'data:nav']

let disposers: (() => void)[] = []

function turnOn(id: string, register: (ctx: ReturnType<typeof createPluginContext>) => void) {
  const ctx = createPluginContext(id, dispose => disposers.push(dispose))
  register(ctx)
}

function turnOffAll() {
  for (const dispose of disposers.splice(0).reverse()) {
    dispose()
  }
}

/** A stand-in for a gathered plugin: its page, whose header control is its own toolbar. */
function fakeWhiteboard() {
  turnOn('whiteboard', ctx =>
    ctx.register({
      area: 'routes',
      data: { path: '/whiteboard' },
      id: 'page',
      render: () => (
        <>
          <WorkspacePageHeaderControl bare id="whiteboard:topbar">
            <button type="button">Group my notes</button>
          </WorkspacePageHeaderControl>
          <p>the whiteboard page</p>
        </>
      )
    })
  )
}

const renderPage = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <StudioPage />
    </QueryClientProvider>
  )

const sidebarRows = () =>
  applySidebarNavPrefs(
    [...GATHERED_ROWS, 'artifacts', 'studio:nav'].map(id => ({ id })),
    registry.getArea(SIDEBAR_NAV_PREFS_AREA)
  ).map(row => row.id)

beforeEach(() => {
  window.location.hash = '#/'
})

afterEach(() => {
  cleanup()
  turnOffAll()
  window.location.hash = '#/'
  $studioTab.set('home')
  $studioTool.set(null)
})

describe('Studio stands in for the plugins it gathers', () => {
  it('hides their sidebar rows while on, and they come back when it is turned off', () => {
    turnOn('studio', studio.register)

    expect(sidebarRows()).toEqual(['artifacts', 'studio:nav'])

    turnOffAll()

    expect(sidebarRows()).toEqual([...GATHERED_ROWS, 'artifacts', 'studio:nav'])
  })

  it("opens a gathered page's own address as its Studio tab", () => {
    turnOn('studio', studio.register)

    act(() => {
      window.location.hash = '#/data'
      window.dispatchEvent(new HashChangeEvent('hashchange'))
    })

    expect(window.location.hash).toBe('#/studio?tab=results')
    expect($studioTab.get()).toBe('results')
  })

  it('leaves the Library on its own page', () => {
    turnOn('studio', studio.register)

    act(() => {
      window.location.hash = '#/artifacts'
      window.dispatchEvent(new HashChangeEvent('hashchange'))
    })

    expect(window.location.hash).toBe('#/artifacts')
  })
})

describe('the Studio page', () => {
  it("draws a step's own page in its tab", () => {
    turnOn('studio', studio.register)
    fakeWhiteboard()
    $studioTab.set('idea')

    renderPage()

    const panel = screen.getByRole('tabpanel')
    expect(within(panel).getByText('the whiteboard page')).toBeTruthy()
  })

  it("puts the front step's own row in Studio's header row, and takes it out when another place is in front", () => {
    turnOn('studio', studio.register)
    fakeWhiteboard()
    $studioTab.set('idea')

    const { container } = renderPage()
    const row = () => container.querySelector<HTMLElement>('[data-studio-page-row]')!

    expect(within(row()).getByRole('button', { name: 'Group my notes' })).toBeTruthy()
    expect(screen.getAllByRole('button', { name: 'Group my notes' })).toHaveLength(1)

    act(() => $studioTab.set('home'))

    expect(within(row()).queryByRole('button', { name: 'Group my notes' })).toBeNull()
    // Kept alive behind Home, its row stays with it, inline and hidden.
    const idea = container.querySelector<HTMLElement>('[data-studio-tab="idea"]')!

    expect(idea.classList.contains('hidden')).toBe(true)
    expect(within(idea).getByRole('button', { name: 'Group my notes', hidden: true })).toBeTruthy()
  })

  it('says a step is off, with the way to its switch, while its plugin is not on', () => {
    turnOn('studio', studio.register)
    $studioTab.set('idea')

    renderPage()

    const panel = screen.getByRole('tabpanel')
    expect(within(panel).getByText('Whiteboard is off')).toBeTruthy()
    expect(within(panel).getByRole('button', { name: 'Turn on in Plugins' })).toBeTruthy()
  })

  it('keeps a tab it has opened alive behind the next one', () => {
    turnOn('studio', studio.register)
    fakeWhiteboard()
    $studioTab.set('idea')

    renderPage()
    act(() => $studioTab.set('home'))

    expect(screen.getByText('the whiteboard page', { selector: 'p' })).toBeTruthy()
    expect(screen.getAllByRole('tabpanel', { hidden: true })).toHaveLength(2)
  })

  it("opens a plugin's whole page over the place the owner is on, and Back returns to it", () => {
    turnOn('studio', studio.register)
    turnOn('kanban', ctx =>
      ctx.register({ area: 'routes', data: { path: '/kanban' }, id: 'page', render: () => <p>the kanban page</p> })
    )
    $studioTab.set('work')

    renderPage()
    // The zones offer it (the Work zone's Full Kanban); here, its address.
    act(() => {
      window.location.hash = '#/studio?tab=work&tool=kanban'
      window.dispatchEvent(new HashChangeEvent('hashchange'))
    })
    expect(screen.getByText('the kanban page')).toBeTruthy()

    act(() => screen.getByRole('button', { name: 'Back' }).click())
    act(() => window.dispatchEvent(new HashChangeEvent('hashchange')))

    expect(window.location.hash).toBe('#/studio?tab=work')
    expect($studioTool.get()).toBeNull()
  })
})
