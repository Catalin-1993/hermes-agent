import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { $projectsWanted, BRIEF_SECTION_MS, useBriefSection } from './brief-section'

function Section() {
  const brief = useBriefSection($projectsWanted)

  return (
    <div data-testid="section" {...brief.hold}>
      <button aria-expanded={brief.open} onClick={brief.toggle} type="button">
        list
      </button>
    </div>
  )
}

const open = () => screen.getByRole('button').getAttribute('aria-expanded')
const wait = () => act(() => void vi.advanceTimersByTime(BRIEF_SECTION_MS))

beforeEach(() => void vi.useFakeTimers())

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

it('starts closed, stays open under the pointer and closes itself once left', () => {
  render(<Section />)
  expect(open()).toBe('false')

  fireEvent.pointerOver(screen.getByRole('button'))
  fireEvent.click(screen.getByRole('button'))
  wait()
  expect(open()).toBe('true')

  fireEvent.pointerOut(screen.getByRole('button'), { relatedTarget: globalThis.document.body })
  wait()
  expect(open()).toBe('false')
})

it('opens when asked from outside', () => {
  $projectsWanted.set(true)
  render(<Section />)

  expect(open()).toBe('true')
  expect($projectsWanted.get()).toBe(false)
})
