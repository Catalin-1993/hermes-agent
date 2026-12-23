/** Brain (Pro Mode) in the community interface: the left menu carries the community's own sections — agents with their
 *  chats, pins, the filter and search — and nothing of it while Pro Mode is off. */
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { SidebarProvider } from '@/components/ui/sidebar'
import { RootTooltipProvider } from '@/components/ui/tooltip'
import { en } from '@/i18n/en'
import { createClientSessionState } from '@/lib/chat-runtime'
import { $brainChatsByAgent, $brainChatsOpen, $brainListsAside } from '@/store/brain-chats'
import { $sidebarStatusFilter } from '@/store/layout'
import { $proMode } from '@/store/pro-mode'
import { $profiles } from '@/store/profile'
import { $sessions } from '@/store/session'
import { $removedSessionIds } from '@/store/session-removal'
import { clearAllSessionStates, publishSessionState } from '@/store/session-states'
import { setPortalPreferred } from '@/store/shell-variant'
import { makeSessionInfo } from '@/test/session-info'

import type { SidebarActions } from '../contrib/types'
import { StableNavigateProvider } from '../stable-navigate'

import { ProNavSections } from './pro-nav-sections'

const actions = () =>
  ({
    onArchiveSession: vi.fn(),
    onBranchSession: vi.fn(),
    onDeleteSession: vi.fn(),
    onLoadMoreSessions: vi.fn(),
    onManageCronJob: vi.fn(),
    onNavigate: vi.fn(),
    onNewSessionInWorkspace: vi.fn(),
    onNewSessionSplit: vi.fn(),
    onResumeSession: vi.fn(),
    onRetrySessions: vi.fn(),
    onTriggerCronJob: vi.fn()
  }) as unknown as SidebarActions

const show = (handlers: SidebarActions, path = '/') =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <SidebarProvider>
        <RootTooltipProvider>
          <StableNavigateProvider>
            <ProNavSections actions={handlers} />
          </StableNavigateProvider>
        </RootTooltipProvider>
      </SidebarProvider>
    </MemoryRouter>
  )

/** The one window with all the list's choices, from the button beside Chats. */
const options = () => {
  fireEvent.click(screen.getByRole('button', { name: en.pro.chats.options }))

  return within(screen.getByRole('dialog', { name: en.pro.chats.options }))
}

const chatsSection = () => within(screen.getByRole('region', { name: en.simplifiedAgents.chats }))

describe('ProNavSections', () => {
  beforeEach(() => {
    act(() => {
      setPortalPreferred(true)
      $profiles.set([{ name: 'default', is_default: true }] as ReturnType<typeof $profiles.get>)
      $removedSessionIds.set(new Set())
      $sessions.set([
        makeSessionInfo({ id: 's1', last_active: 2, profile: 'default', started_at: 1, title: 'Plan the launch' }),
        makeSessionInfo({ id: 's2', last_active: 2, profile: 'default', started_at: 1, title: 'Weekly report' })
      ])
    })
  })

  afterEach(() => {
    cleanup()
    act(() => {
      $proMode.set(false)
      $brainChatsByAgent.set(false)
      $brainChatsOpen.set(true)
      $brainListsAside.set(false)
      $sidebarStatusFilter.set([])
      clearAllSessionStates()
      $sessions.set([])
    })
  })

  it('adds nothing to the community menu while Pro Mode is off', () => {
    const { container } = show(actions())

    expect(container.querySelector('[data-slot="brain-nav-sections"]')).toBeNull()
  })

  it('carries the community’s sections and their controls, without its name, New chat or a second history', () => {
    act(() => $proMode.set(true))
    const handlers = actions()
    const { container } = show(handlers)

    expect(container.querySelector('.brain-agents [data-slot="agent-section"]')).not.toBeNull()
    // Search, filters, order and grouping wait in one window; no buttons above the list.
    expect(screen.queryByRole('button', { name: en.sidebar.filter.filters })).toBeNull()
    expect(screen.queryByRole('button', { name: en.sidebar.searchAria })).toBeNull()
    fireEvent.click(options().getByRole('button', { name: en.sidebar.searchAria }))
    expect(container.querySelector('.portal-sidebar-search-row input')).not.toBeNull()
    expect(container.querySelector('.portal-sidebar-wordmark')).toBeNull()
    expect(container.querySelector('[data-slot="new-session-split"]')).toBeNull()
    expect(screen.getAllByText('Plan the launch')).toHaveLength(1)

    fireEvent.click(screen.getByText('Plan the launch'))
    expect(handlers.onResumeSession).toHaveBeenCalledWith('s1', expect.anything())
  })

  it('lists the history as one Chats list, newest first, and groups it by agent only when asked', () => {
    act(() => $proMode.set(true))
    act(() =>
      $sessions.set([
        makeSessionInfo({ id: 's1', last_active: 2, profile: 'default', started_at: 1, title: 'Plan the launch' }),
        makeSessionInfo({ id: 's2', last_active: 9, profile: 'writer', started_at: 1, title: 'Weekly report' })
      ])
    )
    const { container } = show(actions())
    const chats = screen.getByRole('region', { name: en.simplifiedAgents.chats })

    expect(container.querySelector('[data-slot="agent-heading"]')).toBeNull()
    expect(chats.textContent!.indexOf('Weekly report')).toBeLessThan(chats.textContent!.indexOf('Plan the launch'))

    fireEvent.click(options().getByRole('button', { name: en.pro.chats.byAgent }))
    expect(container.querySelectorAll('[data-slot="agent-heading"]')).toHaveLength(2)
    expect(screen.getByRole('region', { name: en.simplifiedAgents.chats })).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: en.pro.chats.recent }))
    expect(container.querySelector('[data-slot="agent-heading"]')).toBeNull()
  })

  it('counts the chats that wait for you beside Chats, and lists those alone at a press', () => {
    act(() => $proMode.set(true))
    show(actions())
    expect(chatsSection().queryByText(en.pro.chats.waiting(1))).toBeNull()

    act(() => publishSessionState('rt-s2', { ...createClientSessionState('s2'), needsInput: true }))
    fireEvent.click(chatsSection().getByRole('button', { name: en.pro.chats.waiting(1) }))
    expect(chatsSection().getByText('Weekly report')).toBeTruthy()
    expect(chatsSection().queryByText('Plan the launch')).toBeNull()

    fireEvent.click(chatsSection().getByRole('button', { name: new RegExp(en.pro.chats.showAll) }))
    expect(chatsSection().getByText('Plan the launch')).toBeTruthy()
  })

  it('folds the lists while the menu under your name is open, and gives them back as they were', () => {
    act(() => $proMode.set(true))
    show(actions())
    const title = () => chatsSection().getByRole('button', { name: en.simplifiedAgents.chats })

    act(() => $brainListsAside.set(true))
    expect(title().getAttribute('aria-expanded')).toBe('false')
    expect(screen.queryByText('Plan the launch')).toBeNull()

    act(() => $brainListsAside.set(false))
    expect(screen.getByText('Plan the launch')).toBeTruthy()

    // A press on the folded caption asks for the list, whatever it was before.
    act(() => $brainListsAside.set(true))
    fireEvent.click(title())
    act(() => $brainListsAside.set(false))
    expect(screen.getByText('Plan the launch')).toBeTruthy()
  })

  it('folds Chats from its title, as Pinned folds', () => {
    act(() => $proMode.set(true))
    show(actions())
    const section = screen.getByRole('region', { name: en.simplifiedAgents.chats })
    const title = within(section).getByRole('button', { expanded: true, name: en.simplifiedAgents.chats })

    expect(within(section).getByText('Plan the launch')).toBeTruthy()
    fireEvent.click(title)
    expect(within(section).queryByText('Plan the launch')).toBeNull()
    fireEvent.click(title)
    expect(within(section).getByText('Plan the launch')).toBeTruthy()
  })

  it('keeps the sections in the rail while Settings is open: Settings is a card over it, not a list in it', () => {
    act(() => $proMode.set(true))
    const { container } = show(actions(), '/settings')

    expect(container.querySelector('[data-slot="brain-settings-rail"]')).toBeNull()
    expect(screen.getByText('Plan the launch')).toBeTruthy()
  })
})
