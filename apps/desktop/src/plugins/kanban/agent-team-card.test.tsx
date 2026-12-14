/** The Team card on an agent's page: the agent's place in the team, edited in place, and how it works in the open
 *  project. Real components, only the REST layer mocked. */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { SettingsOwnerContext } from '@/app/settings/profile-scope'

import { AgentTeamCard } from './agent-team-card'
import type * as KanbanApi from './api'
import { $boardSlug, saveProfileOrg } from './api'

vi.mock('./api', async importOriginal => ({
  ...(await importOriginal<typeof KanbanApi>()),
  fetchBoards: vi.fn(async () => ({ boards: [{ name: 'Cafe', slug: 'cafe' }], current: 'cafe' })),
  fetchControls: vi.fn(async () => ({
    agents: [
      {
        monthly_budget_usd: 20,
        month_spend_usd: 4,
        pause_reason: null,
        paused: false,
        paused_at: null,
        profile: 'writer',
        unpriced_sessions: 0
      }
    ],
    all_paused: false,
    all_paused_at: null,
    month_start: 0
  })),
  fetchProfiles: vi.fn(async () => ({
    profiles: [
      { description: 'Leads.', description_auto: false, is_default: true, name: 'lead', reports: ['writer'] },
      {
        description: 'Writes the menu.',
        description_auto: false,
        is_default: false,
        name: 'writer',
        reports_to: 'lead',
        title: 'Copywriter'
      }
    ]
  })),
  fetchRhythms: vi.fn(async () => ({
    rhythms: {
      writer: {
        enabled: true,
        end_hour: 20,
        every_minutes: 240,
        last_fired_at: null,
        last_task_id: null,
        next_at: null,
        profile: 'writer',
        start_hour: 8,
        weekdays_only: false
      }
    }
  })),
  saveProfileOrg: vi.fn(async () => ({}))
}))

afterEach(cleanup)

const show = (owner: { connectionId?: string; profile: string } = { profile: 'writer' }) => {
  $boardSlug.set('cafe')

  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter>
        <SettingsOwnerContext.Provider value={owner}>
          <AgentTeamCard />
        </SettingsOwnerContext.Provider>
      </MemoryRouter>
    </QueryClientProvider>
  )
}

describe("the Team card on an agent's page", () => {
  it('shows where the agent sits and how it works in the open project, and saves its role in place', async () => {
    show()

    const role = await screen.findByDisplayValue('Copywriter')

    expect(screen.getByText('Role')).toBeTruthy()

    expect(screen.getByDisplayValue('Writes the menu.')).toBeTruthy()
    expect(screen.getByRole('button', { name: /lead/ })).toBeTruthy()
    expect(screen.getByText('Cafe')).toBeTruthy()
    expect(screen.getByRole('button', { name: /Invocations/ }).getAttribute('aria-expanded')).toBe('false')

    fireEvent.change(role, { target: { value: 'Head of copy' } })
    fireEvent.blur(role)

    await waitFor(() => expect(saveProfileOrg).toHaveBeenCalledWith('writer', { title: 'Head of copy' }))
  })
})
