import { describe, expect, it } from 'vitest'

import {
  adx,
  cci,
  cmf,
  hma,
  ichimoku,
  keltner,
  mfi,
  obv,
  pivots,
  psar,
  roc,
  stochRsi,
  williams
} from './indicators-more'
import { keyFigures } from './key-figures'
import type { Bar } from './market-feed'
import { CATALOG, INDICATOR_GROUPS, INDICATOR_ORDER, newIndicator, planFor } from './studio-model'

const DAY = 86_400

const bar = (i: number, close: number, extra: Partial<Bar> = {}): Bar => ({
  close,
  high: close + 1,
  low: close - 1,
  open: close,
  time: Date.UTC(2026, 0, 1) / 1000 + i * DAY,
  volume: 10,
  ...extra
})

const run = (closes: number[]) => closes.map((close, i) => bar(i, close))
const climb = run(Array.from({ length: 80 }, (_, i) => 100 + 2 * i))
const fall = run(Array.from({ length: 80 }, (_, i) => 300 - 2 * i))
const wave = run(Array.from({ length: 240 }, (_, i) => 100 + 12 * Math.sin(i / 7) + i / 20))
const last = <T>(values: T[]) => values[values.length - 1]

describe('trend indicators', () => {
  it('ADX is at its top in a one-way market, with the side of the move in front', () => {
    const up = adx(climb, 14)
    const down = adx(fall, 14)

    expect(last(up.adx)).toBeCloseTo(100)
    expect(last(up.plus)).toBeGreaterThan(last(up.minus) as number)
    expect(last(down.minus)).toBeGreaterThan(last(down.plus) as number)
    expect(up.plus.findIndex(value => value !== null)).toBe(14)
    expect(up.adx.findIndex(value => value !== null)).toBe(27)
  })

  it('the Ichimoku lines are the middles of their ranges', () => {
    const cloud = ichimoku(climb, 9, 26, 52)

    // The last 9 bars run from 242-1 to 258+1, the last 26 from 208-1, the last 52 from 156-1.
    expect([last(cloud.tenkan), last(cloud.kijun), last(cloud.spanB)]).toEqual([250, 233, 207])
    expect(last(cloud.spanA)).toBe(241.5)
    expect(cloud.spanB[50]).toBeNull()
  })

  it('Parabolic SAR stays under a climb, over a fall, and flips when the price crosses it', () => {
    const under = psar(climb, 0.02, 0.2)
    const over = psar(fall, 0.02, 0.2)
    expect(climb.slice(1).every((candle, i) => (under[i + 1] as number) <= candle.low)).toBe(true)
    expect(fall.slice(1).every((candle, i) => (over[i + 1] as number) >= candle.high)).toBe(true)

    const turn = run([
      ...Array.from({ length: 20 }, (_, i) => 100 + i),
      ...Array.from({ length: 20 }, (_, i) => 119 - 3 * i)
    ])
    expect(last(psar(turn, 0.02, 0.2))).toBeGreaterThan(last(turn).high)
  })

  it('the Hull average follows a straight line without lag', () => {
    expect(last(hma([...Array(40).keys()], 9))).toBeCloseTo(39)
  })

  it('the Keltner channel is the average with the range on each side', () => {
    const flat = keltner(run(Array(30).fill(50)), 10, 2)

    expect([last(flat.lower), last(flat.mid), last(flat.upper)]).toEqual([46, 50, 54])
  })

  it('pivots on daily bars come from the month before', () => {
    const january = run(Array.from({ length: 31 }, (_, i) => 100 + i))
    const levels = pivots([...january, bar(31, 500)])

    // January: high 131, low 99, close 130.
    expect(levels.find(level => level.name === 'P')?.price).toBe(120)
    expect(levels.find(level => level.name === 'R1')?.price).toBe(141)
    expect(levels.find(level => level.name === 'S1')?.price).toBe(109)
    expect(pivots(january)).toEqual([])
  })
})

describe('oscillators', () => {
  it('stay inside their scales on a market that swings', () => {
    const closes = wave.map(candle => candle.close)

    const inside = (values: (null | number)[], low: number, high: number) =>
      values.every(value => value === null || (value >= low - 1e-9 && value <= high + 1e-9))

    expect(inside(stochRsi(closes, 14, 3, 3).k, 0, 100)).toBe(true)
    expect(inside(williams(wave, 14), -100, 0)).toBe(true)
    expect(inside(mfi(wave, 14), 0, 100)).toBe(true)
    expect(inside(cmf(wave, 20), -1, 1)).toBe(true)
  })

  it('read the textbook values', () => {
    expect(last(roc([100, 100, 110], 2))).toBeCloseTo(10)
    expect(last(williams(climb, 14))).toBeCloseTo((-1 / 28) * 100)
    expect(last(cci(run(Array(30).fill(5)), 20))).toBe(0)
    expect(last(mfi(climb, 14))).toBe(100)
    expect(obv(run([10, 11, 11, 9]))).toEqual([0, 10, 10, 0])
    expect(
      last(
        cmf(
          run(Array(20).fill(5)).map(candle => ({ ...candle, close: candle.high })),
          20
        )
      )
    ).toBe(1)
  })
})

describe('the chart catalogue', () => {
  it('offers every indicator once, on a shelf that exists, and draws each of them', () => {
    expect([...INDICATOR_ORDER].sort()).toEqual(Object.keys(CATALOG).sort())
    const shelves = INDICATOR_GROUPS.map(group => group.id)

    for (const type of INDICATOR_ORDER) {
      expect(shelves).toContain(CATALOG[type].group)
      const plan = planFor(wave, { indicators: [newIndicator(type, 'x')] })
      const drawn = plan.lines.length + plan.panes.length + plan.priceLines.length + Number(plan.volume)
      expect(drawn, type).toBeGreaterThan(0)
      expect(plan.panes.length > 0, type).toBe(CATALOG[type].pane)
    }
  })

  it('draws the Ichimoku cloud ahead of the last bar, at the chart spacing', () => {
    const plan = planFor(wave, { indicators: [newIndicator('ichimoku', 'x')] })
    const cloud = plan.lines.find(line => line.id.endsWith('-a'))

    expect(last(cloud?.points ?? []).time).toBe(last(wave).time + 26 * DAY)
  })
})

describe('key figures', () => {
  it('reads a climb as rising and leaves a figure empty when the bars are too few', () => {
    const figures = Object.fromEntries(keyFigures(climb).map(figure => [figure.id, figure]))

    expect(figures.rsi).toMatchObject({ reading: 'overbought', value: 100 })
    expect(figures.adx.reading).toBe('strongUp')
    expect(figures.sma200.value).toBeNull()
    expect(figures.volume).toMatchObject({ reading: 'usualVolume', value: 1 })
  })

  it('puts the support under the price and the resistance over it', () => {
    const { resistance, support } = Object.fromEntries(keyFigures(wave).map(figure => [figure.id, figure]))
    const close = last(wave).close

    expect(support.value).toBeLessThan(close)
    expect(support.away).toBeLessThan(0)
    expect(resistance.value).toBeGreaterThan(close)
    expect(resistance.away).toBeGreaterThan(0)
  })
})
