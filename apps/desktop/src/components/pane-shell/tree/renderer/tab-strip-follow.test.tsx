import { act, cleanup, render, renderHook } from '@testing-library/react'
import { useRef } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { useActiveTabVisible } from './tab-strip-scroll'

// A 300px strip, scrolled to its end, whose last (active) tab then grows — the title and status
// mark a sent chat puts in its tab — with no scroll event of its own.
let resize: () => void = () => undefined
let tabWidth = 100
let contentWidth = 600

beforeEach(() => {
  resize = () => undefined
  tabWidth = 100
  contentWidth = 600
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: () => void) {
        resize = callback
      }
      observe() {}
      disconnect() {}
    }
  )
})

afterEach(() => {
  vi.restoreAllMocks()
  cleanup()
  vi.unstubAllGlobals()
})

function Strip() {
  const ref = useRef<HTMLDivElement | null>(null)
  useActiveTabVisible(ref, 'b', { enabled: true, last: true, tabCount: 2 })

  return (
    <div ref={ref}>
      <div data-tree-tab="a" />
      <div data-tree-tab="b" />
    </div>
  )
}

function mountStrip() {
  const proto = HTMLElement.prototype
  vi.spyOn(proto, 'clientWidth', 'get').mockReturnValue(300)
  vi.spyOn(proto, 'scrollWidth', 'get').mockImplementation(() => contentWidth)
  vi.spyOn(proto, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    const scroller = this.querySelector('[data-tree-tab]') ? this : null
    const left = scroller ? 0 : contentWidth - tabWidth - (this.parentElement?.scrollLeft ?? 0)

    return { left, width: scroller ? 300 : tabWidth } as DOMRect
  })
  const { container } = render(<Strip />)

  return container.firstElementChild as HTMLDivElement
}

it('keeps the last tab and its "+" in view when the tab grows without a scroll', () => {
  const strip = mountStrip()
  expect(strip.scrollLeft).toBe(300)

  tabWidth = 140
  contentWidth = 640
  act(() => resize())

  expect(strip.scrollLeft).toBe(340)
})

it('leaves the strip where the user scrolled it', () => {
  const strip = mountStrip()

  strip.scrollLeft = 0
  strip.dispatchEvent(new Event('scroll'))
  tabWidth = 140
  contentWidth = 640
  act(() => resize())

  expect(strip.scrollLeft).toBe(0)
})

it('keeps following at a fractional zoom, where the offset reads back rounded', () => {
  const strip = mountStrip()
  // At 125% the browser stores 300 as 300.2 and fires its own scroll event for the write.
  let stored = strip.scrollLeft + 0.2
  Object.defineProperty(strip, 'scrollLeft', {
    configurable: true,
    get: () => stored,
    set: (value: number) => {
      stored = value + 0.2
    }
  })
  strip.dispatchEvent(new Event('scroll'))

  tabWidth = 140
  contentWidth = 640
  act(() => resize())

  expect(strip.scrollLeft).toBeCloseTo(340.2)
})

it('keeps following across a direction switch, whose reset of the offset is not a user scroll', () => {
  const strip = mountStrip()
  expect(strip.scrollLeft).toBe(300)

  // The browser resets the offset on a switch to right-to-left and fires a scroll for it.
  strip.style.direction = 'rtl'
  strip.scrollLeft = 0
  strip.dispatchEvent(new Event('scroll'))
  strip.style.direction = 'ltr'
  strip.scrollLeft = 0
  strip.dispatchEvent(new Event('scroll'))

  tabWidth = 140
  contentWidth = 640
  act(() => resize())

  expect(strip.scrollLeft).toBe(340)
})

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
    relayout: (nextRoom: number, nextWidths: number[]) => {
      room = nextRoom
      widths.splice(0, widths.length, ...nextWidths)
      at = Math.min(at, reach())
      list.dispatchEvent(new Event('scroll'))
      resize()
    }
  }
}

const follow = (list: HTMLDivElement, activeId: string, last: boolean) =>
  renderHook(() =>
    useActiveTabVisible({ current: list }, activeId, { enabled: true, last, tabCount: list.children.length })
  )

it('keeps the open tab in sight while names arrive and the strip loses room', () => {
  const { list, relayout } = strip(260, [110, 110, 110, 110])

  follow(list, 'chat-3', true)
  expect(list.scrollLeft).toBe(180)

  // Pushed back by its own end first, then its names come in.
  relayout(260, [90, 90, 90, 90])
  relayout(207, [130, 130, 130, 160])
  expect(list.scrollLeft).toBe(343)
})
