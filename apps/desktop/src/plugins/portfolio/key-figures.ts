/** The figures of the "Indicatori cheie" card, each with its reading, from a chart's bars. Pure, so it is tested. */

import { atr, macd, rsi, type Series, sma, swingLevels } from './indicators'
import { adx } from './indicators-more'
import type { Bar } from './market-feed'

export type FigureId = 'adx' | 'atr' | 'macd' | 'resistance' | 'rsi' | 'sma200' | 'support' | 'volume'

export type Reading =
  | 'above'
  | 'below'
  | 'calm'
  | 'falling'
  | 'flat'
  | 'highVolume'
  | 'lowVolume'
  | 'neutral'
  | 'overbought'
  | 'oversold'
  | 'restless'
  | 'rising'
  | 'strongDown'
  | 'strongUp'
  | 'usual'
  | 'usualVolume'

export interface KeyFigure {
  /** For a level: how far it is from the price, in percent. */
  away?: null | number
  id: FigureId
  reading: null | Reading
  tone: 'bad' | 'good' | 'plain'
  unit: 'number' | 'percent' | 'price' | 'share' | 'times'
  value: null | number
}

export const lastOf = (series: Series): null | number => series.findLast(value => value !== null) ?? null

const figure = (
  id: FigureId,
  unit: KeyFigure['unit'],
  value: null | number,
  read: (value: number) => [Reading | null, KeyFigure['tone']]
): KeyFigure => {
  const [reading, tone] = value === null ? [null, 'plain' as const] : read(value)

  return { id, reading, tone, unit, value }
}

function trendFigure(bars: Bar[]): KeyFigure {
  const strength = adx(bars, 14)
  const up = (lastOf(strength.plus) ?? 0) >= (lastOf(strength.minus) ?? 0)

  return figure('adx', 'number', lastOf(strength.adx), value =>
    value < 25 ? ['flat', 'plain'] : up ? ['strongUp', 'good'] : ['strongDown', 'bad']
  )
}

/** The last whole bar's volume against the usual one: the bar still forming would always read as quiet. */
function volumeFigure(bars: Bar[]): KeyFigure {
  const before = bars.slice(-22, -2)
  const usual = before.reduce((sum, bar) => sum + bar.volume, 0) / (before.length || 1)
  const last = bars.at(-2)?.volume ?? 0

  return figure('volume', 'times', usual > 0 ? last / usual : null, value => [
    value >= 1.5 ? 'highVolume' : value <= 0.6 ? 'lowVolume' : 'usualVolume',
    'plain'
  ])
}

/** The nearest prices under and over the last close that the market has turned at. */
function nearestLevels(bars: Bar[]): { resistance: null | number; support: null | number } {
  const close = bars.at(-1)?.close ?? 0
  const levels = swingLevels(bars, 5, 12).map(level => level.price)
  const under = levels.filter(price => price < close)
  const over = levels.filter(price => price > close)

  return { resistance: over.length ? Math.min(...over) : null, support: under.length ? Math.max(...under) : null }
}

const awayFrom = (level: null | number, close: number) => (level && close ? (level / close - 1) * 100 : null)

export function keyFigures(bars: Bar[]): KeyFigure[] {
  const closes = bars.map(bar => bar.close)
  const close = closes.at(-1) ?? 0
  const lines = macd(closes, 12, 26, 9)
  const long = lastOf(sma(closes, 200))
  const range = lastOf(atr(bars, 14))
  const { resistance, support } = nearestLevels(bars)

  return [
    figure('rsi', 'number', lastOf(rsi(closes, 14)), value =>
      value >= 70 ? ['overbought', 'bad'] : value <= 30 ? ['oversold', 'good'] : ['neutral', 'plain']
    ),
    // As a share of the price, so a coin of a cent and one of a hundred thousand read the same.
    figure('macd', 'percent', close ? ((lastOf(lines.histogram) ?? 0) / close) * 100 : null, value =>
      value > 0 ? ['rising', 'good'] : value < 0 ? ['falling', 'bad'] : ['flat', 'plain']
    ),
    trendFigure(bars),
    figure('sma200', 'percent', long ? (close / long - 1) * 100 : null, value =>
      value >= 0 ? ['above', 'good'] : ['below', 'bad']
    ),
    figure('atr', 'share', range && close ? (range / close) * 100 : null, value => [
      value >= 5 ? 'restless' : value <= 1 ? 'calm' : 'usual',
      'plain'
    ]),
    volumeFigure(bars),
    { ...figure('support', 'price', support, () => [null, 'plain']), away: awayFrom(support, close) },
    { ...figure('resistance', 'price', resistance, () => [null, 'plain']), away: awayFrom(resistance, close) }
  ]
}
