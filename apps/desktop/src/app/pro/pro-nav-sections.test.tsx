/** Brain (Pro Mode) in the community interface: the left menu carries Brain's own sidebar sections — its projects and
 *  chat history with every control they have in Brain — and nothing of it while Pro Mode is off. */
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { SidebarProvider } from '@/components/ui/sidebar'
import { RootTooltipProvider } from '@/components/ui/tooltip'
import { en } from '@/i18n/en'
import { $proMode } from '@/store/pro-mode'
import { $sessions } from '@/store/session'
import { $removedSessionIds } from '@/store/session-removal'
import { makeSessionInfo } from '@/test/session-info'

import type { SidebarActions } from '../contrib/types'

import { ProNavSections } from './pro-nav-sections'
import { SettingsRailList } from './settings-rail'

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
          <ProNavSections actions={handlers} />
        </RootTooltipProvider>
      </SidebarProvider>
    </MemoryRouter>
  )

describe('ProNavSections', () => {
  beforeEach(() => {
    act(() => {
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
      $sessions.set([])
    })
  })

  it('adds nothing to the community menu while Pro Mode is off', () => {
    const { container } = show(actions())

    expect(container.querySelector('[data-slot="brain-nav-sections"]')).toBeNull()
  })

  it('is Brain’s own history — its + and filter menu, its rows — without a second name, nav or foot', () => {
    act(() => $proMode.set(true))
    const handlers = actions()
    const { container } = show(handlers)

    expect(screen.getByRole('button', { name: en.sidebar.nav['new-session'] })).toBeTruthy()
    expect(screen.getByRole('button', { name: en.sidebar.filter.filters })).toBeTruthy()
    // The rail keeps its own name, destinations and foot.
    expect(container.querySelector('[data-slot="sidebar-brand"]')).toBeNull()
    expect(container.querySelector('[data-slot="sidebar-account"]')).toBeNull()

    fireEvent.click(screen.getByText('Plan the launch'))
    expect(handlers.onResumeSession).toHaveBeenCalledWith('s1', expect.objectContaining({ id: 's1' }))
  })

  it('hands the rail to Settings’ list of pages while Settings is open, and draws that list there', () => {
    act(() => $proMode.set(true))
    const onSelect = vi.fn()

    const { container } = render(
      <MemoryRouter initialEntries={['/settings']}>
        <SidebarProvider>
          <RootTooltipProvider>
            <ProNavSections actions={actions()} />
            <SettingsRailList
              groups={[
                { active: true, icon: () => null, id: 'models', label: 'Models', onSelect },
                { active: false, icon: () => null, id: 'chat', label: 'Chat', onSelect: vi.fn() }
              ]}
            />
          </RootTooltipProvider>
        </SidebarProvider>
      </MemoryRouter>
    )

    const rail = container.querySelector('[data-slot="brain-settings-rail"]')

    expect(rail).not.toBeNull()
    expect(container.querySelector('[data-slot="brain-nav-sections"]')).toBeNull()
    expect(rail?.textContent).toContain('Models')
    expect(rail?.textContent).toContain('Chat')

    fireEvent.click(screen.getByText('Models'))
    expect(onSelect).toHaveBeenCalled()
  })

  it('keeps the chat history for an agent’s own settings page', () => {
    act(() => $proMode.set(true))
    const { container } = show(actions(), '/settings?agentProfile=default')

    expect(container.querySelector('[data-slot="brain-settings-rail"]')).toBeNull()
    expect(container.querySelector('[data-slot="brain-nav-sections"]')).not.toBeNull()
  })
})
