/**
 * The second shelf of chart indicators: trend strength (ADX), Ichimoku, Parabolic SAR, Keltner, Hull,
 * pivot points, and the momentum and volume oscillators (Stochastic RSI, CCI, Williams %R, ROC, OBV, MFI,
 * CMF). Same contract as `indicators.ts`: one value per bar, `null` while the window is still filling, and
 * the textbook definitions TradingView uses, so the numbers can be compared.
 */

import { atr, ema, rsi, type Series, sma, trueRange } from './indicators'
import type { Bar } from './market-feed'

const blank = (length: number): Series => new Array<null | number>(length).fill(null)
const typical = (bar: Bar) => (bar.high + bar.low + bar.close) / 3

/** `fn` over the values from the first defined one on, laid back onto the same bars. */
function overDefined(values: Series, fn: (defined: number[]) => Series): Series {
  const start = values.findIndex(value => value !== null)
  const out = blank(values.length)

  if (start >= 0) {
    fn(values.slice(start) as number[]).forEach((value, i) => (out[start + i] = value))
  }

  return out
}

const highest = (values: number[], period: number, i: number) => Math.max(...values.slice(i + 1 - period, i + 1))
const lowest = (values: number[], period: number, i: number) => Math.min(...values.slice(i + 1 - period, i + 1))

/** Wilder's running sum: seeded with the plain sum of the first `period` values after the first bar. */
function wilderSum(values: number[], period: number): Series {
  const out = blank(values.length)
  let current = 0

  for (let i = 1; i < values.length; i += 1) {
    current = i <= period ? current + values[i] : current - current / period + values[i]

    if (i >= period) {
      out[i] = current
    }
  }

  return out
}

/** Trend strength: ADX (0–100, over 25 is a real trend) with the +DI and −DI it is made of. */
export function adx(bars: Bar[], period: number) {
  const up = bars.map((bar, i) => {
    const rise = i ? bar.high - bars[i - 1].high : 0

    return i && rise > bars[i - 1].low - bar.low && rise > 0 ? rise : 0
  })

  const down = bars.map((bar, i) => {
    const fall = i ? bars[i - 1].low - bar.low : 0

    return i && fall > bar.high - bars[i - 1].high && fall > 0 ? fall : 0
  })

  const range = wilderSum(
    bars.map((_, i) => trueRange(bars, i)),
    period
  )

  const share = (moves: Series): Series =>
    moves.map((move, i) => (move === null ? null : range[i] ? (move / (range[i] as number)) * 100 : 0))

  const plus = share(wilderSum(up, period))
  const minus = share(wilderSum(down, period))

  const dx: Series = plus.map((value, i) => {
    const other = minus[i]

    return value === null || other === null
      ? null
      : value + other
        ? (Math.abs(value - other) / (value + other)) * 100
        : 0
  })

  const strength = overDefined(dx, defined => {
    const out = blank(defined.length)
    let current = 0

    defined.forEach((value, i) => {
      current = i < period ? current + value / period : (current * (period - 1) + value) / period

      if (i >= period - 1) {
        out[i] = current
      }
    })

    return out
  })

  return { adx: strength, minus, plus }
}

/** Ichimoku: conversion and base lines on their bars, and the two edges of the cloud, which the chart draws
 *  `base` bars ahead of the bar they are computed on. */
export function ichimoku(bars: Bar[], conversion: number, base: number, span: number) {
  const highs = bars.map(bar => bar.high)
  const lows = bars.map(bar => bar.low)

  const middle = (period: number): Series =>
    bars.map((_, i) => (i + 1 < period ? null : (highest(highs, period, i) + lowest(lows, period, i)) / 2))

  const tenkan = middle(conversion)
  const kijun = middle(base)

  const spanA: Series = tenkan.map((value, i) =>
    value === null || kijun[i] === null ? null : (value + (kijun[i] as number)) / 2
  )

  return { kijun, spanA, spanB: middle(span), tenkan }
}

/** Parabolic SAR: the dots that trail the price and flip sides when it crosses them. */
export function psar(bars: Bar[], step: number, max: number): Series {
  const out = blank(bars.length)

  if (bars.length < 2) {
    return out
  }

  let rising = bars[1].close >= bars[0].close
  let extreme = rising ? bars[0].high : bars[0].low
  let stop = rising ? bars[0].low : bars[0].high
  let pace = step

  for (let i = 1; i < bars.length; i += 1) {
    const bar = bars[i]
    const before = bars.slice(Math.max(0, i - 2), i)
    stop += pace * (extreme - stop)
    stop = rising
      ? Math.min(stop, ...before.map(previous => previous.low))
      : Math.max(stop, ...before.map(previous => previous.high))

    if (rising ? bar.low < stop : bar.high > stop) {
      rising = !rising
      stop = extreme
      extreme = rising ? bar.high : bar.low
      pace = step
    } else if (rising ? bar.high > extreme : bar.low < extreme) {
      extreme = rising ? bar.high : bar.low
      pace = Math.min(pace + step, max)
    }

    out[i] = stop
  }

  return out
}

/** Keltner channel: an exponential average with a band of so many ATRs each side. */
export function keltner(bars: Bar[], period: number, width: number) {
  const closes = bars.map(bar => bar.close)
  const mid = ema(closes, period)
  const range = atr(bars, period)

  const edge = (side: -1 | 1): Series =>
    mid.map((value, i) => (value === null || range[i] === null ? null : value + side * width * (range[i] as number)))

  return { lower: edge(-1), mid, upper: edge(1) }
}

function wma(values: number[], period: number): Series {
  const weight = (period * (period + 1)) / 2

  return values.map((_, i) =>
    i + 1 < period
      ? null
      : values.slice(i + 1 - period, i + 1).reduce((sum, value, j) => sum + value * (j + 1), 0) / weight
  )
}

/** Hull moving average: as smooth as a long average, with far less lag. */
export function hma(values: number[], period: number): Series {
  const half = wma(values, Math.max(1, Math.floor(period / 2)))
  const whole = wma(values, period)

  const raw: Series = whole.map((value, i) => (value === null ? null : 2 * (half[i] as number) - value))

  return overDefined(raw, defined => wma(defined, Math.max(1, Math.floor(Math.sqrt(period)))))
}

export interface PivotLevel {
  name: 'P' | 'R1' | 'R2' | 'S1' | 'S2'
  price: number
}

/** Which day, month or year a bar's pivots are read from: the last whole one before it. */
function pivotKey(time: number, spacing: number): string {
  const iso = new Date(time * 1000).toISOString()

  return spacing < 86_400 ? iso.slice(0, 10) : spacing < 6 * 86_400 ? iso.slice(0, 7) : iso.slice(0, 4)
}

/** Classic pivot points for the period now trading, from the one before it: yesterday on intraday bars, last
 *  month on daily ones, last year on weekly and monthly ones. */
export function pivots(bars: Bar[]): PivotLevel[] {
  if (bars.length < 2) {
    return []
  }

  const spacing = bars[bars.length - 1].time - bars[bars.length - 2].time
  const now = pivotKey(bars[bars.length - 1].time, spacing)
  const earlier = bars.filter(bar => pivotKey(bar.time, spacing) < now)
  const last = earlier.at(-1)

  if (!last) {
    return []
  }

  const period = earlier.filter(bar => pivotKey(bar.time, spacing) === pivotKey(last.time, spacing))
  const high = Math.max(...period.map(bar => bar.high))
  const low = Math.min(...period.map(bar => bar.low))
  const pivot = (high + low + last.close) / 3

  return [
    { name: 'R2', price: pivot + high - low },
    { name: 'R1', price: 2 * pivot - low },
    { name: 'P', price: pivot },
    { name: 'S1', price: 2 * pivot - high },
    { name: 'S2', price: pivot - high + low }
  ]
}

/** Stochastic of the RSI, 0–100: quicker to turn than the RSI itself. */
export function stochRsi(values: number[], period: number, smooth: number, signal: number) {
  const raw = overDefined(rsi(values, period), defined =>
    defined.map((value, i) => {
      if (i + 1 < period) {
        return null
      }

      const high = highest(defined, period, i)
      const low = lowest(defined, period, i)

      return high === low ? 50 : ((value - low) / (high - low)) * 100
    })
  )

  const k = overDefined(raw, defined => sma(defined, smooth))

  return { d: overDefined(k, defined => sma(defined, signal)), k }
}

/** Commodity Channel Index: how far the typical price is from its average, in mean deviations. */
export function cci(bars: Bar[], period: number): Series {
  const prices = bars.map(typical)

  return sma(prices, period).map((mean, i) => {
    if (mean === null) {
      return null
    }

    const deviation =
      prices.slice(i + 1 - period, i + 1).reduce((sum, value) => sum + Math.abs(value - mean), 0) / period

    return deviation === 0 ? 0 : (prices[i] - mean) / (0.015 * deviation)
  })
}

/** Williams %R, −100 to 0: where the close sits under the period's high. */
export function williams(bars: Bar[], period: number): Series {
  const highs = bars.map(bar => bar.high)
  const lows = bars.map(bar => bar.low)

  return bars.map((bar, i) => {
    if (i + 1 < period) {
      return null
    }

    const high = highest(highs, period, i)
    const low = lowest(lows, period, i)

    return high === low ? -50 : ((bar.close - high) / (high - low)) * 100
  })
}

/** Rate of change: the percentage move over `period` bars. */
export const roc = (values: number[], period: number): Series =>
  values.map((value, i) => (i < period || !values[i - period] ? null : (value / values[i - period] - 1) * 100))

/** On-balance volume: volume added on a bar that closes up, taken away on one that closes down. */
export function obv(bars: Bar[]): Series {
  let total = 0

  return bars.map((bar, i) => {
    total += i ? Math.sign(bar.close - bars[i - 1].close) * bar.volume : 0

    return total
  })
}

/** Money Flow Index, 0–100: an RSI weighted by the traded volume. */
export function mfi(bars: Bar[], period: number): Series {
  const flow = bars.map((bar, i) =>
    i ? Math.sign(typical(bar) - typical(bars[i - 1])) * typical(bar) * bar.volume : 0
  )

  return bars.map((_, i) => {
    if (i < period) {
      return null
    }

    const window = flow.slice(i + 1 - period, i + 1)
    const into = window.reduce((sum, value) => sum + Math.max(value, 0), 0)
    const out = window.reduce((sum, value) => sum + Math.max(-value, 0), 0)

    return into + out === 0 ? 50 : (into / (into + out)) * 100
  })
}

/** Chaikin Money Flow, −1 to 1: whether the volume traded near the highs (buying) or near the lows. */
export function cmf(bars: Bar[], period: number): Series {
  const flow = bars.map(bar =>
    bar.high === bar.low ? 0 : ((2 * bar.close - bar.low - bar.high) / (bar.high - bar.low)) * bar.volume
  )

  return bars.map((_, i) => {
    if (i + 1 < period) {
      return null
    }

    const volume = bars.slice(i + 1 - period, i + 1).reduce((sum, bar) => sum + bar.volume, 0)

    return volume ? flow.slice(i + 1 - period, i + 1).reduce((sum, value) => sum + value, 0) / volume : null
  })
}
