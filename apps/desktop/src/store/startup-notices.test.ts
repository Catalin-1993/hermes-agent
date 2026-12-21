// @vitest-environment jsdom
import { beforeEach, expect, test } from 'vitest'

import { notificationTray } from '@/app/discovery/tray-items'

import { clearAgentNotice, showAgentNotice } from './agent-notices'
import { $notifications, clearNotifications } from './notifications'
import { setProMode } from './pro-mode'
import { $startupNotices, clearStartupNotice, recordStartupNotice } from './startup-notices'

const plugin = {
  key: 'startup-warning.0badf00d',
  kind: 'sticky',
  level: 'warn',
  text: 'Plugin update for weixin could not be applied automatically. Run `hermes plugins update weixin`.'
}

const inBell = () => notificationTray.$listed.get().some(({ id }) => id === 'startup-notices')
const news = () => notificationTray.$unseen.get().has('startup-notices')

beforeEach(() => {
  for (const { id } of $startupNotices.get()) {
    clearStartupNotice(id, 1)
  }

  clearNotifications()
  setProMode(true)
})

test('in Brain, news about the installation is listed in the bell and never covers the chat', () => {
  showAgentNotice(plugin)

  expect($notifications.get()).toEqual([])
  expect(inBell()).toBe(true)
  expect(news()).toBe(true)
})

test('the community app keeps showing it over the chat', () => {
  setProMode(false)
  showAgentNotice(plugin)

  expect($notifications.get()).toHaveLength(1)
  expect(inBell()).toBe(false)
})

test('a notice about something else still interrupts in Brain', () => {
  showAgentNotice({ key: 'credits.depleted', kind: 'sticky', level: 'error', text: '✕ Credit access paused' })

  expect($notifications.get()).toHaveLength(1)
  expect(inBell()).toBe(false)
})

test('the low-disk question waits in the bell with its full text, and leaves once answered', () => {
  showAgentNotice({
    detail: 'Old chats take 2 GB. Prune them?',
    key: 'sessions.auto_prune',
    kind: 'sticky',
    level: 'warn',
    text: '⚠ Low disk (6.9 GB free) · /autoprune on|off|later'
  })

  expect($notifications.get()).toEqual([])
  expect($startupNotices.get()[0]).toMatchObject({
    body: 'Old chats take 2 GB. Prune them?',
    title: 'Low disk (6.9 GB free)'
  })

  clearAgentNotice('sessions.auto_prune', { owner: { backend: '', sessionId: 's1' }, scope: 'session' })
  expect(inBell()).toBe(false)
})

test('the same line from another agent is one row, and is not news again once seen', () => {
  showAgentNotice(plugin)
  notificationTray.markAllSeen()
  showAgentNotice(plugin)

  expect($startupNotices.get()).toHaveLength(1)
  expect(news()).toBe(false)
})

test('a line put away stays away while other agents repeat it, and returns after a week', () => {
  const notice = { id: 'startup-warning.week', body: '', kind: 'warning', title: 'Again' } as const
  const day = 24 * 60 * 60 * 1000

  recordStartupNotice(notice, 1)
  clearStartupNotice(notice.id, 1)
  recordStartupNotice(notice, day)
  expect($startupNotices.get()).toEqual([])

  recordStartupNotice(notice, 8 * day)
  expect($startupNotices.get()).toHaveLength(1)
})
