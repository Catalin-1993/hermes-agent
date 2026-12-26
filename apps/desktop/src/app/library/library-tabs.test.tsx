import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'

import { LibraryTabs, openLibraryTab } from './library-tabs'

vi.mock('./data', async () => {
  const { atom } = await import('nanostores')

  return {
    $libraryRevision: atom(0),
    getLibraryItem: (id: string) =>
      Promise.resolve({ item: { id, kind: 'page', title: `Page ${id}`, trashed_at: null } })
  }
})

vi.stubGlobal(
  'ResizeObserver',
  class {
    disconnect() {}
    observe() {}
  }
)

afterEach(cleanup)

const homeTab = () => screen.queryByText('Library', { selector: '[data-library-home] *' })

it('leads with the Library while a page is open, which goes home and keeps the open tabs', async () => {
  openLibraryTab('a')
  openLibraryTab('b')
  const onActivate = vi.fn()

  render(<LibraryTabs activeId="b" onActivate={onActivate} />)

  expect(await screen.findByText('Page a')).toBeTruthy()
  fireEvent.click(homeTab()!)

  expect(onActivate).toHaveBeenCalledWith(null)
  expect(screen.getByText('Page a')).toBeTruthy()
  expect(screen.getByText('Page b')).toBeTruthy()
})

it("leaves the Library's home as it is: tabs, but no Library tab", async () => {
  openLibraryTab('a')

  render(<LibraryTabs activeId={null} onActivate={() => undefined} />)

  expect(await screen.findByText('Page a')).toBeTruthy()
  expect(homeTab()).toBeNull()
})
