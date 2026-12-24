/** Brain's Chats: one list, newest first, the group chats among the chats. */
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, expect, it, vi } from 'vitest'

import { StableNavigateProvider } from '@/app/stable-navigate'
import { group as paneGroup } from '@/components/pane-shell/tree/model'
import { $layoutTree } from '@/components/pane-shell/tree/store'
import { RootTooltipProvider } from '@/components/ui/tooltip'
import { registry } from '@/contrib/registry'
import type { SessionInfo } from '@/hermes'
import { en } from '@/i18n/en'
import { $hiddenSidebarAgents } from '@/store/agent-sidebar-preferences'
import { GROUP_CHAT_PANE_PREFIX } from '@/store/group-chat-focus'
import { $selectedStoredSessionId } from '@/store/session'
import { makeSessionInfo } from '@/test/session-info'

import { sessionRowKey } from '../simplified-session-identity'
import type { InterleavedRow } from '../simplified-session-list'
import { sessionAgentKey } from '../use-simplified-agents'

import { BrainChatList } from './brain-chat-list'

const noop = () => {}

const chat = (id: string, lastActive: number, profile = 'default') =>
  makeSessionInfo({ id, last_active: lastActive, profile, started_at: 1, title: id })

const group = (key: string, at: number, keep = false): InterleavedRow => ({ at, keep, key, node: <p>{key}</p> })

interface Options {
  byDay?: boolean
  groups?: InterleavedRow[]
  loadMore?: () => Promise<void>
  pinned?: SessionInfo[]
  searching?: boolean
}

function mount(sessions: SessionInfo[], { byDay = false, groups, loadMore, pinned = [], searching }: Options = {}) {
  const { container } = render(
    <MemoryRouter>
      <StableNavigateProvider>
        <RootTooltipProvider>
          <BrainChatList
            ambiguousIds={new Set()}
            byDay={byDay}
            hasMore={Boolean(loadMore)}
            interleaved={groups}
            loading={false}
            loadMore={loadMore ?? (async () => {})}
            onArchiveSession={noop}
            onBranchSession={noop}
            onDeleteSession={noop}
            onResumeSession={noop}
            onUpdate={noop}
            owner={null}
            pinnedIds={new Set(pinned.map(row => sessionRowKey(row)))}
            searching={searching}
            sessions={sessions}
          />
        </RootTooltipProvider>
      </StableNavigateProvider>
    </MemoryRouter>
  )

  return () => [...container.querySelectorAll('.portal-session-title, p')].map(node => node.textContent).filter(Boolean)
}

afterEach(() => {
  cleanup()
  $hiddenSidebarAgents.set([])
  $layoutTree.set(null)
  $selectedStoredSessionId.set(null)
})

it('places group chats among the chats by their last activity', () => {
  const order = mount([chat('new', 30), chat('old', 10)], {
    groups: [group('oldest group', 5), group('middle group', 20), group('unsaid group', Infinity)]
  })

  expect(order()).toEqual(['unsaid group', 'new', 'middle group', 'old', 'oldest group'])
})

it('names the days: today’s chats lead with no name, then Yesterday and Earlier', () => {
  const day = 24 * 60 * 60
  // From this moment, not from a clock hour: after midnight the list's day is still the one before.
  const now = Date.now() / 1000

  mount([chat('today', now), chat('last month', now - 30 * day)], {
    byDay: true,
    groups: [group('yesterday group', now - day)]
  })

  const list = window.document.querySelector('.brain-chat-list')!.textContent!
  const at = (text: string) => list.indexOf(text)

  expect(at('today')).toBeGreaterThanOrEqual(0)
  expect(at('today')).toBeLessThan(at(en.sidebar.dateDivider.yesterday))
  expect(at(en.sidebar.dateDivider.yesterday)).toBeLessThan(at('yesterday group'))
  expect(at('yesterday group')).toBeLessThan(at(en.pro.chats.earlier))
  expect(at(en.pro.chats.earlier)).toBeLessThan(at('last month'))
})

it('lists the group chats when there is no other chat', () => {
  expect(mount([], { groups: [group('only group', 5)] })()).toEqual(['only group'])
})

it('keeps an older group chat behind the fold with the chats of its age, unless it is the one open', () => {
  const chats = Array.from({ length: 40 }, (_, index) => chat(`chat ${index}`, 100 - index))
  const order = mount(chats, { groups: [group('old group', 1), group('open group', 2, true)] })

  expect(order()).toHaveLength(31)
  expect(order()).toContain('open group')
  expect(order()).not.toContain('old group')

  fireEvent.click(screen.getByRole('button', { name: /show/i }))
  expect(order()).toHaveLength(42)
  expect(order().at(-1)).toBe('old group')
})

it('leaves out pinned chats and hidden agents’ chats, and a search finds them', () => {
  const pinned = chat('pinned', 3)
  const hidden = chat('hidden', 2, 'writer')
  $hiddenSidebarAgents.set([sessionAgentKey(hidden, null)])

  const order = mount([pinned, hidden, chat('plain', 1)], { pinned: [pinned] })
  expect(order()).toEqual(['plain'])
  cleanup()

  expect(mount([pinned, hidden, chat('plain', 1)], { pinned: [pinned], searching: true })()).toHaveLength(3)
})

it('asks the backends for older chats once every loaded one is on screen', () => {
  const loadMore = vi.fn(async () => {})
  mount([chat('one', 1)], { loadMore })

  fireEvent.click(screen.getByRole('button', { name: /load/i }))
  expect(loadMore).toHaveBeenCalledOnce()
})

it('lets go of the chat a group chat’s tab covers, and selects it again when that tab goes', () => {
  $selectedStoredSessionId.set('one')
  mount([chat('one', 1)])

  const selected = () => window.document.querySelector('[aria-current="page"]')?.textContent
  const team = `${GROUP_CHAT_PANE_PREFIX}team`
  const front = (active: string) => act(() => $layoutTree.set(paneGroup(['workspace', team], { active, id: 'main' })))

  // After a restart the tab's place is there before its chat is: nothing covers the chat yet.
  front(team)
  expect(selected()).toContain('one')

  let close = () => {}
  act(() => {
    close = registry.register({ area: 'panes', id: team, render: () => null })
  })
  expect(selected()).toBeUndefined()
  front('workspace')
  expect(selected()).toContain('one')
  front(team)
  act(() => close())
  expect(selected()).toContain('one')
})
