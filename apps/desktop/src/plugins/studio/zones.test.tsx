import type * as Sdk from '@hermes/plugin-sdk'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// eslint-disable-next-line no-restricted-imports
import { registerPluginLocales } from '@/i18n/plugin-i18n'

import type * as StudioApi from './api'
import type { CardDetail, ProjectCard, StudioProject } from './api'
import { agents, finishedPerDay, lanes } from './board-model'
import { STUDIO_LOCALES } from './copy'
import { Dashboard } from './dashboard'
import { $automationsOpen, $studioTab, followAddress } from './navigation'
import { studioRedirect, tabFromHash, toolFromHash } from './tabs'
import { WorkZone } from './work-zone'
import { $openCard } from './zone-state'

const project: StudioProject = {
  board: 'cafea',
  color: '',
  created_at: 1,
  goal: 'Lansare în 14 zile',
  id: 'sp_cafea',
  library_folder: '',
  name: 'Magazin de cafea',
  step: 'work',
  updated_at: 1
}

const card = (overrides: Partial<ProjectCard>): ProjectCard => ({
  assignee: null,
  completed_at: null,
  id: 't_x',
  result: '',
  started_at: null,
  status: 'todo',
  title: '',
  ...overrides
})

const CARDS: ProjectCard[] = [
  card({ id: 't_sort', status: 'triage', title: 'Abonament lunar' }),
  card({ assignee: 'dev', id: 't_cart', status: 'running', title: 'Coș de cumpărături' }),
  card({ assignee: 'dev', id: 't_pay', status: 'blocked', title: 'Alege furnizorul de plăți' }),
  card({ assignee: 'writer', id: 't_menu', status: 'review', title: 'Meniul de navigare' }),
  card({
    assignee: 'writer',
    completed_at: Date.UTC(2026, 10, 29, 12) / 1000,
    id: 't_home',
    status: 'done',
    title: 'Pagina principală'
  })
]

const api = vi.hoisted(() => ({
  answered: [] as { card: string; text: string }[],
  created: [] as { body?: string; title: string; triage: boolean }[],
  details: {} as Record<string, CardDetail>,
  reviewed: [] as { approve: boolean; card: string; note?: string }[]
}))

vi.mock('./api', async importOriginal => ({
  ...(await importOriginal<typeof StudioApi>()),
  answerCard: vi.fn(async (_: string, card: string, text: string) => {
    api.answered.push({ card, text })

    return { ok: true }
  }),
  createCard: vi.fn(async (_: string, body: { body?: string; title: string; triage: boolean }) => {
    api.created.push(body)

    return 't_new'
  }),
  fetchAutomations: vi.fn(async () => ({
    week: { failed: 1, succeeded: 3 },
    workflows: [{ id: 'wf', last_run: null, name: 'Raport săptămânal', trigger: 'schedule' }]
  })),
  fetchCard: vi.fn(async (_: string, card: string) => api.details[card]),
  fetchProjectCards: vi.fn(async () => CARDS),
  fetchWaiting: vi.fn(async () => [
    {
      board: 'cafea',
      id: 't_pay',
      kind: 'card',
      project: 'sp_cafea',
      status: 'blocked',
      title: 'Alege furnizorul de plăți'
    },
    { board: 'other', id: 't_else', kind: 'card', project: 'sp_other', status: 'review', title: 'Altul' }
  ]),
  reviewCard: vi.fn(async (_: string, card: string, body: { approve: boolean; note?: string }) => {
    api.reviewed.push({ card, ...body })

    return { ok: true }
  })
}))

// Charts draw through ECharts on a canvas, which the test page has none of.
vi.mock('@hermes/plugin-sdk', async importOriginal => ({
  ...(await importOriginal<typeof Sdk>()),
  ChartFigure: ({ spec }: { spec: { title: string } }) => <figure>{spec.title}</figure>
}))

const detail = (overrides: Partial<CardDetail>): CardDetail => ({
  ...card({}),
  activity: [],
  body: '',
  question: '',
  ...overrides
})

let disposeLocales: () => void = () => undefined

const mount = (node: ReactNode) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      {node}
    </QueryClientProvider>
  )

beforeEach(() => {
  disposeLocales = registerPluginLocales('studio', STUDIO_LOCALES)
  window.location.hash = '#/studio'
})

afterEach(() => {
  cleanup()
  disposeLocales()
  Object.assign(api, { answered: [], created: [], details: {}, reviewed: [] })
  $openCard.set(null)
  $automationsOpen.set(false)
  $studioTab.set('home')
})

describe('where an address leads', () => {
  it('opens the full Kanban over the place the owner is on, and a step without a zone as its tab', () => {
    expect(studioRedirect('#/kanban', 'work')).toBe('/studio?tab=work&tool=kanban')
    expect(studioRedirect('#/kanban')).toBe('/studio?tool=kanban')
    expect(studioRedirect('#/whiteboard', 'work')).toBe('/studio?tab=idea')
    expect(studioRedirect('#/artifacts')).toBeNull()
    expect(toolFromHash('#/studio?tab=work&tool=kanban')).toBe('kanban')
    // The Whiteboard is drawn by its own tab, never over another.
    expect(toolFromHash('#/studio?tool=whiteboard')).toBeNull()
  })

  it('opens the Workflows editor over the place the owner is on: the automations have no tab of their own', () => {
    expect(studioRedirect('#/workflows', 'work')).toBe('/studio?tab=work&tool=workflows')
    expect(toolFromHash('#/studio?tab=work&tool=workflows')).toBe('workflows')
  })

  it("takes an earlier Automations tab's address to the Work zone, with the automations open", () => {
    expect(tabFromHash('#/studio?tab=automations')).toBe('work')

    window.location.hash = '#/studio?tab=automations'
    followAddress()

    expect($studioTab.get()).toBe('work')
    expect($automationsOpen.get()).toBe(true)
  })
})

describe("the project's cards, as a person follows them", () => {
  it('folds the columns into five lanes, the blocked card first in its lane', () => {
    const byLane = lanes(CARDS)

    expect(byLane.sort.map(c => c.id)).toEqual(['t_sort'])
    expect(byLane.doing.map(c => c.id)).toEqual(['t_pay', 't_cart'])
    expect(byLane.review.map(c => c.id)).toEqual(['t_menu'])
  })

  it('lists the agents, the stuck one first, with what each works on', () => {
    expect(agents(CARDS)).toEqual([
      { blocked: 1, name: 'dev', on: 'Coș de cumpărături', state: 'blocked' },
      { blocked: 0, name: 'writer', on: 'Meniul de navigare', state: 'idle' }
    ])
  })

  it('counts the cards finished each day, ending today', () => {
    const days = finishedPerDay(CARDS, new Date(2026, 10, 30), 3)

    expect(days).toEqual([
      { count: 0, day: '2026-11-28' },
      { count: 1, day: '2026-11-29' },
      { count: 0, day: '2026-11-30' }
    ])
  })
})

describe('the dashboard', () => {
  it("shows the project's numbers and only what waits in this project", async () => {
    mount(<Dashboard project={project} />)

    expect(await screen.findByRole('heading', { level: 1, name: 'Magazin de cafea' })).toBeTruthy()
    expect(screen.getByText('Blocked').nextSibling?.textContent).toBe('1')
    expect(screen.getByText('Alege furnizorul de plăți', { selector: 'span' })).toBeTruthy()
    expect(screen.queryByText('Altul')).toBeNull()
  })

  it('answers a blocked card in the Work zone, on that card', async () => {
    mount(<Dashboard project={project} />)

    fireEvent.click(await screen.findByRole('button', { name: 'Answer' }))

    expect($openCard.get()).toBe('t_pay')
    expect(window.location.hash).toBe('#/studio?tab=work')
  })

  it('turns an idea into a card to sort', async () => {
    mount(<Dashboard project={project} />)

    const field = await screen.findByPlaceholderText('Write an idea and press Enter…')
    fireEvent.change(field, { target: { value: 'Pachete cadou' } })
    fireEvent.keyDown(field, { key: 'Enter' })

    await waitFor(() => expect(api.created).toEqual([{ title: 'Pachete cadou', triage: true }]))
  })
})

describe('the Work zone', () => {
  it("answers an agent's question, and the card goes back to work", async () => {
    api.details.t_pay = detail({
      assignee: 'dev',
      id: 't_pay',
      question: 'Stripe or Netopia?',
      status: 'blocked',
      title: 'Alege furnizorul de plăți'
    })
    mount(<WorkZone project={project} />)

    fireEvent.click(await screen.findByRole('button', { name: /Alege furnizorul de plăți/ }))
    const panel = await screen.findByRole('complementary', { name: 'The open card' })

    expect(await within(panel).findByText('Stripe or Netopia?')).toBeTruthy()
    fireEvent.change(within(panel).getByPlaceholderText('Write your answer…'), { target: { value: 'Netopia.' } })
    fireEvent.click(within(panel).getByRole('button', { name: 'Send and resume' }))

    await waitFor(() => expect(api.answered).toEqual([{ card: 't_pay', text: 'Netopia.' }]))
  })

  it('approves a card waiting for review', async () => {
    api.details.t_menu = detail({
      id: 't_menu',
      result: 'Meniul e gata.',
      status: 'review',
      title: 'Meniul de navigare'
    })
    $openCard.set('t_menu')
    mount(<WorkZone project={project} />)

    const panel = await screen.findByRole('complementary', { name: 'The open card' })
    fireEvent.click(await within(panel).findByRole('button', { name: 'Approve' }))

    await waitFor(() => expect(api.reviewed).toEqual([{ approve: true, card: 't_menu', note: '' }]))
  })

  it('shows the automations beside the board, opens their editor, and gives the column back to a card', async () => {
    mount(<WorkZone project={project} />)

    fireEvent.click(await screen.findByRole('button', { name: /Automations · 1/ }))

    const panel = await screen.findByRole('complementary', { name: 'Automations' })

    expect(await within(panel).findByText('Raport săptămânal')).toBeTruthy()

    fireEvent.click(within(panel).getByRole('button', { name: 'Open the editor' }))
    expect(window.location.hash).toBe('#/studio?tool=workflows')

    fireEvent.click(screen.getByRole('button', { name: /Coș de cumpărături/ }))
    expect(screen.queryByRole('complementary', { name: 'Automations' })).toBeNull()
  })

  it('opens the full Kanban from the zone', async () => {
    $studioTab.set('work')
    mount(<WorkZone project={project} />)

    fireEvent.click(await screen.findByRole('button', { name: 'Full Kanban — the whole page' }))

    expect(window.location.hash).toBe('#/studio?tab=work&tool=kanban')
  })

  it('shows only the blocked cards when asked', async () => {
    mount(<WorkZone project={project} />)

    fireEvent.click(await screen.findByRole('button', { name: /Blocked · 1/ }))

    expect(screen.getByRole('button', { name: /Alege furnizorul de plăți/ })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Coș de cumpărături/ })).toBeNull()
  })
})
