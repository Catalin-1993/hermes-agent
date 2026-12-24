/** The plain daily line chart Backtesting's result and Research's price history are drawn on: no frame, faint
 *  rows, dates in Romanian (UTC days), the whole period in view. */

import { ColorType, createChart, CrosshairMode, type IChartApi, type Time } from 'lightweight-charts'

import { resolveColor } from './chart-colors'

const dayLabel = new Intl.DateTimeFormat('ro-RO', { day: 'numeric', month: 'short', timeZone: 'UTC', year: 'numeric' })
const tickLabel = new Intl.DateTimeFormat('ro-RO', { month: 'short', timeZone: 'UTC', year: '2-digit' })
const dateOf = (time: Time) => new Date(Number(time) * 1000)

export const linePoints = (rows: [number, number][]) => rows.map(([time, value]) => ({ time: time as Time, value }))

export function createLineChart(element: HTMLElement, priceFormatter: (value: number) => string): IChartApi {
  const chart = createChart(element, {
    autoSize: true,
    crosshair: { mode: CrosshairMode.Normal },
    grid: { horzLines: { color: resolveColor('var(--card-well-stroke)') }, vertLines: { visible: false } },
    layout: {
      attributionLogo: false,
      background: { color: 'transparent', type: ColorType.Solid },
      fontSize: 11,
      textColor: resolveColor('var(--ui-text-tertiary)')
    },
    // One argument only: the library passes more, which a formatter of ours would read as digits.
    localization: {
      priceFormatter: (value: number) => priceFormatter(value),
      timeFormatter: (time: Time) => dayLabel.format(dateOf(time))
    },
    rightPriceScale: { borderVisible: false },
    timeScale: {
      borderVisible: false,
      fixLeftEdge: true,
      fixRightEdge: true,
      tickMarkFormatter: (time: Time) => tickLabel.format(dateOf(time))
    }
  })

  // A narrower card would otherwise keep the spacing and push the latest days out of view.
  chart.timeScale().subscribeSizeChange(() => chart.timeScale().fitContent())

  return chart
}
