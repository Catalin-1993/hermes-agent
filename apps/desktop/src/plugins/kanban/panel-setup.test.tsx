/** The project panel's Setup: the plain project's cards, with this project's brief as its instructions and its task
 *  files beside them. Real components, only the REST layer mocked. */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type * as KanbanApi from './api'
import { $boardSlug, $boardView, updateBoard } from './api'
import { PanelSetup } from './panel-setup'
import type { KanbanBoard } from './types'

vi.mock('@/api/mcp', () => ({ listMcpServers: vi.fn(async () => ({ servers: [] })) }))

vi.mock('./api', async importOriginal => ({
  ...(await importOriginal<typeof KanbanApi>()),
  fetchBoardAttachments: vi.fn(async () => ({
    attachments: [
      { filename: 'menu.pdf', id: 'a1', task_id: 't1' },
      { filename: 'logo.png', id: 'a2', task_id: 't2' }
    ]
  })),
  fetchBoards: vi.fn(async () => ({
    boards: [{ default_workdir: null, description: 'Coffee for students.', name: 'Cafe', slug: 'cafe' }],
    current: 'cafe'
  })),
  fetchRules: vi.fn(async () => ({ rules: [] })),
  updateBoard: vi.fn(async () => ({}))
}))

const board = { assignees: [], columns: [], latest_event_id: 0, now: 0, tenants: [] } as KanbanBoard

afterEach(() => {
  cleanup()
  $boardView.set('overview')
})

const show = () => {
  $boardSlug.set('cafe')

  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter>
        <PanelSetup board={board} />
      </MemoryRouter>
    </QueryClientProvider>
  )
}

describe('the Kanban project Setup', () => {
  it('edits the project brief as its instructions', async () => {
    show()

    await screen.findByText('Coffee for students.')
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Instructions' }), {
      target: { value: 'Coffee for students. Prices in EUR.' }
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() =>
      expect(updateBoard).toHaveBeenCalledWith('cafe', { description: 'Coffee for students. Prices in EUR.' })
    )
  })

  it("counts the files on the project's tasks and opens them in the panel", async () => {
    show()

    fireEvent.click(await screen.findByRole('button', { name: /Task files.*2 files/ }))

    expect($boardView.get()).toBe('context')
  })
})
