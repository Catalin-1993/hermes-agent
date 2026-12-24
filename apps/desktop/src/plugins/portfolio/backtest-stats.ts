/**
 * What a run's numbers say beyond the service's own: computed here from the equity curve and the closed
 * trades, so a run saved before these figures existed shows them too. Pure, so it is tested.
 */

import type { BacktestLeg, WatchKind } from './api'

type Curve = [number, number][]

const DAY = 86_400

/** Each point's distance under the highest value reached before it, in percent (0 at a new high). */
export function drawdowns(curve: Curve): Curve {
  let peak = 0

  return curve.map(([time, value]) => {
    peak = Math.max(peak, value)

    return [time, peak ? (value / peak - 1) * 100 : 0]
  })
}

/** The longest stretch spent under an earlier high, in days. */
export function longestUnderwater(curve: Curve): number {
  let since = curve[0]?.[0] ?? 0
  let longest = 0

  drawdowns(curve).forEach(([time, depth]) => {
    longest = Math.max(longest, time - since)

    if (depth === 0) {
      since = time
    }
  })

  return Math.round(longest / DAY)
}

export interface YearRow {
  /** January to December, in percent; `null` for a month the run did not cover. */
  months: (null | number)[]
  total: number
  year: number
}

/** The return of every calendar month (UTC) and year, from the last value of the one before. */
export function monthlyReturns(curve: Curve): YearRow[] {
  const rows: YearRow[] = []
  let monthStart = curve[0]?.[1] ?? 0
  let yearStart = monthStart

  curve.forEach(([time, value], i) => {
    const date = new Date(time * 1000)
    const next = curve[i + 1] ? new Date(curve[i + 1][0] * 1000) : null
    const [year, month] = [date.getUTCFullYear(), date.getUTCMonth()]

    if (rows.at(-1)?.year !== year) {
      rows.push({ months: new Array<null>(12).fill(null), total: 0, year })
    }

    if (next && next.getUTCFullYear() === year && next.getUTCMonth() === month) {
      return
    }

    const row = rows[rows.length - 1]
    row.months[month] = monthStart ? (value / monthStart - 1) * 100 : 0
    row.total = yearStart ? (value / yearStart - 1) * 100 : 0
    monthStart = value

    if (next?.getUTCFullYear() !== year) {
      yearStart = value
    }
  })

  return rows
}

/** How many bars of this curve make a year, by the same convention the service's Sharpe uses. */
function barsPerYear(curve: Curve, kind: WatchKind): number {
  const gaps = curve.slice(1).map(([time], i) => time - curve[i][0])
  const usual = gaps.sort((a, b) => a - b)[Math.floor(gaps.length / 2)] ?? DAY

  return usual > 5 * DAY ? 52 : kind === 'crypto' ? 365 : 252
}

/** Like Sharpe, but only the bad moves count as risk. `null` when nothing ever fell. */
function sortino(curve: Curve, kind: WatchKind): null | number {
  const returns = curve.slice(1).map(([, value], i) => value / curve[i][1] - 1)

  if (!returns.length) {
    return null
  }

  const mean = returns.reduce((sum, value) => sum + value, 0) / returns.length
  const downside = Math.sqrt(returns.reduce((sum, value) => sum + Math.min(value, 0) ** 2, 0) / returns.length)

  return downside ? (mean / downside) * Math.sqrt(barsPerYear(curve, kind)) : null
}

export interface CurveFigures {
  bestMonth: null | number
  /** Yearly growth for each percent of the worst fall; `null` when nothing fell. */
  calmar: null | number
  positiveMonths: null | number
  sortino: null | number
  underwaterDays: number
  worstMonth: null | number
}

export function curveFigures(leg: BacktestLeg, kind: WatchKind): CurveFigures {
  const months = monthlyReturns(leg.curve).flatMap(row => row.months.filter(month => month !== null))
  const fall = Math.abs(leg.stats.max_drawdown_pct)

  return {
    bestMonth: months.length ? Math.max(...months) : null,
    calmar: fall ? leg.stats.cagr_pct / fall : null,
    positiveMonths: months.length ? (months.filter(month => month > 0).length / months.length) * 100 : null,
    sortino: sortino(leg.curve, kind),
    underwaterDays: longestUnderwater(leg.curve),
    worstMonth: months.length ? Math.min(...months) : null
  }
}

export interface TradeFigures {
  averageDays: null | number
  averageLoss: null | number
  averageWin: null | number
  /** What a trade brought on average, in percent. */
  expectancy: null | number
  longestLosingStreak: number
  /** Money won for each unit lost; `null` when no trade lost. */
  profitFactor: null | number
}

const average = (values: number[]) =>
  values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null

export function tradeFigures(leg: BacktestLeg): TradeFigures {
  const closed = leg.trades.filter(trade => trade.pnl !== null && trade.pnl_pct !== null && trade.exit_ts !== null)
  const results = closed.map(trade => trade.pnl_pct as number)
  const money = closed.map(trade => trade.pnl as number)
  const lost = -money.filter(value => value < 0).reduce((sum, value) => sum + value, 0)
  let streak = 0
  let longest = 0

  for (const value of money) {
    streak = value < 0 ? streak + 1 : 0
    longest = Math.max(longest, streak)
  }

  return {
    averageDays: average(closed.map(trade => ((trade.exit_ts as number) - trade.entry_ts) / DAY)),
    averageLoss: average(results.filter(value => value < 0)),
    averageWin: average(results.filter(value => value > 0)),
    expectancy: average(results),
    longestLosingStreak: longest,
    profitFactor: lost ? money.filter(value => value > 0).reduce((sum, value) => sum + value, 0) / lost : null
  }
}
