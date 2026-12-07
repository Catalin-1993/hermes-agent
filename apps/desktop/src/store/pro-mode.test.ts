// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest'

import { $proMode, installProModeAttribute } from './pro-mode'

afterEach(() => $proMode.set(false))

// Brain's own paint (its rails' gradient, app/pro/pro-surfaces.css) keys on this attribute, so it follows the switch.
it('mirrors Pro Mode onto the root element while installed', () => {
  const root = window.document.createElement('div')
  const uninstall = installProModeAttribute(root)

  expect(root.hasAttribute('data-pro-mode')).toBe(false)
  $proMode.set(true)
  expect(root.hasAttribute('data-pro-mode')).toBe(true)
  $proMode.set(false)
  expect(root.hasAttribute('data-pro-mode')).toBe(false)

  uninstall()
  $proMode.set(true)
  expect(root.hasAttribute('data-pro-mode')).toBe(false)
})
