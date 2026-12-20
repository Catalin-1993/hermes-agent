import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, expect, it } from 'vitest'

import { I18nProvider } from '@/i18n'
import { $dayPlan } from '@/store/day-plan'

import { DayDashboard } from './day-dashboard'

beforeEach(() => {
  $dayPlan.set({ day: '', tasks: [] })
  render(
    <I18nProvider configClient={null} initialLocale="en">
      <MemoryRouter>
        <DayDashboard />
      </MemoryRouter>
    </I18nProvider>
  )
})

afterEach(cleanup)

const field = () => screen.getByRole<HTMLTextAreaElement>('textbox')

function type(...tasks: string[]) {
  field().focus()

  for (const task of tasks) {
    fireEvent.change(field(), { target: { value: task } })
    fireEvent.keyDown(field(), { key: 'Enter' })
  }
}

const lists = () =>
  screen
    .getAllByRole('list')
    .filter(list => within(list).queryAllByRole('checkbox').length > 0)
    .map(list =>
      within(list)
        .getAllByRole('checkbox')
        .map(box => box.ariaLabel ?? box.getAttribute('aria-label'))
    )

it('fills the three priorities first, then the rest, without taking the field from whoever is typing', () => {
  type('one', 'two', 'three', 'four', 'five')

  expect(lists()).toEqual([
    ['one', 'two', 'three'],
    ['four', 'five']
  ])
  expect(field().ownerDocument.activeElement).toBe(field())
})

it('pins a task into the top three and counts what is finished there', () => {
  type('one', 'two', 'three', 'four')
  fireEvent.click(screen.getByRole('button', { name: 'Pin to the top three' }))
  expect(lists()).toEqual([['four', 'one', 'two'], ['three']])

  fireEvent.click(screen.getByRole('checkbox', { name: 'four' }))
  expect(screen.getByText('1 of 4 done')).toBeTruthy()
  expect(screen.getByText('1 of 3 priorities')).toBeTruthy()
})

it('keeps the words a task had when an edit is cancelled or emptied', () => {
  type('one')

  for (const [value, key, expected] of [
    ['changed', 'Escape', 'one'],
    ['', 'Enter', 'one'],
    ['uno', 'Enter', 'uno']
  ]) {
    fireEvent.click(screen.getByRole('button', { name: /^(one|uno)$/ }))
    const input = screen.getByRole('textbox', { name: 'Edit task' })
    fireEvent.change(input, { target: { value } })
    fireEvent.keyDown(input, { key })
    expect($dayPlan.get().tasks.map(task => task.text)).toEqual([expected])
  }
})
