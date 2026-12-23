// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest'

import { setProMode } from './pro-mode'
import { installWindowFrameAttribute, setWindowFrame } from './window-frame'

afterEach(() => {
  setProMode(false)
  setWindowFrame(false)
})

it('frames the window only when asked to, and only in Pro Mode', () => {
  const root = window.document.createElement('div')
  const uninstall = installWindowFrameAttribute(root)
  const framed = () => root.hasAttribute('data-brain-framed')

  setProMode(true)
  expect(framed()).toBe(false)
  setWindowFrame(true)
  expect(framed()).toBe(true)
  setProMode(false)
  expect(framed()).toBe(false)

  uninstall()
})
