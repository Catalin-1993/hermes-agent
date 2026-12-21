// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { notificationTray, TRAY_ITEMS } from '@/app/discovery/tray-items'

import { CRASH_HELP_URL, showCrashRecoveryNotices } from './crash-recovery-notice'
import { $notifications } from './notifications'
import { setProMode } from './pro-mode'
import { $startupNotices, clearStartupNotice } from './startup-notices'

const { Card } = TRAY_ITEMS.find(({ id }) => id === 'startup-notices')!
const openExternal = vi.fn()
const revealLogs = vi.fn(async () => undefined)

beforeEach(() => {
  $notifications.set([])
  vi.stubGlobal('hermesDesktop', {
    openExternal,
    revealLogs,
    takeCrashRecoveryNotices: async () => [{ kind: 'unclean-exit' }]
  })
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

test('in Brain, a crash is told in the bell, with the logs and help it offered over the chat', async () => {
  setProMode(true)
  await showCrashRecoveryNotices()

  expect($notifications.get()).toEqual([])
  expect(notificationTray.$unseen.get().has('startup-notices')).toBe(true)

  render(<Card close={() => {}} dismiss={() => {}} unseen />)
  fireEvent.click(screen.getByRole('button', { name: 'Open logs' }))
  fireEvent.click(screen.getByRole('button', { name: 'Get help' }))

  expect(revealLogs).toHaveBeenCalled()
  expect(openExternal).toHaveBeenCalledWith(CRASH_HELP_URL)
})

test('the next crash is news again although the last one was put away', async () => {
  vi.useFakeTimers()
  setProMode(true)
  await showCrashRecoveryNotices()
  clearStartupNotice($startupNotices.get()[0].id)
  notificationTray.markAllSeen()
  vi.advanceTimersByTime(60_000)

  await showCrashRecoveryNotices()

  expect($startupNotices.get()).toHaveLength(1)
  expect(notificationTray.$unseen.get().has('startup-notices')).toBe(true)
})

test('the community app keeps telling it over the chat', async () => {
  setProMode(false)
  await showCrashRecoveryNotices()

  expect($notifications.get()).toHaveLength(1)
})
