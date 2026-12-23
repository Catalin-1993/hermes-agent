import { type NamedProject, projectsApi } from '@hermes/plugin-sdk'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type * as KanbanApi from './api'
import { createBoard } from './api'
import { boardForProject, boardSlugFor, linkProjects } from './project-link'
import type { BoardMeta } from './types'

let boards: BoardMeta[] = []

vi.mock('./api', async importOriginal => ({
  ...(await importOriginal<typeof KanbanApi>()),
  createBoard: vi.fn(async (slug: string, name: string) => {
    boards.push({ name, slug })

    return { board: { slug } }
  }),
  fetchBoards: vi.fn(async () => ({ boards: [...boards], current: 'default' })),
  writeLeadBrief: vi.fn(async (slug: string) => ({ cwd: `/kanban/boards/${slug}/lead` }))
}))

const project = (over: Partial<NamedProject>): NamedProject => ({
  boardSlug: null,
  color: null,
  folder: '/work/cafe',
  folders: ['/work/cafe'],
  icon: null,
  id: 'p_cafe',
  name: 'Cafe',
  ...over
})

describe('project ↔ board', () => {
  beforeEach(() => {
    boards = [{ name: 'Default', slug: 'default' }]
    vi.clearAllMocks()
    vi.spyOn(projectsApi, 'addFolder').mockResolvedValue()
    vi.spyOn(projectsApi, 'create').mockResolvedValue('p_new')
    vi.spyOn(projectsApi, 'setBoard').mockResolvedValue()
  })

  it('names a new board after its project, unique and never the default', () => {
    expect(boardSlugFor('Bistro Nova Șop', new Set())).toBe('bistro-nova-sop')
    expect(boardSlugFor('Cafe', new Set(['cafe']))).toBe('cafe-2')
    expect(boardSlugFor('Default', new Set())).toBe('default-2')
  })

  it('ties a board already working in the project folder, then lists its Lead under the project', async () => {
    boards.push({ default_workdir: '/work/cafe/', name: 'Cafe board', slug: 'cafe-board' })

    await linkProjects([project({})])

    expect(projectsApi.setBoard).toHaveBeenCalledWith('p_cafe', 'cafe-board')
    expect(projectsApi.addFolder).toHaveBeenCalledWith('p_cafe', '/kanban/boards/cafe-board/lead', 'Lead')
    expect(projectsApi.create).not.toHaveBeenCalled()
  })

  it('gives a board no project holds a project of its own, in its work folder or else its Lead folder', async () => {
    boards.push({ default_workdir: '/work/crypto', name: 'Crypto', slug: 'crypto' }, { name: 'Shop', slug: 'shop' })

    await linkProjects([])

    expect(projectsApi.create).toHaveBeenCalledWith(
      expect.objectContaining({ boardSlug: 'crypto', folder: '/work/crypto', name: 'Crypto' })
    )
    expect(projectsApi.create).toHaveBeenCalledWith(
      expect.objectContaining({ boardSlug: 'shop', folder: '/kanban/boards/shop/lead', name: 'Shop' })
    )
    expect(projectsApi.create).not.toHaveBeenCalledWith(expect.objectContaining({ boardSlug: 'default' }))
  })

  it('leaves a second board in a project’s folder with that project, making no duplicate', async () => {
    boards.push(
      { default_workdir: '/work/cafe', name: 'Old cafe', slug: 'cafe' },
      { default_workdir: '/work/cafe', name: 'Cafe', project_id: 'p_cafe', slug: 'cafe-2' }
    )

    await linkProjects([project({ boardSlug: 'cafe-2', folders: ['/work/cafe', '/kanban/boards/cafe-2/lead'] })])

    expect(projectsApi.create).not.toHaveBeenCalled()
    expect(projectsApi.setBoard).not.toHaveBeenCalled()
    expect(projectsApi.addFolder).toHaveBeenCalledWith('p_cafe', '/kanban/boards/cafe/lead', 'Lead')
  })

  it('makes one project for two boards working in the same folder', async () => {
    boards.push(
      { default_workdir: '/work/crypto', name: 'Crypto', slug: 'crypto' },
      { default_workdir: '/work/crypto', name: 'Crypto again', slug: 'crypto-2' }
    )

    await linkProjects([])

    expect(projectsApi.create).toHaveBeenCalledTimes(1)
  })

  it('makes a project its board once, however many surfaces ask', async () => {
    const cafe = project({})
    const [first, second] = await Promise.all([boardForProject(cafe), boardForProject(cafe)])

    expect(first).toBe('cafe')
    expect(second).toBe('cafe')
    expect(createBoard).toHaveBeenCalledTimes(1)
    expect(createBoard).toHaveBeenCalledWith('cafe', 'Cafe', 'p_cafe')
    expect(projectsApi.setBoard).toHaveBeenCalledWith('p_cafe', 'cafe')
  })
})
