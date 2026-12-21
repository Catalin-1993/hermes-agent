/** Brain (Pro Mode) in the community interface: the left menu carries the community's own sections — agents with their
 *  chats, pins, the filter and search — and nothing of it while Pro Mode is off. */
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { SidebarProvider } from '@/components/ui/sidebar'
import { RootTooltipProvider } from '@/components/ui/tooltip'
import { en } from '@/i18n/en'
import { $brainChatsByAgent, $brainChatsOpen } from '@/store/brain-chats'
import { $proMode } from '@/store/pro-mode'
import { $profiles } from '@/store/profile'
import { $sessions } from '@/store/session'
import { $removedSessionIds } from '@/store/session-removal'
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
    // One "⋯" at the end of the Chats header holds search, filters, grouping and mark all read; no buttons above.
    expect(screen.queryByRole('button', { name: en.sidebar.filter.filters })).toBeNull()
    expect(screen.queryByRole('button', { name: en.sidebar.searchAria })).toBeNull()
    fireEvent.keyDown(screen.getByRole('button', { name: en.composer.moreOptions }), { key: 'Enter' })
    expect(screen.getByRole('menuitem', { name: en.sidebar.searchAria })).toBeTruthy()
    expect(screen.getByRole('menuitem', { name: en.sidebar.filter.filters })).toBeTruthy()
    fireEvent.click(screen.getByRole('menuitem', { name: en.sidebar.searchAria }))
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

    const more = () =>
      fireEvent.keyDown(screen.getByRole('button', { name: en.composer.moreOptions }), { key: 'Enter' })
    more()
    fireEvent.click(screen.getByRole('menuitemcheckbox', { name: en.sidebar.filter.groupByAgent }))
    expect(container.querySelectorAll('[data-slot="agent-heading"]')).toHaveLength(2)
    expect(screen.getByRole('region', { name: en.simplifiedAgents.chats })).toBeTruthy()

    more()
    fireEvent.click(screen.getByRole('menuitemcheckbox', { name: en.sidebar.filter.groupByAgent }))
    expect(container.querySelector('[data-slot="agent-heading"]')).toBeNull()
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

  it('starts a chat from the "+" beside Chats', () => {
    act(() => $proMode.set(true))
    const handlers = actions()
    show(handlers)

    const chats = within(screen.getByRole('region', { name: en.simplifiedAgents.chats }))
    fireEvent.keyDown(chats.getByRole('button', { name: en.library.create.create }), { key: 'Enter' })
    fireEvent.click(screen.getByRole('menuitem', { name: en.sidebar.nav['new-session'] }))
    expect(handlers.onNavigate).toHaveBeenCalledWith(expect.objectContaining({ action: 'new-session' }))
  })

  it('keeps the sections in the rail while Settings is open: Settings is a card over it, not a list in it', () => {
    act(() => $proMode.set(true))
    const { container } = show(actions(), '/settings')

    expect(container.querySelector('[data-slot="brain-settings-rail"]')).toBeNull()
    expect(screen.getByText('Plan the launch')).toBeTruthy()
  })
})
