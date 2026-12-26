import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { atom } from 'nanostores'
import { afterEach, beforeAll, beforeEach, expect, it } from 'vitest'

import { PRIMARY_SESSION_VIEW, SessionViewProvider } from '@/app/chat/session-view'
import type { SidebarProjectTree } from '@/app/chat/sidebar/projects/workspace-groups'
import { en } from '@/i18n/en'
import { $proMode } from '@/store/pro-mode'
import { $projectTree } from '@/store/project-tree'
import { stubMenuDomApis, stubResizeObserver } from '@/test/jsdom'

import { ChatWorkplace } from './chat-workplace'

const shop: SidebarProjectTree = {
  folders: ['/work/shop'],
  id: 'shop',
  label: 'My shop',
  path: '/work/shop',
  repos: [],
  sessionCount: 0
}

const chat = (cwd: string) => (
  <SessionViewProvider value={{ ...PRIMARY_SESSION_VIEW, $storedId: atom<null | string>(null) }}>
    <ChatWorkplace cwd={cwd} />
  </SessionViewProvider>
)

const names = () => screen.queryAllByRole('button').map(button => button.getAttribute('aria-label'))

beforeAll(() => {
  stubResizeObserver()
  stubMenuDomApis()
})

beforeEach(() => {
  $proMode.set(true)
  $projectTree.set([shop])
})

afterEach(() => {
  cleanup()
  $projectTree.set([])
  $proMode.set(false)
})

it('says the folder the chat works in, or that there is one to open', () => {
  const { rerender } = render(chat('/work/shop/pages'))
  expect(names()).toEqual(['Working folder: pages'])

  rerender(chat(''))
  expect(names()).toEqual([`Working folder: ${en.rightSidebar.openFolder}`])
})

it('opens the projects to work in instead and what to do with the folder', async () => {
  render(chat('/work/shop'))
  fireEvent.pointerDown(screen.getByRole('button'), { button: 0 })

  const rows = within(await screen.findByRole('menu'))
    .getAllByRole('menuitem')
    .map(row => row.textContent)

  expect(rows).toContain('My shop')
  expect(rows).toContain(en.fileMenu.copyPath)
})

it('is Brain’s alone', () => {
  $proMode.set(false)
  render(chat('/work/shop'))
  expect(names()).toEqual([])
})
