/** The Backtesting page's result (numbers, chart, trades) and past runs; the settings are in `backtest-settings.tsx`. */

import { cn, Codicon, ConfirmDialog } from '@hermes/plugin-sdk'
import { useState } from 'react'

import type { BacktestExecution, BacktestRecord, BacktestStats, BacktestSummary, ExitReason } from './api'
import { BacktestChart, type BacktestView } from './backtest-chart'
import { MonthsTable, StatsTables } from './backtest-details'
import { DEFAULT_EXECUTION, EXECUTION_FIELDS } from './backtest-strategies'
import { COPY } from './copy'
import { dateLabel, percent, quotePrice, toneClass } from './format'
import { Segmented } from './segmented'
import { CARD, CARD_PAD, CardHead, CountPill, MUTED } from './ui'

/** What the service noticed about a run, in words; an unknown note (a newer service) is left out. */
const NOTES: Record<string, string> = {
  periods_too_long: COPY.backtest.execution.periodsTooLong,
  risk_without_stop: COPY.backtest.execution.riskWithoutStop
}

const EXIT_REASONS: ExitReason[] = ['signal', 'stop_loss', 'take_profit', 'trailing']

const decimal = (value: number) => String(value).replace('.', ',')

/** What differs from the plain strategy, in words: "stop-loss 5% · trailing 10% · bare săptămânale". */
export function executionSummary(execution: BacktestExecution = DEFAULT_EXECUTION): string {
  const copy = COPY.backtest.execution

  const parts = EXECUTION_FIELDS.filter(field => execution[field.name] !== DEFAULT_EXECUTION[field.name]).map(field =>
    copy.parts[field.name](decimal(execution[field.name]))
  )

  return copy.summary(execution.timeframe === '1w' ? [...parts, copy.parts.weekly] : parts)
}

const day = (seconds: number) =>
  new Intl.DateTimeFormat('ro-RO', { day: 'numeric', month: 'short', timeZone: 'UTC', year: 'numeric' }).format(
    new Date(seconds * 1000)
  )

function Figure({ hint, label, text, tone }: { hint?: string; label: string; text: string; tone?: number }) {
  return (
    <div className="min-w-0">
      <div className="text-[0.75rem] text-(--ui-text-tertiary)">{label}</div>
      <div
        className={cn(
          'mt-0.5 text-[1.125rem] font-semibold tracking-[-0.01em] tabular-nums',
          tone === undefined ? 'text-(--ui-text-primary)' : toneClass(tone)
        )}
      >
        {text}
      </div>
      {hint && <div className="mt-0.5 text-[0.6875rem] text-(--ui-text-tertiary)">{hint}</div>}
    </div>
  )
}

function Figures({ result, benchmark }: { benchmark: BacktestStats; result: BacktestStats }) {
  const copy = COPY.backtest.figures
  const signedPct = (value: number) => percent(value, true)

  return (
    <div className="grid grid-cols-2 gap-x-6 gap-y-4 @3xl/pf:grid-cols-4">
      <Figure
        hint={copy.vs(signedPct(benchmark.total_return_pct))}
        label={copy.total}
        text={signedPct(result.total_return_pct)}
        tone={result.total_return_pct}
      />
      <Figure
        hint={copy.vs(signedPct(benchmark.cagr_pct))}
        label={copy.cagr}
        text={signedPct(result.cagr_pct)}
        tone={result.cagr_pct}
      />
      <Figure
        hint={copy.vs(signedPct(benchmark.max_drawdown_pct))}
        label={copy.drawdown}
        text={signedPct(result.max_drawdown_pct)}
        tone={result.max_drawdown_pct}
      />
      <Figure hint={copy.winners(percent(result.win_rate_pct))} label={copy.trades} text={String(result.trades)} />
    </div>
  )
}

/** How the trades ended, shown only once a protective order closed at least one. */
function ExitsLine({ exits }: { exits?: Record<ExitReason, number> }) {
  const reasons = COPY.backtest.trades.reasons

  if (!exits || EXIT_REASONS.every(reason => reason === 'signal' || !exits[reason])) {
    return null
  }

  return (
    <p className="m-0 text-[0.75rem] text-(--ui-text-secondary)">
      <span className="text-(--ui-text-tertiary)">{COPY.backtest.figures.exits}: </span>
      {EXIT_REASONS.filter(reason => exits[reason])
        .map(reason => `${exits[reason]} ${reasons[reason]}`)
        .join(' · ')}
    </p>
  )
}

function TradesTable({ record }: { record: BacktestRecord }) {
  const copy = COPY.backtest.trades
  const trades = [...record.result.trades].reverse()

  if (!trades.length) {
    return <p className="text-[0.8125rem] text-(--ui-text-tertiary)">{copy.none}</p>
  }

  return (
    <div className="-mx-2 max-h-80 overflow-auto">
      <table className="w-full min-w-[38rem] border-collapse text-[0.8125rem]">
        <thead className="sticky top-0 bg-(--card-surface)">
          <tr className="text-[0.75rem] text-(--ui-text-tertiary)">
            <th className="px-2 py-1.5 text-left font-medium">{copy.entry}</th>
            <th className="px-2 py-1.5 text-left font-medium">{copy.exit}</th>
            <th className="px-2 py-1.5 text-left font-medium">{copy.reason}</th>
            <th className="px-2 py-1.5 text-right font-medium">{copy.prices}</th>
            <th className="px-2 py-1.5 text-right font-medium">{copy.result}</th>
          </tr>
        </thead>
        <tbody>
          {trades.map(trade => (
            <tr className="border-t border-(--card-well-stroke)" key={trade.entry_ts}>
              <td className="px-2 py-2 text-(--ui-text-primary)">{day(trade.entry_ts)}</td>
              <td className="px-2 py-2 text-(--ui-text-secondary)">
                {trade.exit_ts === null ? copy.open : day(trade.exit_ts)}
              </td>
              <td className="px-2 py-2 text-(--ui-text-tertiary)">
                {trade.exit_reason ? copy.reasons[trade.exit_reason] : '—'}
              </td>
              <td className="px-2 py-2 text-right tabular-nums text-(--ui-text-secondary)">
                {quotePrice(trade.entry_price)} → {trade.exit_price === null ? '…' : quotePrice(trade.exit_price)}
              </td>
              <td
                className={cn(
                  'px-2 py-2 text-right tabular-nums',
                  trade.pnl_pct === null ? 'text-(--ui-text-tertiary)' : toneClass(trade.pnl_pct)
                )}
              >
                {trade.pnl_pct === null ? '—' : percent(trade.pnl_pct, true)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

type Detail = 'months' | 'stats' | 'trades'

/** Under this many closed trades a result says more about luck than about the rule. */
const ENOUGH_TRADES = 30

/** What to keep in mind about the run: what the service noticed, and too few trades to judge by. */
function RunNotes({ record }: { record: BacktestRecord }) {
  const { trades } = record.result.stats
  const few = record.request.strategy !== 'buy_hold' && trades > 0 && trades < ENOUGH_TRADES

  const notes = [
    ...(record.notes ?? []).filter(note => note in NOTES).map(note => NOTES[note]),
    ...(few ? [COPY.backtest.result.fewTrades(trades)] : [])
  ]

  return notes.map(note => (
    <p className="m-0 text-[0.75rem] leading-relaxed text-(--ui-text-secondary)" key={note}>
      {note}
    </p>
  ))
}

export function ResultCard({ record }: { record: BacktestRecord }) {
  const copy = COPY.backtest.result
  const [view, setView] = useState<BacktestView>('equity')
  const [detail, setDetail] = useState<Detail>('stats')
  const { request } = record
  const first = record.result.curve[0]?.[0]
  const last = record.result.curve.at(-1)?.[0]

  return (
    <section className={cn(CARD, CARD_PAD, 'gap-4')} data-portfolio-backtest-result={record.id}>
      <CardHead
        large
        subtitle={
          <>
            {first && last ? copy.span(day(first), day(last)) : ''} ·{' '}
            {copy.money(request.capital, request.currency, request.fee_pct)} · {executionSummary(record.execution)}
          </>
        }
        title={`${request.symbol} · ${COPY.backtest.strategies[request.strategy].name}`}
      >
        <Segmented
          label={copy.view}
          onSelect={setView}
          options={(['equity', 'drawdown', 'price'] as const).map(id => ({ id, text: copy.views[id] }))}
          value={view}
        />
      </CardHead>
      <Figures benchmark={record.benchmark.stats} result={record.result.stats} />
      <RunNotes record={record} />
      <BacktestChart record={record} view={view} />
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Segmented
            label={copy.detail}
            onSelect={setDetail}
            options={(['stats', 'months', 'trades'] as const).map(id => ({ id, text: copy.details[id] }))}
            value={detail}
          />
          <ExitsLine exits={record.result.stats.exits} />
        </div>
        {detail === 'stats' && <StatsTables record={record} />}
        {detail === 'months' && <MonthsTable record={record} />}
        {detail === 'trades' && <TradesTable record={record} />}
      </div>
      <p className="m-0 text-[0.6875rem] leading-relaxed text-(--ui-text-tertiary)">{copy.footer}</p>
    </section>
  )
}

export function RunsCard({
  onDelete,
  onOpen,
  open,
  runs
}: {
  onDelete: (id: string) => void
  onOpen: (id: string) => void
  open: null | string
  runs: BacktestSummary[]
}) {
  const copy = COPY.backtest.runs
  const [deleting, setDeleting] = useState<BacktestSummary | null>(null)

  return (
    <section className={cn(CARD, CARD_PAD, 'gap-2')} data-portfolio-backtest-runs="">
      <CardHead title={copy.title}>
        <CountPill>{runs.length}</CountPill>
      </CardHead>
      {runs.length ? (
        // The latest runs in view, the older ones a scroll away: the open result stays near its row.
        <ul className="-mx-2 flex max-h-72 list-none flex-col overflow-y-auto p-0">
          {runs.map(run => (
            <li className="group relative" key={run.id}>
              <button
                aria-pressed={run.id === open}
                className={cn(
                  'grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_5rem_5rem] items-center gap-4 rounded-lg py-2 pr-11 pl-2 text-left transition-colors hover:bg-(--card-well)',
                  run.id === open && 'bg-(--card-well)'
                )}
                onClick={() => onOpen(run.id)}
                type="button"
              >
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="truncate text-[0.8125rem] font-medium text-(--ui-text-primary)">
                    {run.request.symbol} ·{' '}
                    {COPY.backtest.strategies[run.request.strategy]?.name ?? run.request.strategy}
                  </span>
                  <span className={cn('text-[0.71875rem] tabular-nums', MUTED)}>
                    {copy.meta(run.request.years, dateLabel(run.created.slice(0, 10)))}
                  </span>
                </span>
                {(
                  [
                    ['strategy', run.return_pct],
                    ['benchmark', run.benchmark_pct]
                  ] as const
                ).map(([id, value]) => (
                  <span className="flex flex-col items-end gap-0.5" key={id}>
                    <span className={cn('text-[0.71875rem]', MUTED)}>{copy[id]}</span>
                    <span className={cn('text-[0.8125rem] font-medium tabular-nums', toneClass(value ?? 0))}>
                      {value === null ? '—' : percent(value, true)}
                    </span>
                  </span>
                ))}
              </button>
              <button
                aria-label={copy.delete(run.request.symbol)}
                className="absolute top-1/2 right-2 grid size-7 -translate-y-1/2 cursor-pointer place-items-center rounded-lg text-(--ui-text-tertiary) opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 hover:bg-(--card-well) hover:text-(--ui-red)"
                onClick={() => setDeleting(run)}
                type="button"
              >
                <Codicon name="trash" size="0.8125rem" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className={cn('m-0 text-[0.8125rem] leading-relaxed', MUTED)}>{copy.none}</p>
      )}
      {deleting && (
        <ConfirmDialog
          cancelLabel={COPY.lists.cancel}
          confirmLabel={copy.deleteConfirm}
          description={copy.deleteDescription}
          destructive
          onClose={() => setDeleting(null)}
          onConfirm={() => {
            onDelete(deleting.id)
            setDeleting(null)
          }}
          open
          title={copy.deleteTitle(
            `${deleting.request.symbol} · ${COPY.backtest.strategies[deleting.request.strategy]?.name ?? ''}`
          )}
        />
      )}
    </section>
  )
}
