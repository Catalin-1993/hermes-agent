import assert from 'node:assert/strict'

import { test } from 'vitest'

import {
  CLASSIC_TITLEBAR_HEIGHT,
  PORTAL_TITLEBAR_HEIGHT,
  portalShellPreferred,
  SHELL_CHOICE_KEY,
  windowButtonPosition
} from './window-chrome'

test('the redesign is on until the user rolls it back, and stays off when the release kill switch is false', () => {
  assert.equal(portalShellPreferred(null), true)
  assert.equal(portalShellPreferred({}), true)
  assert.equal(portalShellPreferred({ [SHELL_CHOICE_KEY]: 'true' }), true)
  assert.equal(portalShellPreferred({ [SHELL_CHOICE_KEY]: 'false' }), false)
  assert.equal(portalShellPreferred(null, false), false)
  assert.equal(portalShellPreferred({ [SHELL_CHOICE_KEY]: 'true' }, false), false)
})

test('traffic lights sit centred in whichever band the window draws', () => {
  for (const height of [CLASSIC_TITLEBAR_HEIGHT, PORTAL_TITLEBAR_HEIGHT]) {
    const { y } = windowButtonPosition(height)

    assert.ok(Math.abs(y + 7 - height / 2) <= 0.5)
  }
})

test("Brain's traffic lights stay level with its tabs, framed or not, at any zoom", () => {
  for (const zoom of [0.8, 1, 1.1, 1.5]) {
    // The frame pushes the tabs 8px down, and the lights with them.
    for (const [framed, top] of [
      [false, 0],
      [true, 8]
    ] as const) {
      const { y } = windowButtonPosition(PORTAL_TITLEBAR_HEIGHT, true, zoom, framed)
      assert.ok(Math.abs(y + 7 - (top + 30 / 2) * zoom) <= 0.5)
    }
  }

  // Classic has its own band whatever Pro Mode says.
  assert.deepEqual(windowButtonPosition(CLASSIC_TITLEBAR_HEIGHT, true), windowButtonPosition(CLASSIC_TITLEBAR_HEIGHT))
})
