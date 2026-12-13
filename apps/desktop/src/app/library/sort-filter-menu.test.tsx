import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { $libraryViewPrefs, NO_FILTERS } from './library-prefs'
import { GraphViewMenu, SortFilterMenu } from './sort-filter-menu'

afterEach(cleanup)

const press = () => {
  const trigger = screen.getByRole('button', { name: 'View' })

  fireEvent.pointerDown(trigger, { button: 0, ctrlKey: false, pointerType: 'mouse' })

  return trigger
}

function open(sortable: boolean, filters = NO_FILTERS, onGraph = vi.fn()) {
  render(
    <SortFilterMenu
      filters={filters}
      onGraph={onGraph}
      order="desc"
      prefs={{ order: null, sort: 'updated', view: 'list' }}
      setFilters={() => undefined}
      sortable={sortable}
    />
  )

  return press()
}

const text = () => screen.getByRole('menu').textContent ?? ''

describe('the Library view menu', () => {
  it('lists the view, then every sort, then every filter group, in one menu', () => {
    open(true)

    const order = [
      'List view',
      'Grid view',
      'Graph view',
      'Sort',
      'Last edited',
      'Descending',
      'Filter',
      'Folder',
      'Brain access',
      'Created by'
    ].map(label => text().indexOf(label))

    expect(order.every(index => index >= 0)).toBe(true)
    expect(order).toEqual([...order].sort((a, b) => a - b))
  })

  it('switches between the list and the grid from the same menu', () => {
    open(true)

    expect(screen.getByRole('menuitemradio', { name: 'List view' }).getAttribute('aria-checked')).toBe('true')
    expect(screen.getByRole('menuitemradio', { name: 'Grid view' }).getAttribute('aria-checked')).toBe('false')
  })

  it('opens the agent memory as Graph view, leaving the list or grid preference as it was', () => {
    const onGraph = vi.fn()
    const before = $libraryViewPrefs.get()
    open(true, NO_FILTERS, onGraph)

    fireEvent.click(screen.getByRole('menuitemradio', { name: 'Graph view' }))

    expect(onGraph).toHaveBeenCalledOnce()
    expect($libraryViewPrefs.get()).toEqual(before)
  })

  it('goes from the graph back to the items in the view picked, with nothing to sort or filter there', () => {
    const onItems = vi.fn()
    render(<GraphViewMenu onItems={onItems} />)
    press()

    expect(screen.getByRole('menuitemradio', { name: 'Graph view' }).getAttribute('aria-checked')).toBe('true')
    expect(text()).not.toContain('Last edited')
    expect(text()).not.toContain('Brain access')

    fireEvent.click(screen.getByRole('menuitemradio', { name: 'Grid view' }))

    expect(onItems).toHaveBeenCalledOnce()
    expect($libraryViewPrefs.get().view).toBe('grid')
  })

  it('leaves out the sort where there is no order to choose', () => {
    open(false)

    expect(text()).not.toContain('Last edited')
    expect(text()).toContain('Brain access')
  })

  it('shows how many filters are on', () => {
    const trigger = open(true, { ...NO_FILTERS, access: ['open'], types: ['page', 'image'] })

    expect(trigger.textContent).toBe('3')
  })
})
