import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { $libraryViewPrefs, NO_FILTERS } from './library-prefs'
import { SortFilterMenu } from './sort-filter-menu'
import { ViewSwitch } from './view-switch'

afterEach(cleanup)

const press = () => {
  const trigger = screen.getByRole('button', { name: /Filter/ })

  fireEvent.pointerDown(trigger, { button: 0, ctrlKey: false, pointerType: 'mouse' })

  return trigger
}

function open(sortable: boolean, filters = NO_FILTERS) {
  render(
    <SortFilterMenu
      filters={filters}
      order="desc"
      prefs={{ order: null, sort: 'updated', view: 'list' }}
      setFilters={() => undefined}
      sortable={sortable}
    />
  )

  return press()
}

const text = () => screen.getByRole('menu').textContent ?? ''

describe('the Library sort and filter menu', () => {
  it('lists every sort, then every filter group, in one menu', () => {
    open(true)

    const order = ['Sort', 'Last edited', 'Descending', 'Filter', 'Folder', 'Brain access', 'Created by'].map(label =>
      text().indexOf(label)
    )

    expect(order.every(index => index >= 0)).toBe(true)
    expect(order).toEqual([...order].sort((a, b) => a - b))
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

describe('the Library view switch', () => {
  it('opens the agent memory as a graph, leaving the list or grid preference as it was', () => {
    const onGraph = vi.fn()
    const before = $libraryViewPrefs.get()
    render(<ViewSwitch onGraph={onGraph} view="list" />)

    expect(screen.getByRole('button', { name: 'List view' }).getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(screen.getByRole('button', { name: 'Graph view' }))

    expect(onGraph).toHaveBeenCalledOnce()
    expect($libraryViewPrefs.get()).toEqual(before)
  })

  it('goes from the graph back to the items in the view picked', () => {
    const onItems = vi.fn()
    render(<ViewSwitch onItems={onItems} view="graph" />)

    fireEvent.click(screen.getByRole('button', { name: 'Grid view' }))

    expect(onItems).toHaveBeenCalledOnce()
    expect($libraryViewPrefs.get().view).toBe('grid')
  })
})
