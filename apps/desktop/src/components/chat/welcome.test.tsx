import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { I18nProvider } from '@/i18n'
import { en } from '@/i18n/en'
import { setProMode } from '@/store/pro-mode'

import { Intro } from './intro'
import { happeningLines, hourLines } from './welcome'

const words = en.pro.welcome
const task = (text: string, done = false) => ({ done, id: text, text })

beforeEach(() => vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] }))

afterEach(() => {
  cleanup()
  act(() => setProMode(false))
  vi.useRealTimers()
})

it('turns from evening to morning on a window left open overnight', () => {
  vi.setSystemTime(new Date(2026, 0, 6, 22, 0))
  setProMode(true)
  render(
    <I18nProvider configClient={null} initialLocale="en">
      <Intro />
    </I18nProvider>
  )
  expect(screen.getByText('Good evening')).toBeTruthy()

  vi.setSystemTime(new Date(2026, 0, 7, 8, 0))
  act(() => void vi.advanceTimersByTime(60_000))
  expect(screen.getByText('Good morning')).toBeTruthy()
  expect(hourLines(8, 3, words)).toContain(window.document.querySelector('.intro-body')!.textContent)
})

it('speaks of what is going on, the chat that waits first and a finished list last', () => {
  const tasks = [task('Send the offer', true), task('Call Ana'), task('Invoice')]

  expect(happeningLines({ tasks, waiting: 'Budget', working: 2 }, words)).toEqual([
    words.waiting('Budget'),
    words.working(2),
    words.priority('Call Ana')
  ])
  expect(happeningLines({ tasks: tasks.map(item => ({ ...item, done: true })), working: 0 }, words)).toEqual([
    words.prioritiesDone
  ])
  expect(happeningLines({ tasks: [], working: 0 }, words)).toEqual([])
})
