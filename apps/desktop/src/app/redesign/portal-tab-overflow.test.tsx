/** The button at the end of a row of tabs that lists them (PortalTabOverflowChip). */
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'

import { RootTooltipProvider } from '@/components/ui/tooltip'
import { $proMode } from '@/store/pro-mode'

import { type OverflowTabEntry, PortalTabOverflowChip } from './portal-tab-overflow'

const picked = vi.fn()

const TABS: OverflowTabEntry[] = ['Launch plan', 'Weekly report', 'Prices'].map((label, index) => ({
  active: index === 0,
  id: label,
  label,
  onSelect: () => picked(label)
}))

const mount = (searchable: boolean) =>
  render(
    <RootTooltipProvider>
      <PortalTabOverflowChip hiddenCount={1} searchable={searchable} tabs={TABS} />
    </RootTooltipProvider>
  )

afterEach(() => {
  cleanup()
  picked.mockClear()
  act(() => $proMode.set(false))
})

it('counts the tabs left out of the community’s row', () => {
  mount(true)

  expect(screen.getByRole('button', { name: '1 more tabs' }).textContent).toBe('+1')
})

it('lists every chat open in Brain, whose row scrolls and leaves none out, and finds one by name', () => {
  act(() => $proMode.set(true))
  mount(true)

  const button = screen.getByRole('button', { name: 'Search 3 tabs' })
  expect(button.textContent).toBe('')

  fireEvent.pointerDown(button, { button: 0, ctrlKey: false, pointerType: 'mouse' })
  const menu = within(screen.getByRole('menu'))
  expect(menu.getAllByRole('option')).toHaveLength(TABS.length)

  fireEvent.change(menu.getByRole('textbox'), { target: { value: 'weekly' } })
  fireEvent.click(menu.getByRole('option'))
  expect(picked).toHaveBeenCalledExactlyOnceWith('Weekly report')
})

it('still counts the pages Brain’s side panel has no room for', () => {
  act(() => $proMode.set(true))
  mount(false)

  expect(screen.getByRole('button', { name: '1 more tabs' }).textContent).toBe('+1')
})
