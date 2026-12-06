// @vitest-environment jsdom
import type * as Sdk from '@hermes/plugin-sdk'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type * as StudioApi from './api'
import type { ProjectCard, StudioProject } from './api'
import { copyFor } from './copy'
import { projectSummary, reportTable } from './results'
import { makeReport, saveToLibrary } from './save'

const ro = copyFor('ro')

const project: StudioProject = {
  board: 'cafea',
  color: '',
  created_at: 1,
  goal: 'Lansare în 14 zile',
  id: 'sp_cafea',
  library_folder: '',
  name: 'Magazin de cafea',
  step: 'results',
  updated_at: 1
}

// 2026-11-02 and 2026-11-05, at noon UTC: the same day in every time zone a test machine may be in.
const NOV_2 = Date.UTC(2026, 10, 2, 12) / 1000
const NOV_5 = Date.UTC(2026, 10, 5, 12) / 1000

const card = (overrides: Partial<ProjectCard>): ProjectCard => ({
  assignee: null,
  completed_at: null,
  id: 't',
  result: '',
  started_at: null,
  status: 'todo',
  title: '',
  ...overrides
})

const CARDS: ProjectCard[] = [
  card({ assignee: 'default', completed_at: NOV_5, id: 't2', result: 'Coșul merge.', status: 'done', title: 'Coș' }),
  card({ id: 't3', status: 'blocked', title: 'Plăți' }),
  card({ completed_at: NOV_2, id: 't1', result: 'Pagina e gata.', status: 'done', title: 'Pagina principală' })
]

const fake = vi.hoisted(() => ({
  asked: [] as string[],
  cards: [] as ProjectCard[],
  items: new Map<string, { id: string; kind: string; parentId?: string; title: string; trashed_at?: number }>(),
  pages: [] as { markdown?: string; parentId?: string; title: string; visibility?: string }[],
  updated: [] as { id: string; library_folder?: string }[]
}))

vi.mock('@hermes/plugin-sdk', async importOriginal => ({
  ...(await importOriginal<typeof Sdk>()),
  askHermesBeside: vi.fn(async (prompt: string) => void fake.asked.push(prompt)),
  library: {
    createFolder: vi.fn(async (title: string) => {
      const folder = { id: `fd_${fake.items.size}`, kind: 'folder', title }
      fake.items.set(folder.id, folder)

      return folder
    }),
    createPage: vi.fn(async (page: { markdown?: string; parentId?: string; title: string; visibility?: string }) => {
      fake.pages.push(page)

      return { id: `pg_${fake.pages.length}`, kind: 'page', title: page.title }
    }),
    get: vi.fn(async (id: string) => {
      const item = fake.items.get(id)

      return item ?? Promise.reject(new Error('not found'))
    })
  }
}))

vi.mock('./api', async importOriginal => ({
  ...(await importOriginal<typeof StudioApi>()),
  fetchProjectCards: vi.fn(async () => fake.cards),
  updateProject: vi.fn(async (id: string, body: { library_folder?: string }) => {
    fake.updated.push({ id, ...body })

    return { ...project, ...body }
  })
}))

afterEach(() => {
  fake.asked.length = 0
  fake.cards = []
  fake.items.clear()
  fake.pages.length = 0
  fake.updated.length = 0
})

describe('a project’s results, from the cards on its board', () => {
  it('a report has one row per finished card, the first finished first', () => {
    expect(reportTable(CARDS, ro.results)).toEqual({
      columns: ['Card', 'Cine', 'Terminat la', 'Rezultat'],
      rows: [
        ['Pagina principală', '', '2026-11-02', 'Pagina e gata.'],
        ['Coș', 'default', '2026-11-05', 'Coșul merge.']
      ]
    })
  })

  it('the summary says the goal, the step reached, what was finished and what is still open', () => {
    const summary = projectSummary(project, CARDS, ro, new Date(2026, 10, 30))

    expect(summary).toContain('# Magazin de cafea\n\nLansare în 14 zile')
    expect(summary).toContain('**Pasul:** Rezultate (Pasul 3 din 3)')
    expect(summary).toContain('## Terminat (2)\n\n- **Pagina principală** — Pagina e gata. (2026-11-02)')
    expect(summary).toContain('## Încă deschis (1)\n\n- Plăți · Blocat')
  })
})

describe('Make a report', () => {
  it('hands Brain the table of the finished work, to open as a Data report', async () => {
    fake.cards = CARDS

    expect(await makeReport(project, ro)).toBe(true)
    expect(fake.asked[0]).toContain('data_create')
    expect(fake.asked[0]).toContain('„Magazin de cafea — lucru terminat”')
    expect(fake.asked[0]).toContain('"Pagina principală"')
  })

  it('asks nothing while fewer than two cards are finished', async () => {
    fake.cards = CARDS.slice(0, 2)

    expect(await makeReport(project, ro)).toBe(false)
    expect(fake.asked).toEqual([])
  })
})

describe('Save to Library', () => {
  it('saves the summary in the project’s own folder, and asks Brain to fill the report and board pages there', async () => {
    fake.cards = CARDS

    await saveToLibrary(project, ro, { board: true, report: true }, new Date(2026, 10, 30))

    const [folder] = [...fake.items.values()]
    expect(folder).toMatchObject({ kind: 'folder', title: 'Magazin de cafea' })
    expect(fake.updated).toEqual([{ id: 'sp_cafea', library_folder: folder.id }])
    expect(fake.pages.map(page => [page.title, page.parentId, page.visibility])).toEqual([
      ['Magazin de cafea — rezumat', folder.id, undefined],
      ['Magazin de cafea — raport', folder.id, 'open'],
      ['Magazin de cafea — tablă', folder.id, 'open']
    ])
    expect(fake.pages[0].markdown).toContain('## Terminat (2)')
    expect(fake.asked[0]).toContain('(id pg_2)')
    expect(fake.asked[0]).toContain('(id pg_3)')
  })

  it('keeps using the folder the project already has, and makes a new one when it was thrown away', async () => {
    fake.items.set('fd_kept', { id: 'fd_kept', kind: 'folder', title: 'Magazin de cafea' })
    await saveToLibrary({ ...project, library_folder: 'fd_kept' }, ro, { board: false, report: false })

    expect(fake.pages[0].parentId).toBe('fd_kept')
    expect(fake.updated).toEqual([])
    expect(fake.asked).toEqual([])

    fake.items.set('fd_kept', { id: 'fd_kept', kind: 'folder', title: 'Magazin de cafea', trashed_at: 5 })
    await saveToLibrary({ ...project, library_folder: 'fd_kept' }, ro, { board: false, report: false })

    expect(fake.pages[1].parentId).not.toBe('fd_kept')
    expect(fake.updated).toHaveLength(1)
  })
})
