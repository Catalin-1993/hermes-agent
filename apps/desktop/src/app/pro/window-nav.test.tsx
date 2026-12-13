/** Brain's window controls: put the left menu away and back, walk the history, and lend the arrows to a page. */
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, expect, it, vi } from 'vitest'

import { RootTooltipProvider } from '@/components/ui/tooltip'
import { en } from '@/i18n/en'
import { $globalNavHidden } from '@/store/global-nav'
import { claimHistoryArrows } from '@/store/history-arrows'
import { $proMode } from '@/store/pro-mode'

import { $historyPosition } from '../shell/history-position'

import { BrainWindowNav } from './window-nav'

const show = (pro: boolean) => {
  act(() => $proMode.set(pro))

  return render(
    <MemoryRouter>
      <RootTooltipProvider>
        <BrainWindowNav />
      </RootTooltipProvider>
    </MemoryRouter>
  )
}

const button = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name })

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  act(() => {
    $proMode.set(false)
    $globalNavHidden.set(false)
    $historyPosition.set({ index: 0, last: 0 })
  })
})

it('belongs to Pro Mode alone', () => {
  show(false)
  expect(screen.queryByRole('toolbar')).toBeNull()
})

it('puts the whole menu away and brings it back', () => {
  show(true)
  fireEvent.click(button(en.titlebar.hideSidebar))
  expect($globalNavHidden.get()).toBe(true)

  fireEvent.click(button(en.titlebar.showSidebar))
  expect($globalNavHidden.get()).toBe(false)
})

it('walks the window history, each way only where there is somewhere to go', () => {
  const back = vi.spyOn(window.history, 'back').mockImplementation(() => undefined)
  act(() => $historyPosition.set({ index: 2, last: 2 }))
  show(true)

  fireEvent.click(button(en.titlebar.back))
  expect(back).toHaveBeenCalledOnce()
  expect(button(en.titlebar.forward).disabled).toBe(true)
})

it('hands the arrows to a page that claimed them, until it lets go', () => {
  const undo = vi.fn()
  show(true)
  let release = () => {}

  act(() => {
    release = claimHistoryArrows({ back: undo, backLabel: 'Undo', canBack: true, canForward: false, forward: vi.fn() })
  })
  fireEvent.click(button('Undo'))
  expect(undo).toHaveBeenCalledOnce()

  act(() => release())
  expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull()
})
