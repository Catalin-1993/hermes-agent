// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { $brainNavPeek, installBrainNavPeek, leaveBrainNav, peekBrainNav, pressBrainNavButton } from './brain-nav-peek'
import { $globalNavHidden } from './global-nav'
import { SIDEBAR_PEEK_CLOSE_GRACE_MS } from './sidebar-peek'

let stop = () => {}

beforeEach(() => {
  vi.useFakeTimers()
  document.elementFromPoint = () => null
  $globalNavHidden.set(true)
  stop = installBrainNavPeek()
})

afterEach(() => {
  stop()
  $globalNavHidden.set(false)
  vi.useRealTimers()
})

it('comes out while the pointer is on the button and goes back after it leaves', () => {
  peekBrainNav()
  expect($brainNavPeek.get()).toBe(true)
  expect($globalNavHidden.get()).toBe(true)

  leaveBrainNav()
  vi.advanceTimersByTime(SIDEBAR_PEEK_CLOSE_GRACE_MS)
  expect($brainNavPeek.get()).toBe(false)
})

it('stays out while the pointer is in the menu', () => {
  const menu = document.createElement('nav')
  menu.dataset.slot = 'global-nav'
  document.elementFromPoint = () => menu

  peekBrainNav()
  leaveBrainNav()
  vi.advanceTimersByTime(SIDEBAR_PEEK_CLOSE_GRACE_MS)
  expect($brainNavPeek.get()).toBe(true)
})

it('a press docks a menu that is out, and the next press puts it away without it peeking back', () => {
  peekBrainNav()
  pressBrainNavButton()
  expect($globalNavHidden.get()).toBe(false)
  expect($brainNavPeek.get()).toBe(false)

  pressBrainNavButton()
  peekBrainNav()
  expect($globalNavHidden.get()).toBe(true)
  expect($brainNavPeek.get()).toBe(false)

  leaveBrainNav()
  peekBrainNav()
  expect($brainNavPeek.get()).toBe(true)
})
