import { describe, expect, it } from 'vitest'

import type { BacktestLeg, BacktestTrade } from './api'
import { curveFigures, drawdowns, longestUnderwater, monthlyReturns, tradeFigures } from './backtest-stats'

const DAY = 86_400
const at = (iso: string) => Date.parse(`${iso}T00:00:00Z`) / 1000

const trade = (pnl: null | number, days = 10): BacktestTrade => ({
  entry_price: 100,
  entry_ts: 0,
  exit_price: pnl === null ? null : 100 + pnl,
  exit_ts: pnl === null ? null : days * DAY,
  pnl,
  pnl_pct: pnl,
  quantity: 1
})

const leg = (curve: [number, number][], trades: BacktestTrade[] = []) =>
  ({ curve, stats: { cagr_pct: 20, max_drawdown_pct: -10 }, trades }) as unknown as BacktestLeg

describe('a run read from its curve', () => {
  it('measures the fall from the highest value so far, and how long the longest one lasted', () => {
    const curve: [number, number][] = [100, 120, 90, 110, 130, 125].map((value, i) => [i * DAY, value])

    expect(drawdowns(curve).map(([, depth]) => Math.round(depth))).toEqual([0, 0, -25, -8, 0, -4])
    expect(longestUnderwater(curve)).toBe(3)
  })

  it('splits the return by calendar month, each from the end of the one before', () => {
    const rows = monthlyReturns([
      [at('2025-11-10'), 100],
      [at('2025-11-30'), 110],
      [at('2025-12-31'), 99],
      [at('2026-01-15'), 99],
      [at('2026-01-31'), 198]
    ])

    expect(rows.map(row => row.year)).toEqual([2025, 2026])
    expect(rows[0].months.map(month => (month === null ? null : Math.round(month)))).toEqual([
      ...Array(10).fill(null),
      10,
      -10
    ])
    expect(rows[0].total).toBeCloseTo(-1)
    expect(rows[1].months[0]).toBeCloseTo(100)
    expect(rows[1].total).toBeCloseTo(100)
  })

  it('has no Sortino for a curve that never fell, and a Calmar of growth over the worst fall', () => {
    const rising = curveFigures(leg([1, 2, 3].map((value, i) => [i * DAY, value])), 'crypto')

    expect(rising.sortino).toBeNull()
    expect(rising.calmar).toBe(2)
    // Mean 0, one fall: the ratio is 0 whatever the year's length.
    const flat = curveFigures(
      leg([
        [0, 100],
        [DAY, 150],
        [2 * DAY, 75]
      ]),
      'stocks'
    )
    expect(flat.sortino).toBeCloseTo(0)
  })
})

describe('a run read from its trades', () => {
  it('leaves the open trade out and counts the longest losing run', () => {
    const figures = tradeFigures(leg([], [trade(30), trade(-10), trade(-5, 20), trade(15), trade(null)]))

    expect(figures).toMatchObject({ averageDays: 12.5, averageLoss: -7.5, averageWin: 22.5, longestLosingStreak: 2 })
    expect(figures.expectancy).toBe(7.5)
    expect(figures.profitFactor).toBe(3)
  })

  it('has no averages without a closed trade', () => {
    expect(tradeFigures(leg([], [trade(null)]))).toMatchObject({
      averageWin: null,
      expectancy: null,
      profitFactor: null
    })
  })
})
