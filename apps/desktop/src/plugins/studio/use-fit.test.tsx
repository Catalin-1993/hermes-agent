import { act, cleanup, render } from '@testing-library/react'
import { useRef } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { FIT_STEPS, useFit } from './use-fit'

// jsdom lays nothing out, so the row's widths are the test's: the content needs `NEEDS[step]` pixels, and the
// row is `room` pixels wide.
const NEEDS = [900, 800, 700, 600, 500, 400]
let room = 1000
const watchers: (() => void)[] = []

class FakeResizeObserver {
  constructor(private readonly callback: () => void) {}
  observe() {
    watchers.push(this.callback)
  }
  disconnect() {
    watchers.splice(0)
  }
}

function Row() {
  const ref = useRef<HTMLDivElement>(null)
  const step = useFit(ref)

  return <div data-step={step} data-testid="row" ref={ref} />
}

const stepOf = (container: HTMLElement) =>
  Number(container.querySelector('[data-testid="row"]')!.getAttribute('data-step'))

/** The window is resized: the row's width changes and every observer is told. */
const resize = (to: number) => {
  room = to
  act(() => watchers.forEach(callback => callback()))
}

beforeEach(() => {
  room = 1000
  vi.stubGlobal('ResizeObserver', FakeResizeObserver)
  vi.stubGlobal(
    'MutationObserver',
    class {
      observe() {}
      disconnect() {}
    }
  )
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get: () => room })
  Object.defineProperty(HTMLElement.prototype, 'scrollWidth', {
    configurable: true,
    get(this: HTMLElement) {
      return Math.max(room, NEEDS[Number(this.getAttribute('data-step') ?? 0)] ?? 0)
    }
  })
})

afterEach(() => {
  cleanup()
  watchers.splice(0)
  vi.unstubAllGlobals()
  Reflect.deleteProperty(HTMLElement.prototype, 'clientWidth')
  Reflect.deleteProperty(HTMLElement.prototype, 'scrollWidth')
})

describe("Studio's header row, fitted to its width", () => {
  it('shows everything while it fits', () => {
    const { container } = render(<Row />)

    expect(stepOf(container)).toBe(0)
  })

  it('takes only as many steps as the width needs, one at a time, and gives them back when it grows', () => {
    const { container } = render(<Row />)

    resize(850) // 900 does not fit, 800 does
    expect(stepOf(container)).toBe(1)

    resize(650) // down to the 600 the third step needs
    expect(stepOf(container)).toBe(3)

    resize(1000)
    expect(stepOf(container)).toBe(0)
  })

  it('never goes past its last step, and does not flicker on a width just past a step', () => {
    const { container } = render(<Row />)

    resize(300)
    expect(stepOf(container)).toBe(FIT_STEPS)

    resize(810) // the width that forced step 1 is 300 here, so the first step back needs 324
    expect(stepOf(container)).toBe(1)
    resize(812) // 800 still fits at 812: it stays at 1 (900 would not)
    expect(stepOf(container)).toBe(1)
  })
})
