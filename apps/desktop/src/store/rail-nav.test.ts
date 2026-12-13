import { beforeEach, describe, expect, it } from 'vitest'

import {
  $railNavPrefs,
  arrangeRailNav,
  bringRailNavRowBack,
  moveRailNavRow,
  putRailNavRowAway,
  resetRailNav
} from './rail-nav'

const rows = (...ids: string[]) => ids.map(id => ({ id }))
const pages = rows('chat', 'agents', 'connections', 'market', 'library')

const layout = (items = pages, limit?: number) => {
  const { more, shown } = arrangeRailNav(items, $railNavPrefs.get(), limit)

  return { more: more.map(row => row.id), shown: shown.map(row => row.id) }
}

const now = (items = pages, limit?: number) => arrangeRailNav(items, $railNavPrefs.get(), limit)

beforeEach(resetRailNav)

describe('the left menu, arranged by its owner', () => {
  it('shows every page in its own order until something is moved', () => {
    expect(layout()).toEqual({ more: [], shown: ['chat', 'agents', 'connections', 'market', 'library'] })
  })

  it('moves a row up or down to the place it is dropped on', () => {
    moveRailNavRow(now(), 'library', 'agents')
    expect(layout().shown).toEqual(['chat', 'library', 'agents', 'connections', 'market'])

    moveRailNavRow(now(), 'chat', 'connections')
    expect(layout().shown).toEqual(['library', 'agents', 'connections', 'chat', 'market'])
  })

  it('puts a row under More and brings it back, but never the chat', () => {
    putRailNavRowAway(now(), 'market')
    putRailNavRowAway(now(), 'chat')
    expect(layout()).toEqual({ more: ['market'], shown: ['chat', 'agents', 'connections', 'library'] })

    bringRailNavRowBack(now(), 'market')
    expect(layout()).toEqual({ more: [], shown: ['chat', 'agents', 'connections', 'library', 'market'] })
  })

  it('stays at its limit: what comes after goes under More, and a row brought back takes the last place', () => {
    expect(layout(pages, 3)).toEqual({ more: ['market', 'library'], shown: ['chat', 'agents', 'connections'] })

    bringRailNavRowBack(now(pages, 3), 'library', 3)
    expect(layout(pages, 3)).toEqual({ more: ['connections', 'market'], shown: ['chat', 'agents', 'library'] })
  })

  it('keeps the chat in the list when it stands past the limit', () => {
    moveRailNavRow(now(), 'chat', 'library')

    expect(layout(pages, 3)).toEqual({ more: ['market', 'library'], shown: ['agents', 'connections', 'chat'] })
  })

  it('remembers the place of a page whose plugin is off for now', () => {
    const withStudio = [...pages, { id: 'studio' }]
    moveRailNavRow(now(withStudio), 'studio', 'agents')
    moveRailNavRow(now(), 'library', 'connections')

    expect(layout(withStudio).shown).toContain('studio')
    expect(layout(withStudio).more).toEqual([])
  })
})
