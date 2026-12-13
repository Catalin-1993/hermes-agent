// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'

// The real plugin context, so the listener is the one the loader wires (and disposes).
import { createPluginContext } from '@/contrib/plugin'

import { $boardSlug } from './api'
import kanban from './plugin'

let disposers: (() => void)[] = []

afterEach(() => {
  for (const dispose of disposers.splice(0).reverse()) {
    dispose()
  }

  $boardSlug.set('')
  localStorage.clear()
})

const ask = (detail: unknown) => window.dispatchEvent(new CustomEvent('hermes:kanban:open-board', { detail }))

describe('a page holding the board asks for one board', () => {
  it('opens that board', () => {
    kanban.register(createPluginContext('kanban', dispose => disposers.push(dispose)))

    ask({ slug: 'cafea' })

    expect($boardSlug.get()).toBe('cafea')
  })

  it('ignores an ask without a board, and stops listening once Kanban is off', () => {
    kanban.register(createPluginContext('kanban', dispose => disposers.push(dispose)))
    ask({})
    expect($boardSlug.get()).toBe('')

    for (const dispose of disposers.splice(0).reverse()) {
      dispose()
    }

    const before = $boardSlug.get()
    ask({ slug: 'another-board' })
    expect($boardSlug.get()).toBe(before)
  })
})
