/** Brain's project page, in the side panel: what waits on you leads, the objective is asked for until there is one, and a
 *  part with nothing to show is one row at the foot. Real components, only the REST layer mocked. */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, expect, it, vi } from 'vitest'

import type * as KanbanApi from './api'
import { $boardView, fetchActivity, fetchGoals } from './api'
import { HOME } from './home-copy'
import type { InboxItem } from './inbox-model'
import { BrainProjectPage } from './panel-brain'
import { PANEL } from './panel-copy'
import { PROJECT } from './project-copy'
import type { BoardGoal, KanbanActivity, KanbanBoard, KanbanTask } from './types'

vi.mock('./api', async importOriginal => ({
  ...(await importOriginal<typeof KanbanApi>()),
  fetchActivity: vi.fn(async () => QUIET),
  fetchControls: vi.fn(async () => ({ agents: [] })),
  fetchGoals: vi.fn(async () => ({ goals: [] })),
  fetchProfiles: vi.fn(async () => ({
    profiles: ['editor', 'writer'].map(name => ({ description: '', description_auto: false, is_default: false, name }))
  })),
  fetchRules: vi.fn(async () => ({ holds: {}, rules: [] }))
}))

const QUIET: KanbanActivity = {
  days: [],
  events: [],
  now: 0,
  success_rate: null,
  totals: { blocked: 0, completed: 0, failed: 0, other: 0 }
}

const task = (id: string, title: string, status: string, assignee: string): KanbanTask => ({
  assignee,
  id,
  status,
  title
})

const board = (...tasks: KanbanTask[]): KanbanBoard => ({
  assignees: [],
  columns: ['ready', 'running', 'blocked', 'done'].map(name => ({
    name,
    tasks: tasks.filter(({ status }) => status === name)
  })),
  latest_event_id: 0,
  now: 0,
  tenants: []
})

const show = (what: KanbanBoard, items: InboxItem[] = []) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter>
        <BrainProjectPage board={what} items={items} onOpen={() => undefined} />
      </MemoryRouter>
    </QueryClientProvider>
  )

const titles = (page: HTMLElement) => [...page.querySelectorAll('.pane-block-title')].map(node => node.textContent)
const row = (label: string) => screen.getByText(label).closest<HTMLElement>('.pane-row')!

afterEach(() => {
  cleanup()
  localStorage.clear()
  $boardView.set('overview')
})

it('asks an empty project for its objective, and keeps what it has none of to one row each', async () => {
  const { container } = show(board())

  expect(await screen.findByRole('button', { name: PROJECT.setObjective })).toBeTruthy()
  expect(await screen.findByText(PANEL.page.allFree(2))).toBeTruthy()
  expect(titles(container)).toEqual([HOME.objective.title, HOME.team.title])
  expect(row(PANEL.home.board).textContent).toContain(PANEL.page.noTasks)

  fireEvent.click(await screen.findByText(HOME.journal.title))
  expect($boardView.get()).toBe('journal')
})

it('leads with what waits on you, then the objective, the board in numbers and who is at work', async () => {
  const stuck = task('t2', 'Pick the domain', 'blocked', 'editor')

  vi.mocked(fetchGoals).mockResolvedValueOnce({
    goals: [
      {
        blocked: 1,
        cards: [],
        created_at: 0,
        done: 2,
        id: 1,
        linked: [],
        open: 3,
        owner: null,
        percent: 40,
        running: 1,
        status: 'active',
        target_date: null,
        title: 'Launch the shop',
        total: 5,
        why: ''
      }
    ] satisfies BoardGoal[]
  })
  vi.mocked(fetchActivity).mockResolvedValueOnce({
    ...QUIET,
    events: [
      { actor: 'writer', created_at: 1, id: 1, kind: 'claimed', task_id: 't1', task_title: 'Write the product pages' }
    ] as unknown as KanbanActivity['events']
  })

  const { container } = show(board(task('t1', 'Write the product pages', 'running', 'writer'), stuck), [
    { agent: 'editor', id: 'blocked:t2', kind: 'blocked', since: 0, task: stuck }
  ])

  expect(await screen.findByText('Launch the shop')).toBeTruthy()
  await screen.findByText(PANEL.page.recent)
  expect(titles(container)).toEqual([
    PANEL.home.waiting,
    HOME.objective.title,
    PANEL.home.board,
    HOME.team.title,
    PANEL.page.recent
  ])
  expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('2')

  const waiting = container.querySelector<HTMLElement>('.pane-block')!
  expect(within(waiting).getByRole('button', { name: HOME.waiting.act.blocked })).toBeTruthy()

  const team = container.querySelector<HTMLElement>('[data-kanban-page-team]')!
  expect(team.textContent).toMatch(new RegExp(`writer.*Write the product pages.*editor.*${HOME.team.stuck}`))
})
