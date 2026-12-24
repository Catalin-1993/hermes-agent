/**
 * The read under the Watchlist's chart: the verdict of every indicator together, and the eight figures a
 * trader looks at first — momentum, trend strength, distance from the long averages, volatility, volume, the
 * nearest support and resistance — each with what it means in a word. Read from the bars on screen.
 */

import { cn } from '@hermes/plugin-sdk'
import { useMemo } from 'react'

import { COPY } from './copy'
import { percent, quotePrice } from './format'
import { type KeyFigure, keyFigures } from './key-figures'
import type { Bar } from './market-feed'
import { technicals } from './technicals'
import { CARD, CARD_PAD, H2, MUTED } from './ui'

const TONE = { bad: 'text-(--ui-red)', good: 'text-(--ui-green)', plain: 'text-(--ui-text-secondary)' } as const

const UNIT: Record<KeyFigure['unit'], (value: number) => string> = {
  number: value => value.toFixed(0),
  percent: value => percent(value, true),
  price: quotePrice,
  share: value => percent(value),
  times: value => `${value.toFixed(1).replace('.', ',')}×`
}

/** The balance of the votes as one thin bar: red for sell, grey for neutral, green for buy. */
function VoteBar({ buy, neutral, sell }: { buy: number; neutral: number; sell: number }) {
  return (
    <span aria-hidden className="flex h-1.5 w-32 gap-0.5 overflow-hidden rounded-full">
      <span className="bg-(--ui-red)" style={{ flexGrow: sell }} />
      <span className="bg-(--ui-text-quaternary)" style={{ flexGrow: neutral }} />
      <span className="bg-(--ui-green)" style={{ flexGrow: buy }} />
    </span>
  )
}

export function KeyIndicators({ bars, interval, onOpen }: { bars: Bar[]; interval: string; onOpen: () => void }) {
  const copy = COPY.keyIndicators
  const figures = useMemo(() => keyFigures(bars), [bars])
  const { summary } = useMemo(() => technicals(bars), [bars])

  if (bars.length < 30) {
    return null
  }

  return (
    <section className={cn(CARD, CARD_PAD, 'gap-3')} data-portfolio-key-indicators="">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h2 className={H2}>
          {copy.title} <span className={cn('font-normal', MUTED)}>· {interval}</span>
        </h2>
        <button
          className="flex cursor-pointer items-center gap-3 rounded-md text-[0.75rem] text-(--ui-text-secondary) hover:text-(--ui-text-primary)"
          onClick={onOpen}
          type="button"
        >
          <VoteBar buy={summary.buy} neutral={summary.neutral} sell={summary.sell} />
          <span
            className={cn(
              'font-semibold',
              summary.score > 0.1 ? TONE.good : summary.score < -0.1 ? TONE.bad : TONE.plain
            )}
          >
            {COPY.analysis.verdict[summary.verdict]}
          </span>
          <span className="underline-offset-2 hover:underline">{copy.all}</span>
        </button>
      </div>
      <dl className="m-0 grid grid-cols-2 gap-x-6 gap-y-3.5 @xl/pf:grid-cols-4">
        {figures.map(figure => (
          <div className="flex min-w-0 flex-col gap-0.5" key={figure.id} title={copy.hints[figure.id]}>
            <dt className={cn('truncate text-[0.71875rem]', MUTED)}>{copy.labels[figure.id]}</dt>
            <dd className="m-0 text-[0.9375rem] font-medium tabular-nums text-(--ui-text-primary)">
              {figure.value === null ? '—' : UNIT[figure.unit](figure.value)}
            </dd>
            <dd className={cn('m-0 truncate text-[0.71875rem]', TONE[figure.tone])}>
              {figure.reading
                ? copy.readings[figure.reading]
                : figure.away
                  ? copy.away(percent(figure.away, true))
                  : ''}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
