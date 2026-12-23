import assert from 'node:assert/strict'

import { test } from 'vitest'

import {
  CLASSIC_TITLEBAR_HEIGHT,
  PORTAL_TITLEBAR_HEIGHT,
  portalShellPreferred,
  SHELL_CHOICE_KEY,
  windowButtonPosition,
  windowTitlebarHeight
} from './window-chrome'

test('the redesign is on until the user rolls it back, and stays off when the release kill switch is false', () => {
  assert.equal(portalShellPreferred(null), true)
  assert.equal(portalShellPreferred({}), true)
  assert.equal(portalShellPreferred({ [SHELL_CHOICE_KEY]: 'true' }), true)
  assert.equal(portalShellPreferred({ [SHELL_CHOICE_KEY]: 'false' }), false)
  assert.equal(portalShellPreferred(null, false), false)
  assert.equal(portalShellPreferred({ [SHELL_CHOICE_KEY]: 'true' }, false), false)
})
test('shell windows follow the shell; the popped-out Browser stays classic', () => {
  assert.equal(windowTitlebarHeight({ kind: 'chat', portal: true }), PORTAL_TITLEBAR_HEIGHT)
  assert.equal(windowTitlebarHeight({ kind: 'chat', portal: false }), CLASSIC_TITLEBAR_HEIGHT)
  assert.equal(windowTitlebarHeight({ kind: 'browser', portal: true }), CLASSIC_TITLEBAR_HEIGHT)
})

test('traffic lights sit centred in whichever band the window draws', () => {
  for (const height of [CLASSIC_TITLEBAR_HEIGHT, PORTAL_TITLEBAR_HEIGHT]) {
    const { y } = windowButtonPosition(height)

    assert.ok(Math.abs(y + 7 - height / 2) <= 0.5)
  }

  assert.deepEqual(windowButtonPosition(CLASSIC_TITLEBAR_HEIGHT), { x: 12, y: 10 })
  assert.deepEqual(windowButtonPosition(PORTAL_TITLEBAR_HEIGHT), { x: 11, y: 23 })
  // Brain's Pro Mode: level with the tabs; classic has its own band whatever Pro Mode says.
  assert.deepEqual(windowButtonPosition(PORTAL_TITLEBAR_HEIGHT, true), { x: 18, y: 11 })
  // Its frame pushes the tabs 8px down, and the lights with them.
  assert.deepEqual(windowButtonPosition(PORTAL_TITLEBAR_HEIGHT, true, 1, true), { x: 18, y: 19 })
  assert.deepEqual(windowButtonPosition(CLASSIC_TITLEBAR_HEIGHT, true), { x: 12, y: 10 })

  // The tabs grow with the page's zoom and the lights do not: their middles still share a line.
  for (const zoom of [0.8, 1, 1.1, 1.5]) {
    for (const [framed, top] of [
      [false, 0],
      [true, 8]
    ] as const) {
      const { y } = windowButtonPosition(PORTAL_TITLEBAR_HEIGHT, true, zoom, framed)
      assert.ok(Math.abs(y + 7 - (top + 36 / 2) * zoom) <= 0.5)
    }
  }
})
