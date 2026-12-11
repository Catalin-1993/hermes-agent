// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest'

import {
  installPortalReadingWidthAttribute,
  PORTAL_READING_WIDTHS,
  setPortalReadingWidth
} from './portal-reading-width'

afterEach(() => setPortalReadingWidth('comfortable'))

it('marks the root with every choice but the default, so each has its own column', () => {
  const root = document.createElement('html')
  const stop = installPortalReadingWidthAttribute(root)

  const marks = PORTAL_READING_WIDTHS.map(width => {
    setPortalReadingWidth(width)

    return root.dataset.portalReadingWidth ?? 'comfortable'
  })

  expect(marks).toEqual([...PORTAL_READING_WIDTHS])
  stop()
})
