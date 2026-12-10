/** The Library's views as tabs: the community interface draws them as its page tab bar, classic as pills — the same
 *  views, the same drag targets and "N more…", either way. */
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { setPortalPreferred } from '@/store/shell-variant'

import { LibraryNavTabs } from './library-nav-tabs'

afterEach(() => {
  cleanup()
  act(() => {
    setPortalPreferred(false)
  })
})

const show = (portal: boolean, onGo = vi.fn()) => {
  act(() => {
    setPortalPreferred(portal)
  })

  return render(
    <LibraryNavTabs
      activeSaved={undefined}
      dropProps={() => ({})}
      notebook={false}
      onGo={onGo}
      onOpenSaved={vi.fn()}
      savedSearches={[]}
      section="recents"
    />
  )
}

describe('LibraryNavTabs', () => {
  it('is the community tab bar in the community interface, with the showing view selected', () => {
    const onGo = vi.fn()
    const { container } = show(true, onGo)

    const tabs = screen.getAllByRole('tab')

    expect(container.querySelector('.portal-page-tabs')).not.toBeNull()
    expect(tabs.map(tab => tab.getAttribute('data-library-nav'))).toEqual(['all', 'recents', 'favorites', 'chats'])
    expect(tabs.find(tab => tab.getAttribute('aria-selected') === 'true')?.getAttribute('data-library-nav')).toBe(
      'recents'
    )

    fireEvent.click(tabs[2])
    expect(onGo).toHaveBeenCalledWith('favorites')
    // The rest of the views stay behind "N more…".
    expect(container.querySelector('[data-library-nav="more"]')).not.toBeNull()
  })

  it('keeps the pills in classic', () => {
    const { container } = show(false)

    expect(screen.queryAllByRole('tab')).toHaveLength(0)
    expect(container.querySelector('[data-library-nav="recents"]')?.getAttribute('aria-current')).toBe('page')
  })
})
