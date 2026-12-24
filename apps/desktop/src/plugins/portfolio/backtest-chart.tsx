/**
 * A backtest's chart, TradingView style: the strategy's value beside buy-and-hold's, how far each sat under
 * its own high, or the price with an arrow at every buy and sell. Daily points, so the axis reads in days (UTC dates).
 */

import { AreaSeries, createSeriesMarkers, LineSeries, type Time } from 'lightweight-charts'
import { useEffect, useRef } from 'react'

import type { BacktestRecord } from './api'
import { drawdowns } from './backtest-stats'
import { resolveColor } from './chart-colors'
import { COPY } from './copy'
import { percent, quotePrice } from './format'
import { createLineChart, linePoints } from './line-chart'
import { useThemeTick } from './use-theme-tick'

export type BacktestView = 'drawdown' | 'equity' | 'price'

function markersFor(record: BacktestRecord, up: string, down: string) {
  const copy = COPY.backtest.chart

  return record.result.trades.flatMap(trade => [
    {
      color: up,
      position: 'belowBar' as const,
      shape: 'arrowUp' as const,
      text: copy.buy,
      time: trade.entry_ts as Time
    },
    ...(trade.exit_ts === null
      ? []
      : [
          {
            color: down,
            position: 'aboveBar' as const,
            shape: 'arrowDown' as const,
            text: copy.sell,
            time: trade.exit_ts as Time
          }
        ])
  ])
}

export function BacktestChart({ record, view }: { record: BacktestRecord; view: BacktestView }) {
  const host = useRef<HTMLDivElement>(null)
  const themeTick = useThemeTick()

  useEffect(() => {
    const element = host.current

    if (!element) {
      return
    }

    const up = resolveColor('var(--ui-green)')
    const down = resolveColor('var(--ui-red)')
    const primary = resolveColor('var(--ui-blue)')
    const muted = resolveColor('var(--ui-text-tertiary)')

    const chart = createLineChart(element, view === 'drawdown' ? value => percent(value) : quotePrice)

    if (view === 'equity') {
      chart
        .addSeries(LineSeries, {
          color: muted,
          lineStyle: 2,
          lineWidth: 2,
          priceLineVisible: false,
          title: COPY.backtest.chart.benchmark
        })
        .setData(linePoints(record.benchmark.curve))
      chart
        .addSeries(LineSeries, {
          color: primary,
          lineWidth: 2,
          priceLineVisible: false,
          title: COPY.backtest.chart.strategy
        })
        .setData(linePoints(record.result.curve))
    } else if (view === 'drawdown') {
      chart
        .addSeries(AreaSeries, {
          bottomColor: resolveColor('var(--ui-red)', 0.04),
          invertFilledArea: true,
          lineColor: down,
          lineWidth: 2,
          priceLineVisible: false,
          title: COPY.backtest.chart.strategy,
          topColor: resolveColor('var(--ui-red)', 0.22)
        })
        .setData(linePoints(drawdowns(record.result.curve)))
      chart
        .addSeries(LineSeries, {
          color: muted,
          lineStyle: 2,
          lineWidth: 2,
          priceLineVisible: false,
          title: COPY.backtest.chart.benchmark
        })
        .setData(linePoints(drawdowns(record.benchmark.curve)))
    } else {
      const price = chart.addSeries(LineSeries, { color: primary, lineWidth: 2, priceLineVisible: false })
      price.setData(linePoints(record.prices))
      createSeriesMarkers(price, markersFor(record, up, down))
    }

    chart.timeScale().fitContent()

    return () => chart.remove()
  }, [record, themeTick, view])

  return <div className="min-h-80 flex-1" ref={host} />
}
