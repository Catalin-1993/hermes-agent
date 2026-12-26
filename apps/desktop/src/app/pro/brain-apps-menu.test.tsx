import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, useLocation, useNavigate } from 'react-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { RootTooltipProvider } from '@/components/ui/tooltip'
import { registry } from '@/contrib/registry'
import { $brainAppsOpener, $recentApps, setAppsMenu } from '@/store/brain-apps'
import { $proMode } from '@/store/pro-mode'
import { $shellChoice } from '@/store/shell-variant'
import { SIDEBAR_NAV_PREFS_AREA } from '@/store/sidebar-nav'
import type * as WindowsStore from '@/store/windows'

import { ROUTES_AREA, SIDEBAR_NAV_AREA } from '../routes'

import { BrainAppsButton } from './brain-apps-button'
import { BrainAppsMenu } from './brain-apps-menu'

const isAuxiliaryWindow = vi.hoisted(() => vi.fn(() => false))

vi.mock('@/store/windows', async importOriginal => ({
  ...(await importOriginal<typeof WindowsStore>()),
  isAuxiliaryWindow
}))

const page = (id: string, label: string, extra = {}) => [
  { area: ROUTES_AREA, id: `${id}-route`, data: { path: `/${id}` }, render: () => null },
  { area: SIDEBAR_NAV_AREA, id, data: { label, path: `/${id}`, ...extra } }
]

function Window() {
  const navigate = useNavigate()

  return (
    <RootTooltipProvider>
      <BrainAppsButton guidedChat={false} hudMode={false} />
      <BrainAppsMenu onNavigate={app => navigate(app.route)} />
      <output>{useLocation().pathname}</output>
    </RootTooltipProvider>
  )
}

const mount = (route = '/') =>
  render(
    <MemoryRouter initialEntries={[route]}>
      <Window />
    </MemoryRouter>
  )

const button = () => screen.getByRole('button', { name: 'Apps' })
const search = () => screen.getByRole('textbox', { name: 'Search apps' })
const names = (list: string) =>
  within(screen.getByRole('list', { name: list }))
    .getAllByRole('button')
    .map(tile => tile.textContent)
const path = () => window.document.querySelector('output')?.textContent

let dispose = () => {}

beforeEach(() => {
  isAuxiliaryWindow.mockReturnValue(false)
  $proMode.set(true)
  $shellChoice.set(true)
  dispose = registry.registerMany([
    ...page('streaming', 'Streaming'),
    ...page('portfolio', 'Portfolio'),
    ...page('automations', 'Automations', { replaces: 'cron' }),
    ...page('gathered', 'Gathered'),
    { area: SIDEBAR_NAV_PREFS_AREA, id: 'prefs', data: { hide: ['gathered'] } }
  ])
})

afterEach(() => {
  cleanup()
  act(() => {
    dispose()
    $brainAppsOpener.set(null)
    $recentApps.set([])
    setAppsMenu(true)
    $proMode.set(false)
    $shellChoice.set(null)
  })
})

it('shows every installed app that has no row in the left menu, and those installed while it is open', () => {
  mount()
  fireEvent.click(button())
  expect(names('All apps')).toEqual(['Portfolio', 'Streaming'])
  expect(screen.queryByRole('list', { name: 'Recently used' })).toBeNull()

  let remove = () => {}
  act(() => void (remove = registry.registerMany(page('notes', 'Notes'))))
  expect(names('All apps')).toEqual(['Notes', 'Portfolio', 'Streaming'])
  act(remove)
})

it('opens an app and remembers it, however its page was reached', () => {
  mount('/portfolio')
  fireEvent.click(button())
  fireEvent.click(within(screen.getByRole('list', { name: 'All apps' })).getByRole('button', { name: 'Streaming' }))
  expect(path()).toBe('/streaming')
  expect(screen.queryByRole('dialog')).toBeNull()

  fireEvent.click(button())
  expect(names('Recently used')).toEqual(['Streaming', 'Portfolio'])
})

it('searches from the keyboard: Enter opens the first match, and a name nobody has says so', () => {
  mount()
  fireEvent.click(button())
  expect(window.document.activeElement).toBe(search())
  // Nothing asked for yet, nothing opened.
  fireEvent.keyDown(search(), { key: 'Enter' })
  expect(path()).toBe('/')

  fireEvent.change(search(), { target: { value: 'zzz' } })
  expect(screen.getByRole('status').textContent).toContain('zzz')
  fireEvent.change(search(), { target: { value: 'stre' } })
  fireEvent.keyDown(search(), { key: 'Enter' })
  expect(path()).toBe('/streaming')
})

it('moves from the search into the tiles, and typing there goes back to the search', () => {
  mount()
  fireEvent.click(button())
  fireEvent.keyDown(search(), { key: 'ArrowDown' })

  const first = screen.getByRole('button', { name: 'Portfolio' })

  expect(window.document.activeElement).toBe(first)
  fireEvent.keyDown(first, { key: 'ArrowRight' })
  expect(window.document.activeElement).toBe(screen.getByRole('button', { name: 'Streaming' }))
  fireEvent.keyDown(window.document.activeElement!, { key: 's' })
  expect(window.document.activeElement).toBe(search())
})

it('puts the app out of focus while open, and Escape hands the focus back to the button', async () => {
  const root = window.document.documentElement

  mount()
  fireEvent.click(button())
  expect(root.hasAttribute('data-brain-backdrop')).toBe(true)
  fireEvent.keyDown(search(), { key: 'Escape' })
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(root.hasAttribute('data-brain-backdrop')).toBe(false)
  await waitFor(() => expect(window.document.activeElement).toBe(button()))
})

it('has no button outside Pro Mode, in a window of one chat, nor with the menu switched off', () => {
  isAuxiliaryWindow.mockReturnValue(true)
  mount()
  expect(screen.queryByRole('button', { name: 'Apps' })).toBeNull()
  cleanup()

  isAuxiliaryWindow.mockReturnValue(false)
  $proMode.set(false)
  mount()
  expect(screen.queryByRole('button', { name: 'Apps' })).toBeNull()
  cleanup()

  $proMode.set(true)
  setAppsMenu(false)
  mount()
  expect(screen.queryByRole('button', { name: 'Apps' })).toBeNull()
})
