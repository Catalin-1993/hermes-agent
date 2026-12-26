// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { atom } from 'nanostores'
import { afterEach, expect, it, vi } from 'vitest'

import { $brainMenuAside } from '@/store/brain-chats'
import { $proMode } from '@/store/pro-mode'
import { $profiles, refreshActiveProfile } from '@/store/profile'
import { $profileRailVisible } from '@/store/profile-rail-prefs'

import { ProfileSwitcher } from './profile-dropdown-switcher'

// The account row is the door to switching profiles — its menu must list every profile of the
// active gateway and select through the same store action the rail uses, and carry Settings.

const selectProfile = vi.fn()
const setShowAllProfiles = vi.fn()
const navigate = vi.fn()

vi.mock('react-router', () => ({ useNavigate: () => navigate }))

vi.mock('@/i18n', () => ({
  useI18n: () => ({
    t: {
      freeTier: { signIn: 'Sign in' },
      sidebar: { nav: { capabilities: 'Capabilities' } },
      titlebar: { openSettings: 'Open settings' },
      settings: { nav: { vault: 'Passwords & Logins' } },
      profiles: {
        allProfiles: 'All profiles',
        changeName: 'Change name…',
        editProfile: 'Edit profile',
        removePhoto: 'Remove photo',
        changePhoto: 'Change photo…',
        connectGateway: 'Manage gateways…',
        fleet: { onGateway: (name: string, gateway: string) => `${name} · ${gateway}` },
        importProfile: 'Import profile…',
        manageProfiles: 'Manage profiles…',
        personalization: 'Personalization',
        newProfile: 'New profile',
        switchConnectionFailed: (name: string) => `Could not connect to ${name}`,
        title: 'Profiles'
      }
    }
  })
}))

vi.mock('@/store/profile', () => ({
  $activeGatewayProfile: atom('default'),
  $profileColors: atom({}),
  $profileCreateRequest: atom(0),
  $profileOrder: atom([]),
  $profiles: atom([
    { is_default: true, name: 'default' },
    { is_default: false, name: 'clippy' }
  ]),
  $showAllProfiles: atom(false),
  agentTitle: (profile: { name: string }) => profile.name,
  ALL_PROFILES: '__all__',
  normalizeProfileKey: (name: string) => name,
  prewarmProfilePick: vi.fn(),
  refreshActiveProfile: vi.fn().mockResolvedValue(undefined),
  selectProfile: (name: string) => selectProfile(name),
  setShowAllProfiles: (value: boolean) => setShowAllProfiles(value),
  sortByProfileOrder: (profiles: Array<{ name: string }>) => profiles
}))

vi.mock('@/store/connections', () => ({
  $activeConnectionId: atom<null | string>(null),
  $connectionsRegistry: atom(null),
  $hasMultipleConnections: atom(false),
  selectConnection: vi.fn()
}))

vi.mock('@/store/profile-share', () => ({ runImportProfileFlow: vi.fn() }))

const { freeTierSignInOpen, openFreeTierSignIn } = vi.hoisted(() => ({
  freeTierSignInOpen: { value: false, listeners: new Set<(value: boolean) => void>() },
  openFreeTierSignIn: vi.fn()
}))

vi.mock('@/store/free-tier', async () => {
  const { atom: makeAtom } = await import('nanostores')
  const open = makeAtom(false)
  freeTierSignInOpen.listeners.add(value => open.set(value))

  return { $freeTierSignInOpen: open }
})
vi.mock('@/store/free-tier-sign-in', () => ({ openFreeTierSignIn: () => openFreeTierSignIn() }))
const setFreeTierSignInOpen = (value: boolean) => freeTierSignInOpen.listeners.forEach(listener => listener(value))
vi.mock('./use-profile-prewarm', () => ({
  useProfilePrewarm: () => ({ cancelPrewarm: vi.fn(), startPrewarm: vi.fn() })
}))
vi.mock('./use-fleet-roster', () => ({ useFleetRoster: () => undefined }))
vi.mock('./identity-menu', () => ({ IdentityMenu: () => null }))
vi.mock('@/app/capabilities/connectors/redesign/connections-copy', () => ({
  useConnectionsCopy: () => ({ page: { title: 'Connections' } })
}))
vi.mock('../../profiles/create-profile-dialog', () => ({ CreateProfileDialog: () => null }))

const renameDialog = vi.fn()

vi.mock('../../profiles/rename-profile-dialog', () => ({
  RenameProfileDialog: (props: { currentName: string; isDefault: boolean; open: boolean }) => {
    renameDialog(props)

    return null
  }
}))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  vi.unstubAllGlobals()
  delete window.document.documentElement.dataset.hermesDesktopHost
})

async function openDropdown() {
  await openMenu()
  await screen.findByRole('menuitemradio', { name: /clippy/ })
}

const launchMenuTriggers = () => window.document.querySelectorAll('[data-hermes-context-menu-trigger]')

// Native Desktop's account-row picker is main's: its rows carry no right-click
// launch menu, and it leaves refreshing the profile list to the rail and
// Manage Profiles.
it('adds no right-click launch menu and no focus refresh in native Desktop', async () => {
  vi.stubGlobal('hermesDesktop', {})
  act(() => $profileRailVisible.set(false))
  await openDropdown()

  expect(launchMenuTriggers()).toHaveLength(0)
  expect(refreshActiveProfile).not.toHaveBeenCalled()
})

// The Webapp always shows this dropdown instead of the rail's squares, so it
// carries the rail's right-click launch menu and refreshes the list on focus.
it('carries the rail\'s launch menu and focus refresh in browser-hosted Desktop', async () => {
  window.document.documentElement.dataset.hermesDesktopHost = 'browser'
  act(() => $profileRailVisible.set(false))
  await openDropdown()

  expect(launchMenuTriggers().length).toBeGreaterThan(0)
  expect(refreshActiveProfile).toHaveBeenCalled()
})

async function openMenu() {
  render(<ProfileSwitcher />)

  const trigger = screen.getByRole('button', { name: 'Profiles: default' })
  await act(async () => {
    fireEvent.pointerDown(trigger, { button: 0, ctrlKey: false, pointerType: 'mouse' })
    await Promise.resolve()
  })
}

it('switches profiles from the account menu', async () => {
  await openMenu()

  const clippy = await screen.findByRole('menuitemradio', { name: /clippy/ })
  await act(async () => {
    fireEvent.click(clippy)
    await Promise.resolve()
  })

  expect(selectProfile).toHaveBeenCalledWith('clippy')
  expect(setShowAllProfiles).not.toHaveBeenCalled()
})

it('reaches the profile and gateway actions by name from the icon row, and no longer opens Settings', async () => {
  await openMenu()

  expect(await screen.findByRole('menuitem', { name: 'Manage gateways…' })).toBeTruthy()
  expect(screen.queryByRole('menuitem', { name: 'Open settings' })).toBeNull()
  expect(screen.queryByRole('menuitem', { name: 'Change photo…' })).toBeNull()

  await act(async () => {
    fireEvent.click(screen.getByRole('menuitem', { name: 'Manage gateways…' }))
    await Promise.resolve()
  })

  expect(navigate).toHaveBeenCalledWith('/settings?tab=gateway')
})

it('edits the active profile from a button on its own row: name and photo in a panel of their own', async () => {
  await openMenu()

  await act(async () => {
    fireEvent.click(await screen.findByRole('button', { name: 'Edit profile' }))
    await Promise.resolve()
  })

  expect(selectProfile).not.toHaveBeenCalled()
  expect(await screen.findByRole('menuitem', { name: 'Change photo…' })).toBeTruthy()

  await act(async () => {
    fireEvent.click(screen.getByRole('menuitem', { name: 'Change name…' }))
    await Promise.resolve()
  })

  expect(renameDialog).toHaveBeenLastCalledWith(
    expect.objectContaining({ currentName: 'default', isDefault: true, open: true })
  )
})

it.each([
  ['Capabilities', '/capabilities'],
  ['Personalization', '/profiles']
])('opens %s from the account menu', async (name, route) => {
  await openMenu()

  await act(async () => {
    fireEvent.click(await screen.findByRole('menuitem', { name }))
    await Promise.resolve()
  })

  expect(navigate).toHaveBeenLastCalledWith(route)
})

// The agents (Bot Mode titles, team-chart members) are listed on the Bots page; this menu is for the people.
it('leaves agents to the Bots page and shows "All profiles" only with two or more people', async () => {
  const before = $profiles.get()

  act(() =>
    $profiles.set([
      { is_default: true, name: 'default' },
      { is_agent: true, is_default: false, name: 'ds-research' },
      { is_agent: true, is_default: false, name: 'designer' }
    ] as never)
  )

  await openMenu()
  await screen.findByRole('menuitemradio', { name: /default/ })

  expect(screen.queryByRole('menuitemradio', { name: /ds-research/ })).toBeNull()
  expect(screen.queryByRole('menuitemradio', { name: /designer/ })).toBeNull()
  expect(screen.queryByRole('menuitemradio', { name: 'All profiles' })).toBeNull()

  cleanup()
  act(() => $profiles.set([...before, { is_agent: false, is_default: false, name: 'maria' }] as never))
  await openMenu()

  expect(await screen.findByRole('menuitemradio', { name: /maria/ })).toBeTruthy()
  expect(screen.getByRole('menuitemradio', { name: 'All profiles' })).toBeTruthy()

  act(() => $profiles.set(before))
})

// Brain: the free tier's standing Sign in rides the account menu, above Personalization, only while it is offered.
it('offers Sign in at the top of who-you-are-here while the free tier asks for it', async () => {
  await openMenu()
  expect(screen.queryByRole('menuitem', { name: 'Sign in' })).toBeNull()
  cleanup()

  act(() => setFreeTierSignInOpen(true))
  await openMenu()
  const items = (await screen.findAllByRole('menuitem')).map(item => item.textContent)
  expect(items.indexOf('Sign in')).toBe(items.indexOf('Personalization') - 1)

  await act(async () => {
    fireEvent.click(screen.getByRole('menuitem', { name: 'Sign in' }))
    await Promise.resolve()
  })
  expect(openFreeTierSignIn).toHaveBeenCalled()
  act(() => setFreeTierSignInOpen(false))
})

// Brain (Pro Mode): the destinations that left the top of the sidebar live here, and the profile actions that the
// Agents page already has are gone.
it('lists the Brain destinations in Pro Mode instead of the profile action icons', async () => {
  act(() => $proMode.set(true))
  act(() => setFreeTierSignInOpen(true))

  try {
    await openMenu()

    for (const name of ['Manage profiles', 'Hermes Market', 'Connections', 'Passwords & Logins']) {
      expect(await screen.findByRole('menuitem', { name })).toBeTruthy()
    }

    // The agents stand under their own name, apart from the destinations: faces over a line, rows under it.
    const caption = screen.getByText('Profiles', { selector: '[data-slot="dropdown-menu-label"]' })
    const line = screen.getByRole('separator')
    const agents = screen.getAllByRole('menuitemradio')
    const follows = (a: Element, b: Element) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)

    expect(agents.every(agent => follows(caption, agent) && follows(agent, line))).toBe(true)
    expect(screen.getAllByRole('menuitem').every(row => follows(line, row))).toBe(true)

    expect(screen.queryByRole('menuitem', { name: 'New profile' })).toBeNull()
    // They stand in the line under the menu.
    expect(screen.queryByRole('menuitem', { name: 'Manage gateways' })).toBeNull()
    expect(screen.queryByRole('menuitem', { name: 'Sign in' })).toBeNull()

    fireEvent.click(screen.getByRole('menuitem', { name: 'Passwords & Logins' }))
    expect(navigate).toHaveBeenCalledWith('/settings?tab=vault')
  } finally {
    act(() => setFreeTierSignInOpen(false))
    act(() => $proMode.set(false))
  }
})

// Brain's left menu: the rows stand in the menu itself, and what is around them still answers a click.
it('draws its rows in the place it is given, the rest of the menu aside, until a click elsewhere in the menu has done its work', async () => {
  const newChat = vi.fn()
  const place = window.document.createElement('div')

  place.className = 'brain-account-place'
  act(() => $proMode.set(true))

  render(
    <div data-slot="global-nav">
      <button onClick={() => newChat($brainMenuAside.get())} type="button">
        New chat
      </button>
      <div ref={node => void node?.append(place)} />
      <ProfileSwitcher menuPlace={place} />
    </div>
  )

  fireEvent.pointerDown(screen.getByRole('button', { name: 'Profiles: default' }), { button: 0, ctrlKey: false })
  expect(place.contains(await screen.findByRole('menuitem', { name: 'Hermes Market' }))).toBe(true)
  expect($brainMenuAside.get()).toBe(true)

  const elsewhere = screen.getByRole('button', { name: 'New chat' })

  fireEvent.pointerDown(elsewhere)
  expect(screen.queryByRole('menu')).not.toBeNull()
  fireEvent.click(elsewhere)

  // Nothing had moved under the pointer when the click landed.
  expect(newChat).toHaveBeenCalledWith(true)
  await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())
  expect($brainMenuAside.get()).toBe(false)
  act(() => $proMode.set(false))
})
