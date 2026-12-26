import { act, cleanup, render } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'

import type { SidebarProjectTree } from '@/app/chat/sidebar/projects/workspace-groups'
import { $projectTree } from '@/store/project-tree'
import { $selectedStoredSessionId, setSessions } from '@/store/session'
import { $sessionTiles } from '@/store/session-states'
import { makeSessionInfo } from '@/test/session-info'

import { ProjectBeforeChatName, ProjectTabName } from './project-tab-name'

const project = (id: string, label: string, extra: Partial<SidebarProjectTree> = {}): SidebarProjectTree => ({
  folders: [`/work/${id}`],
  id,
  label,
  path: `/work/${id}`,
  repos: [],
  sessionCount: 0,
  ...extra
})

/** The project each of these columns names. */
const named = (...panes: string[]) => {
  const { container } = render(
    <>
      {panes.map(pane => (
        <div key={pane}>
          <ProjectTabName paneId={pane} />
        </div>
      ))}
    </>
  )

  return () => [...container.children].map(({ textContent }) => textContent)
}

afterEach(() => {
  cleanup()
  $projectTree.set([])
  $selectedStoredSessionId.set(null)
  $sessionTiles.set([])
  setSessions([])
})

it('names in each column the project of the chat that column shows, and none for a chat outside one', () => {
  $projectTree.set([project('shop', 'Shop'), project('blog', 'Blog'), project('tmp', 'tmp', { isAuto: true })])
  setSessions([
    makeSessionInfo({ cwd: '/work/shop/pages', id: 'a' }),
    makeSessionInfo({ cwd: '/work/blog', id: 'b' }),
    makeSessionInfo({ cwd: '/work/tmp', id: 'c' })
  ])
  $selectedStoredSessionId.set('a')

  const columns = named('workspace', 'session-tile:b', 'session-tile:c', 'preview-tile:page')
  expect(columns()).toEqual(['SShop', 'BBlog', '', ''])

  act(() => $selectedStoredSessionId.set('c'))
  expect(columns()).toEqual(['', 'BBlog', '', ''])
})

it("says a chat's project in its own tab, and nothing in the tab of a chat outside one", () => {
  $projectTree.set([project('shop', 'Shop'), project('tmp', 'tmp', { isAuto: true })])
  setSessions([makeSessionInfo({ cwd: '/work/shop', id: 'a' }), makeSessionInfo({ cwd: '/work/tmp', id: 'c' })])

  const { container } = render(
    <>
      <p>
        <ProjectBeforeChatName paneId="session-tile:a" />
        Prices
      </p>
      <p>
        <ProjectBeforeChatName paneId="session-tile:c" />
        Notes
      </p>
    </>
  )

  expect([...container.children].map(({ textContent }) => textContent)).toEqual(['ShopPrices', 'Notes'])
})
