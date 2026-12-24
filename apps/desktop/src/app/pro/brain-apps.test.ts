import { expect, it } from 'vitest'

import { appTone, matchApps, splitPluginPages, tileBeside } from './brain-apps'

it('keeps in the left menu only the pages that stand in for Automations and the Library, the first to ask', () => {
  const automations = { id: 'automations', replaces: 'cron' }
  const second = { id: 'second', replaces: 'cron' }
  const connections = { id: 'connections', replaces: 'connections' }
  const portfolio = { id: 'portfolio', replaces: undefined }
  const { apps, standIns } = splitPluginPages([portfolio, automations, second, connections])

  expect([...standIns]).toEqual([['cron', automations]])
  // Whatever has no row of its own stays reachable.
  expect(apps).toEqual([portfolio, second, connections])
})

it('finds an app by any part of its name, whatever the case or the accents', () => {
  const apps = [{ label: 'Știri' }, { label: 'Portofoliu' }]

  expect(matchApps(apps, ' stiri ')).toEqual([apps[0]])
  expect(matchApps(apps, 'FOLIU')).toEqual([apps[1]])
  expect(matchApps(apps, 'muzică')).toEqual([])
})

it('gives an app the same colour every time', () => {
  expect(appTone('streaming')).toBe(appTone('streaming'))
  expect(appTone('')).toBeGreaterThanOrEqual(0)
})

// Two recent apps, then a grid of three to a row: 0 1 / 2 3 4 / 5
const boxes = [
  { left: 0, top: 0, width: 100 },
  { left: 100, top: 0, width: 100 },
  { left: 0, top: 120, width: 100 },
  { left: 100, top: 120, width: 100 },
  { left: 200, top: 120, width: 100 },
  { left: 0, top: 240, width: 100 }
]

it.each([
  ['ArrowRight', 1, 2],
  ['ArrowLeft', 0, 0],
  ['ArrowRight', 5, 5],
  ['ArrowDown', 1, 3],
  ['ArrowUp', 4, 1],
  ['ArrowDown', 4, 5],
  ['ArrowDown', 5, 5],
  ['ArrowUp', 1, -1]
])('%s from tile %i leads to %i', (key, from, to) => {
  expect(tileBeside(boxes, from, key)).toBe(to)
})

it('follows the reading direction', () => {
  expect(tileBeside(boxes, 2, 'ArrowLeft', true)).toBe(3)
  expect(tileBeside(boxes, 3, 'ArrowRight', true)).toBe(2)
})
