import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// eslint-disable-next-line no-restricted-imports
import { registerPluginLocales } from '@/i18n/plugin-i18n'

import type * as StudioApi from './api'
import type { StudioProject, WaitingItem } from './api'
import { STUDIO_LOCALES } from './copy'
import { StudioHome } from './home'
import { $studioTab } from './navigation'
import { NewProjectDialog } from './new-project'
import { $projectId } from './project'
import { ProjectActions } from './project-actions'
import { ProjectSwitcher } from './switcher'

const project = (overrides: Partial<StudioProject> = {}): StudioProject => ({
  board: 'cafea',
  color: '',
  created_at: 1,
  goal: 'Lansare în 14 zile',
  id: 'sp_cafea',
  library_folder: '',
  name: 'Magazin de cafea',
  step: 'work',
  updated_at: 1,
  ...overrides
})

const api = vi.hoisted(() => ({
  projects: [] as StudioProject[],
  waiting: [] as WaitingItem[],
  created: [] as { color: string; goal: string; name: string }[],
  updated: [] as { id: string; step?: string }[],
  deleted: [] as string[]
}))

vi.mock('./api', async importOriginal => ({
  ...(await importOriginal<typeof StudioApi>()),
  createProject: vi.fn(async (body: { color: string; goal: string; name: string }) => {
    api.created.push(body)

    return { ...project(), board: 'nou', id: 'sp_nou', name: body.name, step: 'idea' } satisfies StudioProject
  }),
  deleteProject: vi.fn(async (id: string) => {
    api.deleted.push(id)
    api.projects = api.projects.filter(entry => entry.id !== id)

    return { ok: true }
  }),
  fetchProjects: vi.fn(async () => api.projects),
  fetchWaiting: vi.fn(async () => api.waiting),
  updateProject: vi.fn(async (id: string, body: { step?: StudioProject['step'] }) => {
    api.updated.push({ id, ...body })

    return { ...project(), ...body }
  })
}))

let disposeLocales: () => void = () => undefined
const boardsAsked: string[] = []
const onOpenBoard = (event: Event) => boardsAsked.push((event as CustomEvent<{ slug: string }>).detail.slug)

const mount = (node: ReactNode) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      {node}
    </QueryClientProvider>
  )

beforeEach(() => {
  disposeLocales = registerPluginLocales('studio', STUDIO_LOCALES)
  window.addEventListener('hermes:kanban:open-board', onOpenBoard)
  window.location.hash = '#/studio'
})

afterEach(() => {
  cleanup()
  disposeLocales()
  window.removeEventListener('hermes:kanban:open-board', onOpenBoard)
  boardsAsked.length = 0
  Object.assign(api, { created: [], deleted: [], projects: [], updated: [], waiting: [] })
  $projectId.set(null)
  $studioTab.set('home')
})

describe("Studio's Home", () => {
  it('shows a beginner how the steps go until the first project exists', async () => {
    mount(<StudioHome />)

    expect(await screen.findByRole('list', { name: 'The steps of a project' })).toBeTruthy()
    expect(screen.queryByText('Your projects')).toBeNull()
    expect(screen.getByRole('button', { name: /New project/ })).toBeTruthy()
  })

  it('lists what waits on the owner, and a card opens its project board in the Work tab', async () => {
    api.projects = [project()]
    api.waiting = [
      { board: 'cafea', id: 't1', kind: 'card', project: 'sp_cafea', status: 'blocked', title: 'Alege furnizorul' }
    ]

    mount(<StudioHome />)
    fireEvent.click(await screen.findByText('Alege furnizorul'))

    expect($projectId.get()).toBe('sp_cafea')
    expect(boardsAsked).toEqual(['cafea'])
    expect(window.location.hash).toBe('#/studio?tab=work')
    expect(screen.queryByRole('list', { name: 'The steps of a project' })).toBeNull()
  })

  it('opens a project at the step it reached', async () => {
    api.projects = [project({ step: 'results' })]

    mount(<StudioHome />)
    fireEvent.click(await screen.findByText('Magazin de cafea'))

    expect($projectId.get()).toBe('sp_cafea')
    expect(window.location.hash).toBe('#/studio?tab=results')
  })
})

describe('a new project', () => {
  it('is made from its name and goal, opened, and starts on the Idea tab', async () => {
    const onClose = vi.fn()
    mount(<NewProjectDialog onClose={onClose} open />)

    const dialog = await screen.findByRole('dialog')
    fireEvent.change(within(dialog).getByPlaceholderText('Coffee shop'), { target: { value: '  Cafea bună ' } })
    fireEvent.change(within(dialog).getByPlaceholderText(/online shop/), { target: { value: 'Vânzări' } })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Create project' }))

    await waitFor(() => expect(onClose).toHaveBeenCalled())
    expect(api.created).toEqual([{ color: '', goal: 'Vânzări', name: 'Cafea bună' }])
    expect($projectId.get()).toBe('sp_nou')
    expect(boardsAsked).toEqual(['nou'])
    expect(window.location.hash).toBe('#/studio?tab=idea')
  })

  it('cannot be made without a name', async () => {
    mount(<NewProjectDialog onClose={() => undefined} open />)

    const create = within(await screen.findByRole('dialog')).getByRole('button', { name: 'Create project' })

    expect((create as HTMLButtonElement).disabled).toBe(true)
  })
})

describe("the header's action", () => {
  it('moves the project on from the step it reached, and opens the next step', async () => {
    mount(<ProjectActions project={project({ step: 'idea' })} tab="idea" />)

    await act(async () => fireEvent.click(screen.getByRole('button', { name: /Done, go to Work/ })))

    await waitFor(() => expect(window.location.hash).toBe('#/studio?tab=work'))
    expect(api.updated).toEqual([{ id: 'sp_cafea', step: 'work' }])
    expect(boardsAsked).toEqual(['cafea'])
  })

  it('offers no move on a step the project has not reached', () => {
    mount(<ProjectActions project={project({ step: 'idea' })} tab="results" />)

    expect(screen.queryByRole('button', { name: /Done, go to/ })).toBeNull()
  })
})

describe('the project menu', () => {
  it('deletes the open project after asking, and Studio is left with none open', async () => {
    api.projects = [project()]
    $projectId.set('sp_cafea')
    mount(<ProjectSwitcher />)

    const trigger = await screen.findByRole('button', { name: 'Open project' })

    await waitFor(() => expect(trigger.textContent).toContain('Magazin de cafea'))
    act(() => fireEvent.pointerDown(trigger, { button: 0 }))
    act(() => screen.getByRole('menuitem', { name: /Delete project/ }).click())

    const dialog = await screen.findByRole('dialog')

    expect(api.deleted).toEqual([])
    await act(async () => fireEvent.click(within(dialog).getByRole('button', { name: 'Delete' })))

    await waitFor(() => expect(api.deleted).toEqual(['sp_cafea']))
    expect($projectId.get()).toBeNull()
  })
})
