// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'

// The real plugin context, so the listener is the one the loader wires (and disposes).
// eslint-disable-next-line no-restricted-imports
import { createPluginContext } from '@/contrib/plugin'

import { $boardSlug, $projectsHome } from './api'
import kanban from './plugin'

let disposers: (() => void)[] = []

afterEach(() => {
  for (const dispose of disposers.splice(0).reverse()) {
    dispose()
  }

  $boardSlug.set('')
  $projectsHome.set(true)
  localStorage.clear()
})

const ask = (detail: unknown) => window.dispatchEvent(new CustomEvent('hermes:kanban:open-board', { detail }))

describe('a page holding the board asks for one board', () => {
  it('opens that board, past the Projects list', () => {
    kanban.register(createPluginContext('kanban', dispose => disposers.push(dispose)))

    ask({ slug: 'cafea' })

    expect($boardSlug.get()).toBe('cafea')
    expect($projectsHome.get()).toBe(false)
  })

  it('ignores an ask without a board, and stops listening once Kanban is off', () => {
    kanban.register(createPluginContext('kanban', dispose => disposers.push(dispose)))
    ask({})
    expect($projectsHome.get()).toBe(true)

    for (const dispose of disposers.splice(0).reverse()) {
      dispose()
    }

    const before = $boardSlug.get()
    ask({ slug: 'another-board' })
    expect($boardSlug.get()).toBe(before)
  })
})
