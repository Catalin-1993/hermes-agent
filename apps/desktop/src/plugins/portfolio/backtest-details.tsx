/** The tables under a backtest's chart: every statistic beside buy-and-hold's, and the return month by month. */

import { cn } from '@hermes/plugin-sdk'
import { useMemo } from 'react'

import type { BacktestRecord } from './api'
import { curveFigures, monthlyReturns, tradeFigures } from './backtest-stats'
import { COPY } from './copy'
import { percent, toneClass } from './format'
import { HAIRLINE, MUTED } from './ui'

const DASH = '—'
const ratio = (value: null | number) => (value === null ? DASH : value.toFixed(2).replace('.', ','))
const signed = (value: null | number) => (value === null ? DASH : percent(value, true))
const plain = (value: null | number) => (value === null ? DASH : percent(value))

interface Row {
  benchmark?: string
  label: string
  title?: string
  value: string
}

function StatTable({ compared, rows, title }: { compared: boolean; rows: Row[]; title: string }) {
  const copy = COPY.backtest.details

  return (
    <table className="w-full border-collapse self-start text-[0.78125rem]">
      <thead>
        <tr className={cn('text-[0.71875rem]', MUTED)}>
          <th className="pb-1.5 text-left font-semibold text-(--ui-text-primary)">{title}</th>
          <th className="pb-1.5 text-right font-medium">{compared && copy.strategy}</th>
          {compared && <th className="w-[5.5rem] pb-1.5 text-right font-medium">{copy.benchmark}</th>}
        </tr>
      </thead>
      <tbody>
        {rows.map(row => (
          <tr className={cn('border-t', HAIRLINE)} key={row.label} title={row.title}>
            <td className="py-1.5 pr-3 text-(--ui-text-secondary)">{row.label}</td>
            <td className="py-1.5 text-right font-medium whitespace-nowrap tabular-nums text-(--ui-text-primary)">
              {row.value}
            </td>
            {compared && (
              <td className={cn('py-1.5 text-right whitespace-nowrap tabular-nums', MUTED)}>{row.benchmark}</td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export function StatsTables({ record }: { record: BacktestRecord }) {
  const copy = COPY.backtest.details
  const { benchmark, request, result } = record
  const own = useMemo(() => curveFigures(result, request.kind), [request.kind, result])
  const held = useMemo(() => curveFigures(benchmark, request.kind), [benchmark, request.kind])
  const trades = useMemo(() => tradeFigures(result), [result])
  const [s, b] = [result.stats, benchmark.stats]

  const row = (key: keyof typeof copy.rows, value: string, other?: string): Row => ({
    benchmark: other,
    label: copy.rows[key],
    title: copy.hints[key],
    value
  })

  const days = (value: null | number) => (value === null ? DASH : copy.days(Math.round(value)))

  return (
    <div className="grid gap-x-8 gap-y-5 @3xl/pf:grid-cols-2">
      <StatTable
        compared
        rows={[
          row('volatility', plain(s.volatility_pct), plain(b.volatility_pct)),
          row('sharpe', ratio(s.sharpe), ratio(b.sharpe)),
          row('sortino', ratio(own.sortino), ratio(held.sortino)),
          row('calmar', ratio(own.calmar), ratio(held.calmar)),
          row('underwater', days(own.underwaterDays), days(held.underwaterDays)),
          row('positiveMonths', plain(own.positiveMonths), plain(held.positiveMonths)),
          row('bestMonth', signed(own.bestMonth), signed(held.bestMonth)),
          row('worstMonth', signed(own.worstMonth), signed(held.worstMonth))
        ]}
        title={copy.risk}
      />
      <StatTable
        compared={false}
        rows={[
          row('profitFactor', ratio(trades.profitFactor)),
          row('expectancy', signed(trades.expectancy)),
          row('averageWin', signed(trades.averageWin)),
          row('averageLoss', signed(trades.averageLoss)),
          row('bestWorst', s.trades ? `${signed(s.best_trade_pct)} / ${signed(s.worst_trade_pct)}` : DASH),
          row('losingStreak', String(trades.longestLosingStreak)),
          row('averageDays', days(trades.averageDays)),
          row('exposure', plain(s.exposure_pct))
        ]}
        title={copy.trades}
      />
    </div>
  )
}

const monthName = new Intl.DateTimeFormat('ro-RO', { month: 'short', timeZone: 'UTC' })
const MONTHS = Array.from({ length: 12 }, (_, i) => monthName.format(new Date(Date.UTC(2026, i, 15))).replace('.', ''))

/** A month's cell, tinted by how much it moved: 20% and over is the full tint. */
const tint = (value: number) =>
  `color-mix(in srgb, var(${value >= 0 ? '--ui-green' : '--ui-red'}) ${Math.round(6 + Math.min(Math.abs(value) / 20, 1) * 34)}%, transparent)`

export function MonthsTable({ record }: { record: BacktestRecord }) {
  const copy = COPY.backtest.details
  const rows = useMemo(() => monthlyReturns(record.result.curve).reverse(), [record])
  const held = useMemo(() => monthlyReturns(record.benchmark.curve), [record])

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[44rem] border-separate border-spacing-0.5 text-[0.71875rem] tabular-nums">
        <thead>
          <tr className={MUTED}>
            <th className="px-1 pb-1 text-left font-medium">{copy.year}</th>
            {MONTHS.map(month => (
              <th className="px-1 pb-1 text-center font-medium" key={month}>
                {month}
              </th>
            ))}
            <th className="px-1 pb-1 text-right font-medium">{copy.total}</th>
            <th className="px-1 pb-1 text-right font-medium">{copy.benchmark}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(row => {
            const other = held.find(entry => entry.year === row.year)?.total ?? null

            return (
              <tr key={row.year}>
                <td className="px-1 py-1.5 font-medium text-(--ui-text-primary)">{row.year}</td>
                {row.months.map((month, i) => (
                  <td
                    className="rounded px-1 py-1.5 text-center text-(--ui-text-primary)"
                    key={MONTHS[i]}
                    style={month === null ? undefined : { backgroundColor: tint(month) }}
                  >
                    {month === null ? '' : month.toFixed(1).replace('.', ',')}
                  </td>
                ))}
                <td className={cn('px-1 py-1.5 text-right font-semibold', toneClass(row.total))}>
                  {signed(row.total)}
                </td>
                <td className={cn('px-1 py-1.5 text-right', MUTED)}>{signed(other)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
