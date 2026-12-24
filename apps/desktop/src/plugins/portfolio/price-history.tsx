/** An asset's daily closes as one filled line, over the period chosen above it. */

import { AreaSeries } from 'lightweight-charts'
import { useEffect, useMemo, useRef, useState } from 'react'

import { resolveColor } from './chart-colors'
import { COPY } from './copy'
import { percent, quotePrice, toneClass } from './format'
import { createLineChart, linePoints } from './line-chart'
import type { Bar } from './market-feed'
import { Segmented } from './segmented'
import { useThemeTick } from './use-theme-tick'

const RANGES = { '1m': 30, '3m': 91, '6m': 182, '1y': 365, all: Infinity } as const

type Range = keyof typeof RANGES

const RANGE_IDS: Range[] = ['1m', '3m', '6m', '1y', 'all']
const DAY = 86_400

export function PriceHistory({ bars }: { bars: Bar[] }) {
  const copy = COPY.research.history
  const host = useRef<HTMLDivElement>(null)
  const [range, setRange] = useState<Range>('1y')
  const themeTick = useThemeTick()

  const shown = useMemo(() => {
    const from = (bars.at(-1)?.time ?? 0) - RANGES[range] * DAY

    return bars.filter(bar => bar.time >= from)
  }, [bars, range])

  const change = shown.length > 1 ? (shown[shown.length - 1].close / shown[0].close - 1) * 100 : 0

  useEffect(() => {
    const element = host.current

    if (!element) {
      return
    }

    const color = change >= 0 ? 'var(--ui-green)' : 'var(--ui-red)'
    const chart = createLineChart(element, quotePrice)
    chart
      .addSeries(AreaSeries, {
        bottomColor: resolveColor(color, 0),
        lineColor: resolveColor(color),
        lineWidth: 2,
        priceLineVisible: false,
        topColor: resolveColor(color, 0.18)
      })
      .setData(linePoints(shown.map(bar => [bar.time, bar.close])))
    chart.timeScale().fitContent()

    return () => chart.remove()
  }, [change, shown, themeTick])

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Segmented
          label={copy.label}
          onSelect={setRange}
          options={RANGE_IDS.map(id => ({ id, text: copy.ranges[id] }))}
          value={range}
        />
        <span className={`text-[0.8125rem] font-medium tabular-nums ${toneClass(change)}`}>
          {percent(change, true)}
        </span>
      </div>
      <div className="h-64" ref={host} />
    </div>
  )
}
