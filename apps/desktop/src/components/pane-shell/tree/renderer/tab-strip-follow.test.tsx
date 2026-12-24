import { renderHook } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { useActiveTabVisible } from './tab-strip-scroll'

let deliverSizes: () => void

/** A strip `room` wide over tabs of these widths; like the browser, it never stands past its own end. */
function strip(room: number, widths: number[]) {
  const list = window.document.createElement('div')
  let at = 0
  const reach = () => Math.max(0, widths.reduce((sum, width) => sum + width, 0) - room)

  Object.defineProperties(list, {
    clientWidth: { get: () => room },
    getBoundingClientRect: { value: () => new DOMRect(0, 0, room, 36) },
    scrollLeft: {
      get: () => Math.min(at, reach()),
      set: (next: number) => {
        at = Math.max(0, Math.min(next, reach()))
      }
    },
    scrollWidth: { get: () => room + reach() }
  })

  widths.forEach((_, index) => {
    const tab = window.document.createElement('div')
    tab.dataset.treeTab = `chat-${index}`
    tab.getBoundingClientRect = () =>
      new DOMRect(widths.slice(0, index).reduce((sum, width) => sum + width, 0) - list.scrollLeft, 0, widths[index], 36)
    list.append(tab)
  })

  return {
    list,
    /** A new layout: the browser pushes the strip back into its range before anyone hears of it. */
    resize: (nextRoom: number, nextWidths: number[]) => {
      room = nextRoom
      widths.splice(0, widths.length, ...nextWidths)
      at = Math.min(at, reach())
      list.dispatchEvent(new Event('scroll'))
      deliverSizes()
    }
  }
}

const follow = (list: HTMLDivElement, activeId: string, last: boolean) =>
  renderHook(() =>
    useActiveTabVisible({ current: list }, activeId, { enabled: true, last, tabCount: list.children.length })
  )

beforeEach(() => {
  vi.stubGlobal('CSS', { ...globalThis.CSS, escape: (value: string) => value })
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: () => void) {
        deliverSizes = callback
      }
      disconnect() {}
      observe() {}
    }
  )
})

afterEach(() => vi.unstubAllGlobals())

it('keeps the open tab in sight while names arrive and the strip loses room', () => {
  const { list, resize } = strip(260, [110, 110, 110, 110])

  follow(list, 'chat-3', true)
  expect(list.scrollLeft).toBe(180)

  // Pushed back by its own end first, then its names come in.
  resize(260, [90, 90, 90, 90])
  resize(207, [130, 130, 130, 160])
  expect(list.scrollLeft).toBe(343)
})

it('leaves a strip the user has scrolled where they put it', () => {
  const { list, resize } = strip(260, [130, 130, 130, 130])

  follow(list, 'chat-3', true)
  list.scrollLeft = 40
  list.dispatchEvent(new Event('scroll'))
  resize(240, [130, 150, 130, 130])

  expect(list.scrollLeft).toBe(40)
})
