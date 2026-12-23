import { beforeEach, expect, it } from 'vitest'

import { $mcpTroubles, clearMcpTrouble, leaveMcpSource, type McpTroubleStatus, setMcpTroubles } from './mcp-troubles'

const DAY = 24 * 60 * 60 * 1000
const read = (status: McpTroubleStatus | null, now: number, source = 'default') =>
  setMcpTroubles(source, new Map([['figma', status]]), now)
const listed = () => $mcpTroubles.get().map(({ name }) => name)

beforeEach(() => {
  for (const source of ['default', 'work']) {
    setMcpTroubles(source, new Map())
  }
})

it('lists a failing server until it answers again, and is not swayed while it is still connecting', () => {
  read('error', 1)
  read(null, 2)
  read('error', 3)
  expect($mcpTroubles.get()).toEqual([{ at: 1, name: 'figma', source: 'default', status: 'error' }])

  setMcpTroubles('default', new Map())
  expect(listed()).toEqual([])
})

it('keeps a row that was put away out of the list, until a week passed or something else is wrong', () => {
  read('error', 1)
  clearMcpTrouble($mcpTroubles.get()[0], 2)
  read('error', DAY)
  expect(listed()).toEqual([])
  read('error', 8 * DAY)
  expect(listed()).toEqual(['figma'])

  clearMcpTrouble($mcpTroubles.get()[0], 8 * DAY)
  read('needs-auth', 8 * DAY + 1)
  expect(listed()).toEqual(['figma'])
})

it('lists only the servers of the profile that is open', () => {
  read('error', 1)
  read(null, 2, 'work')
  expect(listed()).toEqual([])
  read('error', 3)
  leaveMcpSource()
  expect(listed()).toEqual([])
})
