/**
 * The technical read of a chart, TradingView's "Technicals": each oscillator and each moving average votes
 * buy, neutral or sell on the last bar, and the votes are summed into a score from −1 to 1 that the gauges
 * show. Computed from the bars on screen, with the same indicators the chart draws. Pure, so it is tested.
 */

import { ema, macd, rsi, sma, stochastic } from './indicators'
import { adx, cci, hma, ichimoku, mfi, roc, stochRsi, williams } from './indicators-more'
import { lastOf as last } from './key-figures'
import type { Bar } from './market-feed'

export type Action = 'buy' | 'neutral' | 'sell'

export type Verdict = 'buy' | 'neutral' | 'sell' | 'strongBuy' | 'strongSell'

export interface Signal {
  action: Action
  name: string
  value: null | number
}

export interface Tally {
  buy: number
  neutral: number
  sell: number
  /** (buys − sells) / votes, from −1 (all sell) to 1 (all buy). */
  score: number
  verdict: Verdict
}

export interface Technicals {
  averages: Signal[]
  oscillators: Signal[]
  summary: Tally
  averagesTally: Tally
  oscillatorsTally: Tally
}

export function verdictOf(score: number): Verdict {
  if (score <= -0.5) {
    return 'strongSell'
  }

  if (score < -0.1) {
    return 'sell'
  }

  if (score < 0.1) {
    return 'neutral'
  }

  return score < 0.5 ? 'buy' : 'strongBuy'
}

export function tally(signals: Signal[]): Tally {
  const count = (action: Action) => signals.filter(signal => signal.action === action).length
  const [buy, neutral, sell] = [count('buy'), count('neutral'), count('sell')]
  const score = signals.length ? (buy - sell) / signals.length : 0

  return { buy, neutral, score, sell, verdict: verdictOf(score) }
}

const vote = (value: null | number, buyBelow: number, sellAbove: number): Action =>
  value === null ? 'neutral' : value < buyBelow ? 'buy' : value > sellAbove ? 'sell' : 'neutral'

/** Buy above `line`, sell below it. */
const side = (value: null | number, line: null | number): Action =>
  value === null || line === null || value === line ? 'neutral' : value > line ? 'buy' : 'sell'

export const AVERAGE_PERIODS = [10, 20, 30, 50, 100, 200]

function readOscillators(bars: Bar[], closes: number[]): Signal[] {
  const rsiNow = last(rsi(closes, 14))
  const kNow = last(stochastic(bars, 14, 3, 3).k)
  const stochNow = last(stochRsi(closes, 14, 3, 3).k)
  const cciNow = last(cci(bars, 20))
  const williamsNow = last(williams(bars, 14))
  const mfiNow = last(mfi(bars, 14))
  const lines = macd(closes, 12, 26, 9)
  const line = last(lines.line)
  const strength = adx(bars, 14)
  const adxNow = last(strength.adx)
  const rocNow = last(roc(closes, 12))
  const momentum = closes.length > 10 ? closes[closes.length - 1] - closes[closes.length - 11] : null

  return [
    { action: vote(rsiNow, 30, 70), name: 'RSI (14)', value: rsiNow },
    { action: vote(kNow, 20, 80), name: 'Stochastic %K (14, 3, 3)', value: kNow },
    { action: vote(stochNow, 20, 80), name: 'Stochastic RSI (14, 3, 3)', value: stochNow },
    { action: vote(cciNow, -100, 100), name: 'CCI (20)', value: cciNow },
    { action: vote(williamsNow, -80, -20), name: 'Williams %R (14)', value: williamsNow },
    { action: vote(mfiNow, 20, 80), name: 'MFI (14)', value: mfiNow },
    { action: side(line, last(lines.signal)), name: 'MACD (12, 26)', value: line },
    // A weak trend has no side to take, whichever way it leans.
    {
      action: (adxNow ?? 0) < 20 ? 'neutral' : side(last(strength.plus), last(strength.minus)),
      name: 'ADX (14)',
      value: adxNow
    },
    { action: side(momentum, 0), name: 'Momentum (10)', value: momentum },
    { action: side(rocNow, 0), name: 'ROC (12)', value: rocNow }
  ]
}

function readAverages(bars: Bar[], closes: number[]): Signal[] {
  const close = closes[closes.length - 1] ?? 0

  return [
    ...AVERAGE_PERIODS.flatMap(period => [
      { name: `EMA (${period})`, value: last(ema(closes, period)) },
      { name: `SMA (${period})`, value: last(sma(closes, period)) }
    ]),
    { name: 'HMA (9)', value: last(hma(closes, 9)) },
    { name: 'Ichimoku, linia de bază (26)', value: last(ichimoku(bars, 9, 26, 52).kijun) }
  ].map(({ name, value }) => ({ action: side(close, value), name, value }))
}

export function technicals(bars: Bar[]): Technicals {
  const closes = bars.map(bar => bar.close)
  const oscillators = readOscillators(bars, closes)
  const averages = readAverages(bars, closes)

  return {
    averages,
    averagesTally: tally(averages),
    oscillators,
    oscillatorsTally: tally(oscillators),
    summary: tally([...oscillators, ...averages])
  }
}
