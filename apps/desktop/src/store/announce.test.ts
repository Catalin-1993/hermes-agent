import { afterEach, beforeEach, expect, it } from 'vitest'

import { announce } from './announce'
import { $notificationFeed, clearFeed } from './notification-feed'
import { $notifications, clearNotifications } from './notifications'
import { setProMode } from './pro-mode'

const failedRun = (run: string) =>
  announce({ detail: 'No task', key: run, kind: 'error', message: '“Report” failed.', path: '/workflows' })

const reset = () => {
  setProMode(false)
  clearFeed()
  clearNotifications()
}

beforeEach(reset)
afterEach(reset)

it('lists what happened on its own in Brain’s bell, with nothing over the screen', () => {
  setProMode(true)
  failedRun('run-1')
  failedRun('run-1')
  failedRun('run-2')
  announce({ key: 'run-3', kind: 'warning', message: '“Post” is waiting for you.', path: '/workflows', waits: true })

  expect($notifications.get()).toEqual([])
  expect($notificationFeed.get().map(({ body, failed, kind, title }) => [title, body, kind, failed])).toEqual([
    ['“Post” is waiting for you.', undefined, 'question', false],
    ['“Report” failed.', 'No task', 'plugin', true],
    ['“Report” failed.', 'No task', 'plugin', true]
  ])
  expect($notificationFeed.get()[0].target).toEqual({ kind: 'route', path: '/workflows' })
})

it('stays a toast in the community app', () => {
  failedRun('run-1')

  expect($notifications.get().map(({ message }) => message)).toEqual(['“Report” failed.'])
  expect($notificationFeed.get()).toEqual([])
})
