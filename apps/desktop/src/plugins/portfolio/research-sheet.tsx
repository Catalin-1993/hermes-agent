/**
 * The asset's sheet, in views: an overview (price history, strengths and warnings, risk), the company's
 * figures, and the same analysis views the Watchlist's chart has, read from daily bars. The head stays put
 * above them: the symbol (its picker), the price and how it moved over a week to a year.
 */

import { cn, Tip, useQuery } from '@hermes/plugin-sdk'
import { type ReactNode, useMemo, useState } from 'react'

import { AnalysisView, Message } from './analysis-views'
import { fetchBacktestPrices, type ResearchSheet, type WatchKind } from './api'
import type { View } from './chart-topbar'
import { COPY } from './copy'
import { dateLabel, percent, quotePrice, toneClass } from './format'
import { type Bar, barFromSeconds } from './market-feed'
import { PriceHistory } from './price-history'
import { dayRisk, factGroups, type FactSignal, factSignals } from './research-facts'
import { Segmented } from './segmented'
import { CARD, CARD_PAD, H2, HAIRLINE, INSET, MUTED } from './ui'
import { useBars } from './use-bars'

type SheetView = 'facts' | 'overview' | Exclude<View, 'chart'>

const VIEWS: Record<WatchKind, SheetView[]> = {
  crypto: ['overview', 'technicals', 'derivatives', 'seasonals', 'news', 'community'],
  stocks: ['overview', 'facts', 'technicals', 'seasonals']
}

const NO_BARS: Bar[] = []

/** A small figure under a hairline: its name, the number, what it means. */
function Tile({ hint, label, tone, value }: { hint?: string; label: string; tone?: number; value: string }) {
  return (
    <div className={cn('flex min-w-0 flex-col gap-0.5 border-t pt-2', HAIRLINE)}>
      <span className={cn('text-[0.71875rem]', MUTED)}>{label}</span>
      <span
        className={cn(
          'text-[0.9375rem] font-medium tabular-nums',
          tone === undefined ? 'text-(--ui-text-primary)' : toneClass(tone)
        )}
      >
        {value}
      </span>
      {hint && <span className={cn('text-[0.71875rem] leading-snug', MUTED)}>{hint}</span>}
    </div>
  )
}

const TILES = 'grid grid-cols-2 gap-x-6 gap-y-3.5 @3xl/pf:grid-cols-4'

function Head({ picker, sheet }: { picker: ReactNode; sheet: ResearchSheet }) {
  const copy = COPY.research.sheet
  const about = sheet.profile?.profile ?? {}
  const name = String(about.name ?? about.long_name ?? '')
  const sector = [about.sector, about.industry ?? about.industry_category].filter(Boolean).join(' · ')
  // What the picker beside it does not say already.
  const line = sector || (sheet.profile?.fund ? copy.fund : '')
  const t = sheet.technicals

  return (
    <div className={cn('flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-3', INSET)}>
      <div className="flex min-w-0 flex-wrap items-center gap-x-5 gap-y-2">
        {picker}
        {t?.price && (
          <div className="flex flex-col gap-1">
            <span className="text-[1.375rem] leading-none font-medium tracking-[-0.02em] tabular-nums text-(--ui-text-primary)">
              {quotePrice(t.price)}{' '}
              <span className={cn('text-[0.75rem] font-normal tracking-normal', MUTED)}>{sheet.currency}</span>
            </span>
            {t.date && <span className={cn('text-[0.6875rem]', MUTED)}>{copy.closeOf(dateLabel(t.date))}</span>}
          </div>
        )}
        {(name || line) && (
          <div className="flex min-w-0 flex-col">
            <span className="truncate text-[0.8125rem] font-medium text-(--ui-text-primary)">{name || line}</span>
            {name && line && <span className={cn('truncate text-[0.75rem]', MUTED)}>{line}</span>}
          </div>
        )}
      </div>
      <dl className="m-0 flex gap-5">
        {(['1w', '1m', '3m', '1y'] as const).map(key => {
          const value = t?.change?.[key] ?? null

          return (
            <div className="flex flex-col gap-0.5" key={key}>
              <dt className={cn('text-[0.6875rem] whitespace-nowrap', MUTED)}>{copy.periods[key]}</dt>
              <dd
                className={cn(
                  'm-0 text-[0.8125rem] font-medium tabular-nums',
                  value === null ? MUTED : toneClass(value)
                )}
              >
                {value === null ? '—' : percent(value, true)}
              </dd>
            </div>
          )
        })}
      </dl>
    </div>
  )
}

/** Where the price stands between the year's low and high. */
function YearRange({ sheet }: { sheet: ResearchSheet }) {
  const copy = COPY.research.sheet
  const t = sheet.technicals
  const low = t?.low_52w ?? 0
  const high = t?.high_52w ?? 0

  if (!t?.price || high <= low) {
    return null
  }

  const at = Math.min(100, Math.max(0, ((t.price - low) / (high - low)) * 100))

  return (
    <div className="flex flex-col gap-2 text-[0.75rem] tabular-nums">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className={H2}>{copy.range52}</h3>
        <span className={MUTED}>
          {copy.fromHigh} <span className="font-medium">{percent(t.from_high_pct ?? 0, true)}</span>
        </span>
      </div>
      <div className="relative my-1 h-1 rounded bg-(--card-well)">
        <div className="absolute inset-y-0 left-0 rounded bg-(--ui-text-quaternary)" style={{ width: `${at}%` }} />
        <div
          className="absolute top-1/2 size-3 -translate-1/2 rounded-full bg-(--ui-text-primary) shadow-[0_0_0_3px_var(--card-surface)]"
          style={{ left: `${at}%` }}
        />
      </div>
      <div className={cn('flex justify-between gap-3', MUTED)}>
        <span>
          {copy.low52} <span className="text-(--ui-text-primary)">{quotePrice(low)}</span>
        </span>
        <span>
          {copy.high52} <span className="text-(--ui-text-primary)">{quotePrice(high)}</span>
        </span>
      </div>
    </div>
  )
}

function SignalList({
  empty,
  signals,
  title,
  tone
}: {
  empty: string
  signals: FactSignal[]
  title: string
  tone: string
}) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <h3 className={H2}>{title}</h3>
      <ul className="m-0 flex list-none flex-col gap-1.5 p-0 text-[0.8125rem] leading-snug text-(--ui-text-secondary)">
        {signals.map(signal => (
          <li className="flex gap-2.5" key={signal.id}>
            <span className={cn('mt-[7px] size-1.5 shrink-0 rounded-full', tone)} />
            {COPY.research.facts.signals[signal.id](signal.value)}
          </li>
        ))}
        {!signals.length && <li className={MUTED}>{empty}</li>}
      </ul>
    </div>
  )
}

function About({ sheet }: { sheet: ResearchSheet }) {
  const copy = COPY.research.sheet
  const [open, setOpen] = useState(false)
  const about = sheet.profile?.profile ?? {}
  const description = String(about.long_description ?? about.description ?? '')

  return description ? (
    <div className={cn('border-t pt-3 text-[0.8125rem] leading-relaxed text-(--ui-text-secondary)', HAIRLINE)}>
      <p className={cn('m-0', !open && 'line-clamp-2')}>{description}</p>
      <button
        className="mt-1 cursor-pointer text-[0.75rem] text-(--ui-text-tertiary) hover:text-(--ui-text-primary)"
        onClick={() => setOpen(!open)}
        type="button"
      >
        {open ? copy.less : copy.more}
      </button>
    </div>
  ) : null
}

/** Years of daily bars the overview reads: the longest the service offers a backtest. */
const YEARS = 5

function Overview({ sheet }: { sheet: ResearchSheet }) {
  const copy = COPY.research
  const t = sheet.technicals

  // The service's own history, in the sheet's currency: Binance's dollars would disagree with the euros above.
  const { data: bars = NO_BARS } = useQuery({
    queryFn: async () => (await fetchBacktestPrices(sheet.symbol, sheet.kind, YEARS)).bars.map(barFromSeconds),
    queryKey: ['portfolio', 'research', 'history', sheet.kind, sheet.symbol],
    staleTime: 600_000
  })

  const risk = useMemo(() => dayRisk(bars), [bars])
  const { strengths, warnings } = useMemo(() => factSignals(sheet), [sheet])

  if (!t?.price) {
    return <Message>{sheet.error ? copy.sheet.noPrices(sheet.error) : copy.sheet.noHistory}</Message>
  }

  return (
    <div className={cn(CARD_PAD, 'flex flex-col gap-5')}>
      {bars.length > 1 && <PriceHistory bars={bars} />}
      <YearRange sheet={sheet} />
      <div className="grid gap-x-8 gap-y-4 @3xl/pf:grid-cols-2">
        <SignalList
          empty={copy.facts.noStrengths}
          signals={strengths}
          title={copy.facts.strengths}
          tone="bg-(--ui-green)"
        />
        <SignalList empty={copy.facts.noWarnings} signals={warnings} title={copy.facts.warnings} tone="bg-(--ui-red)" />
        <p className={cn('m-0 text-[0.71875rem] @3xl/pf:col-span-2', MUTED)}>{copy.facts.signalsNote}</p>
      </div>
      <div className="flex flex-col gap-2.5">
        <h3 className={H2}>{copy.risk.title}</h3>
        <div className={TILES}>
          <Tile hint={copy.risk.volatilityHint} label={copy.sheet.volatility} value={percent(t.volatility_pct ?? 0)} />
          <Tile
            hint={copy.risk.drawdownHint}
            label={copy.sheet.drawdown}
            tone={t.max_drawdown_pct}
            value={percent(t.max_drawdown_pct ?? 0, true)}
          />
          {risk && (
            <>
              <Tile hint={copy.risk.badHint} label={copy.risk.bad} tone={risk.bad} value={percent(risk.bad, true)} />
              <Tile
                hint={copy.risk.worstHint(percent(risk.best, true))}
                label={copy.risk.worst}
                tone={risk.worst}
                value={percent(risk.worst, true)}
              />
            </>
          )}
        </div>
      </div>
      <About sheet={sheet} />
    </div>
  )
}

function Facts({ sheet }: { sheet: ResearchSheet }) {
  const copy = COPY.research.facts
  const groups = useMemo(() => factGroups(sheet), [sheet])

  if (sheet.profile?.error) {
    return (
      <Message>
        {sheet.profile.error === 'restart' ? COPY.research.sheet.restart : COPY.research.sheet.noProfile}
      </Message>
    )
  }

  if (!groups.length) {
    return <Message>{copy.none}</Message>
  }

  return (
    <div className={cn(CARD_PAD, 'grid gap-x-8 gap-y-5 @3xl/pf:grid-cols-2')}>
      {groups.map(group => (
        <div className="flex min-w-0 flex-col gap-1.5" key={group.id}>
          <h3 className={H2}>{copy.groups[group.id]}</h3>
          <dl className="m-0 text-[0.78125rem]">
            {group.facts.map(fact => (
              <Tip key={fact.id} label={copy.metrics[fact.id].hint}>
                <div className={cn('flex items-baseline justify-between gap-3 border-t py-1.5', HAIRLINE)}>
                  <dt className="text-(--ui-text-secondary)">{copy.metrics[fact.id].label}</dt>
                  <dd className="m-0 font-medium tabular-nums text-(--ui-text-primary)">{fact.value}</dd>
                </div>
              </Tip>
            ))}
          </dl>
        </div>
      ))}
    </div>
  )
}

export function SheetCard({ picker, sheet }: { picker: ReactNode; sheet: ResearchSheet }) {
  const copy = COPY.research.views
  const [view, setView] = useState<SheetView>('overview')
  const { data: bars = NO_BARS } = useBars(sheet.kind, sheet.symbol, '1d', true)

  return (
    <section aria-label={sheet.symbol} className={cn(CARD, 'overflow-hidden')} data-portfolio-sheet={sheet.symbol}>
      <Head picker={picker} sheet={sheet} />
      <div className={cn('border-t py-2', HAIRLINE, INSET)}>
        <Segmented
          label={copy.label}
          onSelect={setView}
          options={VIEWS[sheet.kind].map(id => ({ id, text: copy[id] }))}
          value={view}
        />
      </div>
      {view === 'overview' ? (
        <Overview sheet={sheet} />
      ) : view === 'facts' ? (
        <Facts sheet={sheet} />
      ) : (
        <AnalysisView bars={bars} interval="1d" kind={sheet.kind} symbol={sheet.symbol} view={view} />
      )}
    </section>
  )
}
