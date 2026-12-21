/** Where the project panel's Setup stands: over the project's page with its own way back in Pro Mode, a tab beside
 *  Overview without it. Real components, only the REST layer mocked. */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, expect, it, vi } from 'vitest'

import { setProMode } from '@/store/pro-mode'

import type * as KanbanApi from './api'
import { $boardSlug, $boardView } from './api'
import { PANEL } from './panel-copy'
import { $panelTab } from './panel-setup'
import { ProjectPanel } from './project-panel'

vi.mock('./api', async importOriginal => ({
  ...(await importOriginal<typeof KanbanApi>()),
  // Never answers: only the panel's own frame is under test.
  fetchBoard: vi.fn(() => new Promise(() => undefined))
}))

const show = () => {
  $boardSlug.set('cafe')

  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter>
        <ProjectPanel />
      </MemoryRouter>
    </QueryClientProvider>
  )
}

afterEach(() => {
  cleanup()
  setProMode(false)
  $panelTab.set('overview')
  $boardView.set('overview')
})

it('Pro Mode: the project page has no row of its own, and Setup opens over it with a way back', () => {
  setProMode(true)
  show()

  expect(screen.queryByRole('tab')).toBeNull()
  expect(screen.queryByRole('button', { name: PANEL.back })).toBeNull()

  act(() => $panelTab.set('setup'))
  screen.getByText(PANEL.setupTitle)
  fireEvent.click(screen.getByRole('button', { name: PANEL.back }))

  expect($panelTab.get()).toBe('overview')
  expect(screen.queryByText(PANEL.setupTitle)).toBeNull()
})

it('without it, Overview and Setup stay beside Full Kanban', () => {
  show()

  screen.getByRole('button', { name: new RegExp(PANEL.fullKanban) })
  expect(screen.queryByRole('button', { name: PANEL.back })).toBeNull()
})
