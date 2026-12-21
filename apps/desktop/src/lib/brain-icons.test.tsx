/** Brain (Pro Mode) draws every glyph from one outline set; without it the redesign keeps its pixel set. */
import { act, cleanup, render } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'

import { Codicon } from '@/components/ui/codicon'
import { Settings } from '@/lib/icons'
import { setProMode } from '@/store/pro-mode'
import { $shellChoice } from '@/store/shell-variant'

afterEach(() => {
  cleanup()
  setProMode(false)
  $shellChoice.set(null)
})

it('follows Pro Mode live, for codicons and for the shared aliases', () => {
  $shellChoice.set(true)

  const { container } = render(
    <>
      <Codicon name="search" />
      <Settings />
    </>
  )

  const brain = () => container.querySelectorAll('svg[data-icon-set="brain"]').length

  expect(brain()).toBe(0)
  act(() => setProMode(true))
  expect(brain()).toBe(2)
  act(() => setProMode(false))
  expect(brain()).toBe(0)
})
