/** Brain's left menu, arranged by its owner: the named moves of a row's right-click menu, the keyboard, and More. */
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ContextMenu, ContextMenuContent, ContextMenuTrigger } from '@/components/ui/context-menu'
import { RootTooltipProvider } from '@/components/ui/tooltip'
import { en } from '@/i18n/en'
import { putRailNavRowAway, RAIL_NAV_LIMIT, resetRailNav } from '@/store/rail-nav'

import { BrainRailList } from './brain-rail-list'

const item = (id: string) => ({ active: false, icon: () => null, id, label: id })
const pages = ['chat', 'agents', 'market', 'library'].map(item)

const row = ({ label }: { label: string }, arrange: ReactNode) => (
  <ContextMenu>
    <ContextMenuTrigger asChild>
      <button type="button">{label}</button>
    </ContextMenuTrigger>
    <ContextMenuContent>{arrange}</ContextMenuContent>
  </ContextMenu>
)

const show = (items = pages, onOpen = vi.fn()) =>
  render(
    <RootTooltipProvider>
      <BrainRailList collapsed={false} items={items} onOpen={onOpen} renderRow={row} />
    </RootTooltipProvider>
  )

const listed = () => [...window.document.querySelectorAll('[data-rail-item]')].map(element => element.textContent)
const moreOpen = () => window.document.querySelector('[data-slot="brain-rail-more"]')?.hasAttribute('data-open')

function openMore() {
  const trigger = screen.getByRole('button', { name: en.sidebar.navMore })

  fireEvent.pointerDown(trigger, { button: 0, ctrlKey: false, pointerType: 'mouse' })

  return screen.getByRole('menu')
}

beforeEach(resetRailNav)
afterEach(cleanup)

describe('BrainRailList', () => {
  it('moves a row by name from its right-click menu, and puts it under More', () => {
    show()
    expect(moreOpen()).toBe(false)

    fireEvent.contextMenu(screen.getByRole('button', { name: 'library' }))
    fireEvent.click(screen.getByRole('menuitem', { name: en.sidebar.navMoveUp }))
    expect(listed()).toEqual(['chat', 'agents', 'library', 'market'])

    fireEvent.contextMenu(screen.getByRole('button', { name: 'agents' }))
    fireEvent.click(screen.getByRole('menuitem', { name: en.sidebar.navMoveToMore }))
    expect(listed()).toEqual(['chat', 'library', 'market'])
    expect(moreOpen()).toBe(true)
  })

  it('never offers to put the chat away', () => {
    show()
    fireEvent.contextMenu(screen.getByRole('button', { name: 'chat' }))

    expect(screen.getByRole('menuitem', { name: en.sidebar.navMoveDown })).toBeTruthy()
    expect(screen.queryByRole('menuitem', { name: en.sidebar.navMoveToMore })).toBeNull()
  })

  it('moves the focused row with Alt and the arrows', () => {
    show()
    fireEvent.keyDown(screen.getByRole('button', { name: 'agents' }), { altKey: true, key: 'ArrowDown' })

    expect(listed()).toEqual(['chat', 'market', 'agents', 'library'])
  })

  it('opens a page from More, or brings it back to the list', () => {
    const onOpen = vi.fn()
    act(() => putRailNavRowAway({ more: [], shown: pages }, 'market'))
    show(pages, onOpen)

    fireEvent.click(within(openMore()).getByRole('menuitem', { name: /market/ }))
    expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({ id: 'market' }))

    fireEvent.click(within(openMore()).getByRole('button', { name: /market/ }))
    expect(listed()).toEqual(['chat', 'agents', 'library', 'market'])
  })

  it('keeps the list short: pages past the limit stand under More', () => {
    show(['chat', ...Array.from({ length: RAIL_NAV_LIMIT + 1 }, (_, index) => `page-${index}`)].map(item))

    expect(listed()).toHaveLength(RAIL_NAV_LIMIT)
    expect(within(openMore()).getAllByRole('menuitem')).toHaveLength(2)
  })
})
