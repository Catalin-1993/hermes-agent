/** Brain (Pro Mode) in the community interface: the left menu carries Brain's split — Projects, Pinned and the chat
 *  history under the navigation — and nothing of it while Pro Mode is off. */
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { RootTooltipProvider } from '@/components/ui/tooltip'
import { $pinnedSessionIds } from '@/store/layout'
import { $proMode } from '@/store/pro-mode'
import { $projectTree } from '@/store/projects'
import { $sessions } from '@/store/session'

import type { SidebarActions } from '../contrib/types'

import { ProNavSections } from './pro-nav-sections'

const session = (id: string, title: string) =>
  ({ id, title, started_at: 1_700_000_000, last_active: 1_700_000_000, message_count: 2 }) as never

const actions = () =>
  ({
    onArchiveSession: vi.fn(),
    onBranchSession: vi.fn(),
    onDeleteSession: vi.fn(),
    onLoadMoreSessions: vi.fn(),
    onNewSessionInWorkspace: vi.fn(),
    onNewSessionSplit: vi.fn(),
    onResumeSession: vi.fn()
  }) as unknown as SidebarActions

const show = (handlers: SidebarActions) =>
  render(
    <MemoryRouter>
      <RootTooltipProvider>
        <ProNavSections actions={handlers} />
      </RootTooltipProvider>
    </MemoryRouter>
  )

describe('ProNavSections', () => {
  beforeEach(() => {
    act(() => {
      $sessions.set([session('s1', 'Plan the launch'), session('s2', 'Weekly report')])
      $pinnedSessionIds.set(['s2'])
      $projectTree.set([{ id: 'p1', label: 'Cafenea', path: '/cafe', repos: [], sessionCount: 0 }] as never)
    })
  })

  afterEach(() => {
    cleanup()
    act(() => {
      $proMode.set(false)
      $sessions.set([])
      $pinnedSessionIds.set([])
      $projectTree.set([])
    })
  })

  it('adds nothing to the community menu while Pro Mode is off', () => {
    const { container } = show(actions())

    expect(container.innerHTML).toBe('')
  })

  it('shows Projects, Pinned and the chat history, and opens a chat from it', () => {
    act(() => $proMode.set(true))
    const handlers = actions()
    show(handlers)

    expect(screen.getByRole('button', { name: /Cafenea/ })).toBeTruthy()
    expect(screen.getByText('Pinned')).toBeTruthy()
    expect(screen.getByText('Weekly report')).toBeTruthy()

    fireEvent.click(screen.getByText('Plan the launch'))
    expect(handlers.onResumeSession).toHaveBeenCalledWith('s1', expect.objectContaining({ id: 's1' }))
  })
})
