import { describe, expect, it } from 'vitest'

import { tabsWithoutRoom } from './tab-strip-fit'

const strip = (activeId: string, room: number) => {
  const ids = ['activity', 'project', 'files', 'browser']

  return tabsWithoutRoom({ activeId, ids, listRoom: 40, room, widths: new Map(ids.map(id => [id, 100])) })
}

describe('a strip whose tabs stand whole or not at all', () => {
  it('leaves none out while they all fit', () => {
    expect(strip('activity', 400)).toEqual([])
  })

  it('leaves out the last ones, and keeps room for the button that lists them', () => {
    expect(strip('activity', 399)).toEqual(['browser'])
    expect(strip('activity', 339)).toEqual(['files', 'browser'])
  })

  it('always keeps the open tab, wherever it stands', () => {
    expect(strip('browser', 260)).toEqual(['project', 'files'])
    expect(strip('browser', 50)).toEqual(['activity', 'project', 'files'])
  })
})
