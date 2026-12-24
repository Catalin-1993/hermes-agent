/**
 * The professional read of an asset's sheet: the provider's figures sorted into the questions an analyst asks
 * (what it costs, what it earns, how it grows, how safe it is), how badly a day can go, and the strengths and
 * warnings those numbers show against common thresholds. Facts, never advice. Pure, so it is tested.
 */

import type { ResearchSheet } from './api'
import { percent, shortAmount } from './format'
import type { Bar } from './market-feed'

/** How a provider's figure reads: `share` is a fraction (0.12 is 12%), `points` is already in percent. */
type Format = 'amount' | 'points' | 'ratio' | 'share' | 'text'

const GROUPS = {
  valuation: {
    market_cap: 'amount',
    enterprise_value: 'amount',
    pe_ratio: 'ratio',
    forward_pe: 'ratio',
    peg_ratio: 'ratio',
    price_to_book: 'ratio',
    enterprise_to_revenue: 'ratio',
    enterprise_to_ebitda: 'ratio'
  },
  profitability: {
    gross_margin: 'share',
    operating_margin: 'share',
    ebitda_margin: 'share',
    profit_margin: 'share',
    return_on_equity: 'share',
    return_on_assets: 'share'
  },
  growth: {
    revenue_growth: 'share',
    earnings_growth: 'share',
    earnings_growth_quarterly: 'share'
  },
  health: {
    debt_to_equity: 'points',
    current_ratio: 'ratio',
    quick_ratio: 'ratio',
    beta: 'ratio'
  },
  income: {
    dividend_yield: 'points',
    dividend_yield_5y_avg: 'share',
    payout_ratio: 'share'
  },
  fund: {
    total_assets: 'amount',
    expense_ratio: 'share',
    fund_family: 'text',
    category: 'text'
  }
} as const satisfies Record<string, Record<string, Format>>

export type FactGroupId = keyof typeof GROUPS

type KeysOf<T> = T extends unknown ? keyof T : never

export type MetricId = KeysOf<(typeof GROUPS)[FactGroupId]>

export interface Fact {
  id: MetricId
  value: string
}

/** A multiple in two decimals: a third one would read as thousands. */
const multiple = (value: number) =>
  new Intl.NumberFormat('ro-RO', { maximumFractionDigits: 2, minimumFractionDigits: 2 }).format(value)

function formatted(value: unknown, format: Format): null | string {
  if (format === 'text') {
    return typeof value === 'string' && value.trim() ? value : null
  }

  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return null
  }

  return {
    amount: () => shortAmount(value, 2),
    points: () => percent(value),
    ratio: () => multiple(value),
    share: () => percent(value * 100)
  }[format]()
}

const read = (sheet: ResearchSheet, id: string) => sheet.profile?.metrics?.[id] ?? sheet.profile?.profile?.[id]

/** The figures the provider has, by question; a group with none is left out. */
export function factGroups(sheet: ResearchSheet): { facts: Fact[]; id: FactGroupId }[] {
  return (Object.keys(GROUPS) as FactGroupId[]).flatMap(id => {
    const facts = Object.entries(GROUPS[id]).flatMap(([metric, format]) => {
      const value = formatted(read(sheet, metric), format)

      return value === null ? [] : [{ id: metric as MetricId, value }]
    })

    return facts.length ? [{ facts, id }] : []
  })
}

export interface DayRisk {
  /** The usual size of a day's move, up or down. */
  average: number
  /** One day in twenty was this bad or worse. */
  bad: number
  best: number
  worst: number
}

/** What single days looked like over the last year of bars, in percent. */
export function dayRisk(bars: Bar[]): DayRisk | null {
  const year = bars.slice(-366)
  const moves = year.slice(1).map((bar, i) => (bar.close / year[i].close - 1) * 100)

  if (moves.length < 20) {
    return null
  }

  const sorted = [...moves].sort((a, b) => a - b)

  return {
    average: moves.reduce((sum, move) => sum + Math.abs(move), 0) / moves.length,
    bad: sorted[Math.floor(sorted.length * 0.05)],
    best: sorted[sorted.length - 1],
    worst: sorted[0]
  }
}

export type SignalId =
  | 'aboveAverage'
  | 'atHigh'
  | 'belowAverage'
  | 'cheapProfit'
  | 'debt'
  | 'earningsDown'
  | 'earningsUp'
  | 'expensiveProfit'
  | 'farFromHigh'
  | 'goodMargin'
  | 'goodReturn'
  | 'lossMaking'
  | 'lowDebt'
  | 'overbought'
  | 'payout'
  | 'salesDown'
  | 'salesUp'
  | 'shortCash'
  | 'swings'
  | 'yearDown'
  | 'yearUp'

export interface FactSignal {
  id: SignalId
  value: string
}

type Rule = [value: null | number, when: (value: number) => boolean, id: SignalId, say: (value: number) => string]

/** The strengths and the warnings in the sheet's own numbers, each with the figure behind it. */
export function factSignals(sheet: ResearchSheet): { strengths: FactSignal[]; warnings: FactSignal[] } {
  const t = sheet.technicals

  const metric = (id: MetricId) => {
    const value = read(sheet, id)

    return typeof value === 'number' && Number.isFinite(value) ? value : null
  }

  const overAverage = t?.price && t.sma200 ? (t.price / t.sma200 - 1) * 100 : null
  const year = t?.change?.['1y'] ?? null
  const fromHigh = t?.from_high_pct ?? null
  const share = (value: number) => percent(value * 100)
  const size = (value: number) => percent(Math.abs(value))
  const sizeOfShare = (value: number) => percent(Math.abs(value) * 100)

  const strengths: Rule[] = [
    [overAverage, v => v > 0, 'aboveAverage', size],
    [year, v => v >= 10, 'yearUp', size],
    [fromHigh, v => v >= -5, 'atHigh', size],
    [metric('revenue_growth'), v => v >= 0.1, 'salesUp', share],
    [metric('earnings_growth'), v => v >= 0.1, 'earningsUp', share],
    [metric('profit_margin'), v => v >= 0.15, 'goodMargin', share],
    [metric('return_on_equity'), v => v >= 0.15, 'goodReturn', share],
    [metric('pe_ratio'), v => v > 0 && v <= 15, 'cheapProfit', multiple],
    [metric('debt_to_equity'), v => v <= 50, 'lowDebt', size]
  ]

  const warnings: Rule[] = [
    [overAverage, v => v < 0, 'belowAverage', size],
    [year, v => v <= -10, 'yearDown', size],
    [fromHigh, v => v <= -25, 'farFromHigh', size],
    [t?.volatility_pct ?? null, v => v >= 45, 'swings', size],
    [t?.rsi14 ?? null, v => v >= 70, 'overbought', v => v.toFixed(0)],
    [metric('revenue_growth'), v => v < 0, 'salesDown', sizeOfShare],
    [metric('earnings_growth'), v => v < 0, 'earningsDown', sizeOfShare],
    [metric('profit_margin'), v => v < 0, 'lossMaking', share],
    [metric('pe_ratio'), v => v >= 35, 'expensiveProfit', multiple],
    [metric('debt_to_equity'), v => v >= 150, 'debt', size],
    [metric('current_ratio'), v => v < 1, 'shortCash', multiple],
    [metric('payout_ratio'), v => v > 0.9, 'payout', share]
  ]

  const apply = (rules: Rule[]): FactSignal[] =>
    rules.flatMap(([value, when, id, say]) => (value !== null && when(value) ? [{ id, value: say(value) }] : []))

  return { strengths: apply(strengths), warnings: apply(warnings) }
}
