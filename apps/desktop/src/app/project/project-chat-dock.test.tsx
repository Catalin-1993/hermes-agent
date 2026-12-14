/** A chat in a named project shows the project bar with one hub button; other chats show nothing; agents reach "+". */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { COMPOSER_AREAS } from '@/app/chat/composer/contrib'
import { PROJECT_PANEL_AREA } from '@/contrib/project-panel'
import { registry } from '@/contrib/registry'
import { setInterfaceMode } from '@/store/interface-mode'
import { $proMode } from '@/store/pro-mode'
import { $profiles } from '@/store/profile'
import { $projectHubOpen, setProjectHubOpen } from '@/store/project-hub'
import { $projectTree } from '@/store/project-tree'
import { $shellChoice } from '@/store/shell-variant'

import { ProjectChatDock } from './project-chat-dock'

vi.mock('@/api/mcp', () => ({ listMcpServers: vi.fn(async () => ({ servers: [] })) }))

const tree = (extra: object = {}) =>
  [{ id: 'p_1', label: 'Cafenea', path: '/cafe', repos: [], sessionCount: 0, ...extra }] as never

beforeEach(() => {
  localStorage.clear()
  // Simple mode: Portal has no chat tab row there, so the bar at the top of the chat names the project.
  act(() => setInterfaceMode('simple'))
  act(() => setProjectHubOpen(false))
  act(() => $projectTree.set(tree()))
  act(() =>
    $profiles.set([
      { is_default: true, name: 'default' },
      { is_default: false, name: 'max' }
    ] as never)
  )
})

afterEach(() => {
  cleanup()
  act(() => $projectTree.set([]))
})

const show = (cwd: string) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <ProjectChatDock cwd={cwd} />
      </MemoryRouter>
    </QueryClientProvider>
  )

describe('project chat dock', () => {
  it('leaves the bar out while the chat is still the project page, which shows the name itself', () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter>
          <ProjectChatDock cwd="/cafe/menu" onPage />
        </MemoryRouter>
      </QueryClientProvider>
    )

    expect(screen.queryByRole('heading', { name: 'Cafenea' })).toBeNull()
  })

  it('shows the project name and one Project hub button that opens and closes the hub', async () => {
    show('/cafe/menu')

    // No window top row to share here, so the name and button fall back to a bar at the top of the chat.
    expect(await screen.findByRole('heading', { name: 'Cafenea' })).toBeTruthy()
    expect(screen.queryByLabelText('Project hub', { selector: 'aside' })).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Project hub' }))
    expect(screen.getByLabelText('Project hub', { selector: 'aside' })).toBeTruthy()
    expect($projectHubOpen.get()).toBe(true)

    fireEvent.click(screen.getByRole('button', { name: 'Project hub' }))
    expect(screen.queryByLabelText('Project hub', { selector: 'aside' })).toBeNull()
  })

  it('leaves the hub out while a plugin draws the project panel in the side panel, keeping the name', async () => {
    let dispose = () => {}
    act(() => {
      dispose = registry.register({ area: PROJECT_PANEL_AREA, data: {}, id: 'kanban:project-panel' })
    })

    try {
      show('/cafe/menu')

      expect(await screen.findByRole('heading', { name: 'Cafenea' })).toBeTruthy()
      expect(screen.queryByRole('button', { name: 'Project hub' })).toBeNull()
    } finally {
      act(() => dispose())
    }
  })

  it("leaves the name to Portal's Engineer tab row, which names the project first", async () => {
    act(() => setInterfaceMode('advanced'))
    show('/cafe/menu')

    expect(await screen.findByRole('button', { name: 'Project hub' })).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Cafenea' })).toBeNull()
  })

  it('shows nothing for a chat outside a named project, or in an auto-discovered one', () => {
    show('/elsewhere')
    expect(screen.queryByRole('heading')).toBeNull()

    cleanup()
    act(() => $projectTree.set(tree({ isAuto: true })))
    show('/cafe')
    expect(screen.queryByRole('heading')).toBeNull()
  })

  it('offers each agent in the classic composer + menu and takes the row away when the agent is gone', () => {
    act(() => $shellChoice.set(false))
    show('/elsewhere')

    const labels = () =>
      registry
        .getArea(COMPOSER_AREAS.attachments)
        .map(row => row.data as { group?: string; label: string })
        .filter(row => row.group === 'agents')
        .map(row => row.label)

    expect(labels()).toEqual(['max'])

    act(() => $profiles.set([{ is_default: true, name: 'default' }] as never))
    expect(labels()).toEqual([])
  })

  // Brain over the community interface: Portal's + menu lists rows flat and keeps the agents in its left
  // navigation, so the agent rows stay out of it.
  // Pro Mode brings Brain's chat bar into the community interface, and with it the Agents submenu.
  it('offers the agents in the community interface while Pro Mode is on', () => {
    act(() => {
      $shellChoice.set(null)
      $proMode.set(true)
    })
    show('/elsewhere')

    const agentRows = registry
      .getArea(COMPOSER_AREAS.attachments)
      .filter(row => (row.data as { group?: string }).group === 'agents')

    expect(agentRows.map(row => (row.data as { label: string }).label)).toEqual(['max'])
    act(() => $proMode.set(false))
  })

  it('keeps the agents out of the community (Portal) + menu', () => {
    act(() => $shellChoice.set(null))
    show('/elsewhere')

    const agentRows = registry
      .getArea(COMPOSER_AREAS.attachments)
      .filter(row => (row.data as { group?: string }).group === 'agents')

    expect(agentRows).toEqual([])
  })

  describe('with a top row to share (the chat column has a zone header)', () => {
    const inColumn = () => {
      const zone = window.document.createElement('div')
      zone.setAttribute('data-tree-group', '')
      const header = window.document.createElement('div')
      header.setAttribute('data-panel-header', '')
      const body = window.document.createElement('div')
      zone.append(header, body)
      window.document.body.append(zone)

      return render(
        <QueryClientProvider client={new QueryClient()}>
          <MemoryRouter>
            <ProjectChatDock cwd="/cafe/menu" />
          </MemoryRouter>
        </QueryClientProvider>,
        { container: body }
      )
    }

    beforeEach(() => {
      vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
        bottom: 44,
        height: 44,
        left: 0,
        right: 800,
        top: 0,
        width: 800,
        x: 0,
        y: 0,
        toJSON: () => ({})
      } as DOMRect)
    })

    afterEach(() => {
      cleanup()
      vi.restoreAllMocks()
      window.document.body.innerHTML = ''
    })

    it('lifts only the hub button into the row in classic: the row names the project first itself', async () => {
      act(() => $shellChoice.set(false))
      inColumn()

      expect(await screen.findByRole('button', { name: 'Project hub' })).toBeTruthy()
      expect(screen.queryByRole('heading', { name: 'Cafenea' })).toBeNull()
    })

    // Brain over the community interface: Portal's top row holds its own controls (the right sidebar toggle),
    // which the lifted hub button used to cover.
    it('keeps them in the bar at the top of the chat in Portal, off the community top row', async () => {
      act(() => $shellChoice.set(null))
      const { container } = inColumn()

      expect(await screen.findByRole('heading', { name: 'Cafenea' })).toBeTruthy()
      expect(window.document.querySelector('[data-project-title]')).toBeNull()
      expect(container.querySelector('[data-project-bar] button')?.textContent).toContain('Project hub')
    })
  })
})
