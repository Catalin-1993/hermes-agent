import { act, cleanup, createEvent, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, expect, it, vi } from 'vitest'

import { group, split } from '@/components/pane-shell/tree/model'
import { $layoutTree, noteActiveTreeGroup } from '@/components/pane-shell/tree/store'
import { RootTooltipProvider } from '@/components/ui/tooltip'
import { registry } from '@/contrib/registry'
import { en } from '@/i18n/en'
import { setAppsMenu } from '@/store/brain-apps'
import { $interfaceMode, setInterfaceMode } from '@/store/interface-mode'
import { $proMode } from '@/store/pro-mode'
import { SIDEBAR_NAV_PREFS_AREA } from '@/store/sidebar-nav'

import { AppContextMenu } from '../../context-menu/app-context-menu'
import { $contextMenu } from '../../context-menu/store'
import { ROUTES_AREA, SIDEBAR_NAV_AREA } from '../../routes'

import { SimplifiedGlobalNav } from './simplified-global-nav'

afterEach(() => {
  cleanup()
  $layoutTree.set(null)
  noteActiveTreeGroup(null)
})

// Each destination is picked from another one: the open destination's button folds its panel instead.
it.each([
  [en.simplifiedAgents.chats, '/', '/artifacts'],
  [en.profiles.title, '/profiles', '/'],
  ['Hermes Market', '/capabilities', '/'],
  [en.simplifiedAgents.library, '/artifacts', '/'],
  [en.cron.title, '/cron', '/']
])('navigates from the core %s destination to %s without plugin pages', (label, route, from) => {
  const onNavigate = vi.fn()
  render(
    <MemoryRouter initialEntries={[from]}>
      <RootTooltipProvider>
        <SimplifiedGlobalNav onNavigate={onNavigate} />
      </RootTooltipProvider>
    </MemoryRouter>
  )
  fireEvent.click(screen.getByRole('button', { name: label }))
  expect(onNavigate).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ route }))
})

it('keeps plugin pages reachable and respects visibility, preferences, and unloading', () => {
  const previousMode = $interfaceMode.get()
  setInterfaceMode('simple')

  const dispose = registry.registerMany([
    { area: ROUTES_AREA, id: 'test-board-route', data: { path: '/board' }, render: () => null },
    {
      area: SIDEBAR_NAV_AREA,
      id: 'test-board',
      source: 'plugin:test-plugin',
      data: { label: 'Test board', path: '/board' }
    },
    {
      area: SIDEBAR_NAV_AREA,
      id: 'test-advanced',
      data: { label: 'Advanced page', path: '/advanced', tier: 'advanced' }
    },
    { area: SIDEBAR_NAV_AREA, id: 'test-hidden', data: { label: 'Hidden page', path: '/hidden' } },
    { area: SIDEBAR_NAV_AREA, id: 'test-invalid', data: { label: 'Invalid page', path: 'invalid' } },
    { area: SIDEBAR_NAV_PREFS_AREA, id: 'test-prefs', data: { hide: ['test-hidden'] } }
  ])

  try {
    const onNavigate = vi.fn()
    render(
      <MemoryRouter initialEntries={['/board']}>
        <RootTooltipProvider>
          <SimplifiedGlobalNav onNavigate={onNavigate} />
        </RootTooltipProvider>
      </MemoryRouter>
    )
    const capabilities = screen.getByRole('button', { name: 'Hermes Market' })
    expect(capabilities.hasAttribute('aria-current')).toBe(false)
    expect(screen.queryByRole('button', { name: 'Advanced page' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Hidden page' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Invalid page' })).toBeNull()
    const board = screen.getByRole('button', { name: 'Test board' })
    expect(board.getAttribute('aria-current')).toBe('page')
    expect(screen.getByRole('button', { name: 'Chats' }).hasAttribute('aria-current')).toBe(false)
    act(() => {
      $layoutTree.set(
        split('row', [
          group(['workspace'], { id: 'workspace-group' }),
          group(['session-tile:chat-one'], { id: 'chat-group' })
        ])
      )
      noteActiveTreeGroup('chat-group')
    })
    expect(board.hasAttribute('aria-current')).toBe(false)
    act(() => noteActiveTreeGroup('workspace-group'))
    expect(board.getAttribute('aria-current')).toBe('page')
    fireEvent.click(board)
    expect(onNavigate).toHaveBeenCalledWith(expect.objectContaining({ route: '/board' }))
    act(dispose)
    expect(screen.queryByRole('button', { name: 'Test board' })).toBeNull()
  } finally {
    cleanup()
    dispose()
    setInterfaceMode(previousMode)
  }
})

it('right-clicking a rail destination opens no menu, not even the app-wide one', () => {
  const dispose = registry.register({
    area: SIDEBAR_NAV_AREA,
    id: 'plain:page',
    source: 'plugin:plain',
    data: { label: 'Plain', path: '/plain' }
  })

  const desktopWindow = window as unknown as { hermesDesktop?: Window['hermesDesktop'] }
  const previousBridge = desktopWindow.hermesDesktop

  desktopWindow.hermesDesktop = {
    openExternal: vi.fn().mockResolvedValue(undefined),
    writeClipboard: vi.fn().mockResolvedValue(true)
  } as unknown as Window['hermesDesktop']

  try {
    render(
      <MemoryRouter>
        <RootTooltipProvider>
          <AppContextMenu />
          <SimplifiedGlobalNav onNavigate={vi.fn()} />
        </RootTooltipProvider>
      </MemoryRouter>
    )

    for (const name of ['Plain', en.simplifiedAgents.library, en.simplifiedAgents.chats]) {
      const event = createEvent.contextMenu(screen.getByRole('button', { name }))

      fireEvent(screen.getByRole('button', { name }), event)
      expect(event.defaultPrevented).toBe(true)
    }

    expect($contextMenu.get()).toBeNull()
    expect(screen.queryByRole('menu')).toBeNull()
  } finally {
    cleanup()
    dispose()
    desktopWindow.hermesDesktop = previousBridge
  }
})

const railLabels = () =>
  [
    ...screen
      .getByRole('navigation')
      .querySelectorAll('[data-slot="rail-core"] button, [data-slot="rail-plugins"] button, .portal-rail-foot button')
  ].map(button => button.getAttribute('aria-label'))

it('applies nav preferences to the rail’s core destinations as classic does to its nav rows', () => {
  const dispose = registry.registerMany([
    { area: SIDEBAR_NAV_AREA, id: 'mgr:board', source: 'plugin:mgr', data: { label: 'Board', path: '/board' } },
    {
      area: SIDEBAR_NAV_PREFS_AREA,
      id: 'mgr:prefs',
      source: 'plugin:mgr',
      // `chat`, `profiles` and `settings` name no movable row: inert, like ids classic has no row for.
      data: { hide: ['cron', 'capabilities', 'chat', 'profiles', 'settings'], order: ['mgr:board', 'artifacts'] }
    }
  ])

  try {
    render(
      <MemoryRouter>
        <RootTooltipProvider>
          <SimplifiedGlobalNav onNavigate={vi.fn()} />
        </RootTooltipProvider>
      </MemoryRouter>
    )

    expect(railLabels()).toEqual([
      en.simplifiedAgents.chats,
      en.profiles.title,
      'Board',
      en.simplifiedAgents.library,
      // Connections and Hermes Market both host setup surfaces; Hermes Market is never hidden.
      'Connections',
      'Hermes Market',
      en.commandCenter.settings
    ])
    act(dispose)
    expect(railLabels()).toEqual([
      en.simplifiedAgents.chats,
      en.profiles.title,
      'Connections',
      'Hermes Market',
      en.simplifiedAgents.library,
      en.cron.title,
      en.commandCenter.settings
    ])
  } finally {
    cleanup()
    dispose()
  }
})

it('marks a plugin destination open on its nested routes, not on a sibling prefix', () => {
  const dispose = registry.register({
    area: SIDEBAR_NAV_AREA,
    id: 'nested:board',
    source: 'plugin:nested',
    data: { label: 'Board', path: '/board' }
  })

  try {
    for (const [path, open] of [
      ['/board/cards/42', true],
      ['/boardroom', false]
    ] as const) {
      render(
        <MemoryRouter initialEntries={[path]}>
          <RootTooltipProvider>
            <SimplifiedGlobalNav onNavigate={vi.fn()} />
          </RootTooltipProvider>
        </MemoryRouter>
      )
      expect(screen.getByRole('button', { name: 'Board' }).getAttribute('aria-current')).toBe(open ? 'page' : null)
      cleanup()
    }
  } finally {
    dispose()
  }
})

it('separates plugin destinations behind a horizontal divider and scrollable plugin group', () => {
  const mountNav = () =>
    render(
      <MemoryRouter initialEntries={['/']}>
        <RootTooltipProvider>
          <SimplifiedGlobalNav onNavigate={vi.fn()} />
        </RootTooltipProvider>
      </MemoryRouter>
    )

  // Without plugins: no plugin divider and no plugin scroll container.
  const initial = mountNav()
  expect(initial.container.querySelector("[data-slot='rail-divider']")).toBeNull()
  expect(initial.container.querySelector("[data-slot='rail-plugins']")).toBeNull()
  cleanup()

  const dispose = registry.registerMany([
    {
      area: SIDEBAR_NAV_AREA,
      id: 'p:board',
      source: 'plugin:p',
      data: { codicon: 'project', label: 'Board', path: '/board' }
    },
    {
      area: SIDEBAR_NAV_AREA,
      id: 'p:notes',
      source: 'plugin:p',
      data: { codicon: 'note', label: 'Notes', path: '/notes' }
    }
  ])

  try {
    const { container } = mountNav()
    const divider = container.querySelector<HTMLElement>("[data-slot='rail-divider']")!
    const core = container.querySelector<HTMLElement>("[data-slot='rail-core']")
    const plugins = container.querySelector<HTMLElement>("[data-slot='rail-plugins']")

    expect(core).toBeTruthy()
    expect(plugins).toBeTruthy()
    expect(plugins?.className).toContain('portal-rail-plugins')
    expect(plugins?.className).toContain('scroll-fade-y')
    expect(within(core!).queryByRole('button', { name: 'Board' })).toBeNull()
    expect(
      within(plugins!)
        .getAllByRole('button')
        .map(b => b.getAttribute('aria-label'))
    ).toEqual(['Board', 'Notes'])
    expect(core!.compareDocumentPosition(divider) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(divider.compareDocumentPosition(plugins!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  } finally {
    cleanup()
    dispose()
  }
})

// Brain (Pro Mode): the rail wears Brain's name, a page that replaces a core destination takes its place among the
// core rows (Automations where Routines stood), and Settings moves to the gear beside the profile button.
it('puts Brain’s name, Automations in Routines’ place and no Settings row on the rail under Pro Mode', () => {
  const dispose = registry.registerMany([
    { area: ROUTES_AREA, id: 'test-automations-route', data: { path: '/automations' }, render: () => null },
    {
      area: SIDEBAR_NAV_AREA,
      id: 'test-automations',
      data: { codicon: 'zap', label: 'Automations', path: '/automations', replaces: 'cron' }
    },
    { area: SIDEBAR_NAV_AREA, id: 'test-board', data: { label: 'Test board', path: '/board' } }
  ])
  const show = () =>
    render(
      <MemoryRouter>
        <RootTooltipProvider>
          <SimplifiedGlobalNav onNavigate={vi.fn()} />
        </RootTooltipProvider>
      </MemoryRouter>
    )
  const coreLabels = () =>
    within(window.document.querySelector('[data-slot="rail-core"]') as HTMLElement)
      .getAllByRole('button')
      .map(button => button.getAttribute('aria-label') ?? button.textContent)

  try {
    show()
    expect(screen.getByText('Hermes Agent')).toBeTruthy()
    expect(coreLabels()).toContain(en.cron.title)
    expect(coreLabels()).not.toContain('Automations')
    expect(window.document.querySelector('[data-slot="global-nav-settings"]')).not.toBeNull()
    cleanup()

    act(() => $proMode.set(true))
    show()
    expect(screen.getByText(en.sidebar.projectName)).toBeTruthy()
    expect(coreLabels()).not.toContain(en.cron.title)
    // New chat stands above the menu's one scroll; the list under it is its owner's to arrange
    // (app/pro/brain-rail-list.tsx). Until then it opens with automations and the library, and any other plugin page is
    // the Apps menu's (app/pro/brain-apps-menu.tsx). Agents, Connections and Hermes Market live in the agent menu at the foot.
    const scroll = window.document.querySelector('[data-slot="brain-menu-scroll"]') as HTMLElement
    expect(scroll.previousElementSibling?.matches('.brain-new-chat')).toBe(true)
    expect(scroll.querySelector('[data-slot="rail-core"]')).not.toBeNull()
    expect(coreLabels().slice(0, 2)).toEqual(['Automations', en.simplifiedAgents.library])
    expect(coreLabels()).not.toContain(en.profiles.title)
    expect(screen.queryByText('Test board')).toBeNull()
    expect(window.document.querySelector('[data-slot="rail-plugins"]')).toBeNull()
    expect(window.document.querySelector('[data-slot="global-nav-settings"]')).toBeNull()

    // Without the Apps menu the same page is a row of the menu, after the core ones.
    act(() => setAppsMenu(false))
    expect(coreLabels().slice(0, 2)).toEqual(['Automations', en.simplifiedAgents.library])
    expect(coreLabels()).toContain('Test board')
  } finally {
    act(() => setAppsMenu(true))
    act(() => $proMode.set(false))
    act(dispose)
  }
})
