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

const show = (portal: boolean, onGo = vi.fn(), { memoryOn = false, onMemory = vi.fn() } = {}) => {
  act(() => {
    setPortalPreferred(portal)
  })

  return render(
    <LibraryNavTabs
      activeSaved={undefined}
      dropProps={() => ({})}
      memoryOn={memoryOn}
      notebook={false}
      onGo={onGo}
      onMemory={onMemory}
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
    expect(tabs.map(tab => tab.getAttribute('data-library-nav'))).toEqual([
      'all',
      'recents',
      'favorites',
      'memory',
      'chats'
    ])
    expect(tabs.find(tab => tab.getAttribute('aria-selected') === 'true')?.getAttribute('data-library-nav')).toBe(
      'recents'
    )

    fireEvent.click(tabs[2])
    expect(onGo).toHaveBeenCalledWith('favorites')
    // The rest of the views stay behind "N more…".
    expect(container.querySelector('[data-library-nav="more"]')).not.toBeNull()
  })

  it('opens the agent memory from its own tab, which is the one selected while it shows', () => {
    const onGo = vi.fn()
    const onMemory = vi.fn()
    show(true, onGo, { memoryOn: true, onMemory })

    const tabs = screen.getAllByRole('tab')
    const memory = tabs.find(tab => tab.getAttribute('data-library-nav') === 'memory')!

    expect(tabs.filter(tab => tab.getAttribute('aria-selected') === 'true')).toEqual([memory])

    fireEvent.click(memory)
    expect(onMemory).toHaveBeenCalledOnce()
    expect(onGo).not.toHaveBeenCalled()
  })

  it('keeps the pills in classic', () => {
    const { container } = show(false)

    expect(screen.queryAllByRole('tab')).toHaveLength(0)
    expect(container.querySelector('[data-library-nav="recents"]')?.getAttribute('aria-current')).toBe('page')
  })
})
