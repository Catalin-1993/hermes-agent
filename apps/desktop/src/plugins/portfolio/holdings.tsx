/** What the portfolio holds: how it divides, what moved, and every position. */

import { cn, Codicon } from '@hermes/plugin-sdk'
import { useState } from 'react'

import type { PortfolioDashboard, PortfolioPosition } from './api'
import { AssetIcon } from './asset-icon'
import { COPY } from './copy'
import { euro, percent, signedEuro, toneClass } from './format'
import { CASH_CLASS } from './plan-math'
import { BTN, CARD, CARD_PAD, CountPill, DISPLAY, FIGURE, H2, HAIRLINE, INSET, MUTED } from './ui'

/** The colour of each class, by its place in the allocation: the theme's own series colours, cash last and quiet. */
const CLASS_TOKENS = ['--ui-accent', '--ui-purple', '--ui-yellow', '--ui-orange', '--ui-cyan']

export function classColors(allocation: PortfolioDashboard['allocation']): Record<string, string> {
  let next = 0

  return Object.fromEntries(
    allocation.map(({ name }) => [
      name,
      name === CASH_CLASS ? 'var(--ui-text-tertiary)' : `var(${CLASS_TOKENS[next++ % CLASS_TOKENS.length]})`
    ])
  )
}

const share = (value: number) => `${new Intl.NumberFormat('ro-RO', { maximumFractionDigits: 1 }).format(value)}%`

const RADIUS = 70
const CIRCUMFERENCE = 2 * Math.PI * RADIUS
const GAP = 3

/** The donut: one arc per class, the total in the middle, and the legend beside it. */
export function Allocation({ allocation, total }: { allocation: PortfolioDashboard['allocation']; total: number }) {
  const copy = COPY.dashboard
  const colors = classColors(allocation)
  const sum = allocation.reduce((all, slice) => all + slice.value, 0) || 1
  let offset = 0

  return (
    <section className={cn(CARD, CARD_PAD, 'h-full gap-3')} data-portfolio-allocation="">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className={H2}>{copy.allocationTitle}</h2>
        <span className={cn('text-[0.78125rem]', MUTED)}>{copy.allocationCount(allocation.length)}</span>
      </div>
      <div className="flex flex-wrap items-center gap-5">
        <div className="relative size-36 shrink-0">
          <svg
            aria-label={`${copy.allocationTitle}: ${allocation.map(slice => `${slice.name} ${share((slice.value / sum) * 100)}`).join(', ')}`}
            height="144"
            role="img"
            viewBox="0 0 176 176"
            width="144"
          >
            <g fill="none" strokeWidth="14" transform="rotate(-90 88 88)">
              {allocation.map(slice => {
                const length = (slice.value / sum) * CIRCUMFERENCE
                const start = offset
                offset += length

                return (
                  <circle
                    cx="88"
                    cy="88"
                    key={slice.name}
                    r={RADIUS}
                    stroke={colors[slice.name]}
                    strokeDasharray={`${Math.max(length - GAP, 0.5)} ${CIRCUMFERENCE}`}
                    strokeDashoffset={-start}
                  />
                )
              })}
            </g>
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-0.5">
            <span className={cn(DISPLAY, 'text-[1.0625rem] leading-none tabular-nums text-(--ui-text-primary)')}>
              {euro(total, 0)}
            </span>
            <span className={cn('text-xs', MUTED)}>{copy.allocationTotal}</span>
          </div>
        </div>
        <ul className="m-0 flex min-w-48 flex-1 list-none flex-col p-0">
          {allocation.map(slice => (
            <li className={cn('flex items-center gap-3 border-b py-[9px] last:border-b-0', HAIRLINE)} key={slice.name}>
              <span className="size-[9px] shrink-0 rounded-[3px]" style={{ background: colors[slice.name] }} />
              <span className="flex-1 text-(--ui-text-secondary)">{slice.name}</span>
              <span className="font-medium tabular-nums text-(--ui-text-primary)">
                {share((slice.value / sum) * 100)}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

interface Highlight {
  label: string
  name: string
  tone?: number
  value: string
  worth: number
}

function Tile({ label, name, tone, value, worth }: Highlight) {
  return (
    <div className={cn(FIGURE, 'gap-1.5')}>
      <span className={cn('text-[0.75rem]', MUTED)}>{label}</span>
      <div className="flex items-baseline justify-between gap-2">
        <span
          className={cn(
            'text-[1.125rem] font-medium tabular-nums',
            tone === undefined ? 'text-(--ui-text-primary)' : toneClass(tone)
          )}
        >
          {value}
        </span>
        <span className={cn('text-[0.75rem] tabular-nums', MUTED)}>{euro(worth, 0)}</span>
      </div>
      <span className="truncate text-[0.78125rem] text-(--ui-text-secondary)">{name}</span>
    </div>
  )
}

const TOP = 3

/** What moved, only where something did, then how concentrated the portfolio is: four figures at most. */
function highlightsOf(positions: PortfolioPosition[]): Highlight[] {
  const copy = COPY.highlights

  const by = (pick: (position: PortfolioPosition) => number) =>
    positions.reduce((best, next) => (pick(next) > pick(best) ? next : best))

  const best = by(position => position.pnl_pct)
  const worst = by(position => -position.pnl_pct)
  const today = by(position => position.day_change_pct)
  const top = [...positions].sort((a, b) => b.weight - a.weight).slice(0, TOP)

  const moved = (label: string, position: PortfolioPosition, change: number) => ({
    label,
    name: position.name,
    tone: change,
    value: percent(change, true),
    worth: position.value
  })

  return [
    ...(best.pnl_pct > 0 ? [moved(copy.best, best, best.pnl_pct)] : []),
    ...(worst.pnl_pct < 0 ? [moved(copy.worst, worst, worst.pnl_pct)] : []),
    ...(today.day_change_pct > 0 ? [moved(copy.today, today, today.day_change_pct)] : []),
    { label: copy.largest, name: top[0].name, value: percent(top[0].weight), worth: top[0].value },
    {
      label: copy.top(top.length),
      name: top.map(position => position.symbol).join(' · '),
      value: percent(top.reduce((sum, position) => sum + position.weight, 0)),
      worth: top.reduce((sum, position) => sum + position.value, 0)
    }
  ].slice(0, 4)
}

export function Highlights({ positions }: { positions: PortfolioPosition[] }) {
  const copy = COPY.highlights

  if (!positions.length) {
    return null
  }

  return (
    <section className={cn(CARD, CARD_PAD, 'h-full gap-3')} data-portfolio-highlights="">
      <h2 className={H2}>{copy.title}</h2>
      {/* Four across when the card has room, two by two otherwise — never three and an orphan. */}
      <div className="@container">
        <div className="grid grid-cols-2 gap-x-6 gap-y-4 @2xl:grid-cols-4">
          {highlightsOf(positions).map(highlight => (
            <Tile key={highlight.label} {...highlight} />
          ))}
        </div>
      </div>
    </section>
  )
}

function Change({ pct, value }: { pct: number; value: number }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className={toneClass(value)}>{percent(pct, true)}</span>
      <span className={cn('text-xs', MUTED)}>{signedEuro(value)}</span>
    </div>
  )
}

const VISIBLE = 6
const CELL = 'px-2.5 py-2 text-right align-middle whitespace-nowrap tabular-nums @3xl:px-3'
const HEAD = 'px-2.5 py-1.5 text-right text-[0.6875rem] font-medium whitespace-nowrap @3xl:px-3'
/** The first and last column meet the card's inset. */
const FIRST = 'pl-3 text-left @2xl/pf:pl-4'
const LAST = 'pr-3 @2xl/pf:pr-4'
/** Price and today's move are read in the row's other figures too: they step out first when the table is narrow. */
const SECONDARY = 'hidden @3xl:table-cell'

export function PositionsTable({
  allocation,
  positions
}: {
  allocation: PortfolioDashboard['allocation']
  positions: PortfolioPosition[]
}) {
  const copy = COPY.positions
  const [all, setAll] = useState(false)
  const colors = classColors(allocation)
  const shown = all ? positions : positions.slice(0, VISIBLE)

  return (
    <section className={cn(CARD, '@container overflow-hidden')} data-portfolio-positions="">
      <div className={cn(INSET, 'flex flex-wrap items-center justify-between gap-3 pt-3 pb-3')}>
        <div className="flex items-center gap-2.5">
          <h2 className={H2}>{copy.title}</h2>
          <CountPill>{positions.length}</CountPill>
        </div>
        <span className={cn('text-[0.78125rem]', MUTED)}>{copy.sorted}</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[26rem] border-collapse text-[0.8125rem]">
          <thead>
            <tr className={cn('border-b text-(--ui-text-tertiary)', HAIRLINE)}>
              <th className={cn(HEAD, FIRST)} scope="col">
                {copy.asset}
              </th>
              <th className={cn(HEAD, SECONDARY)} scope="col">
                {copy.price}
              </th>
              <th className={cn(HEAD, SECONDARY)} scope="col">
                {copy.today}
              </th>
              <th className={HEAD} scope="col">
                {copy.value}
              </th>
              <th className={cn(HEAD, 'hidden @xl:table-cell')} scope="col">
                {copy.weight}
              </th>
              <th className={cn(HEAD, LAST)} scope="col">
                {copy.return}
              </th>
            </tr>
          </thead>
          <tbody>
            {shown.map(position => (
              <tr
                className={cn('border-b transition-colors last:border-b-0 hover:bg-(--card-well)', HAIRLINE)}
                key={position.symbol}
              >
                <td className={cn(CELL, FIRST)}>
                  <div className="flex items-center gap-3">
                    <AssetIcon
                      kind={position.class === 'Cripto' ? 'crypto' : 'stocks'}
                      size={26}
                      symbol={position.symbol}
                    />
                    <div className="flex max-w-80 min-w-0 flex-col gap-0.5 whitespace-normal">
                      <span className="truncate font-medium text-(--ui-text-primary)">{position.name}</span>
                      <span className={cn('text-xs', MUTED)}>
                        {position.symbol} · {position.class}
                      </span>
                    </div>
                  </div>
                </td>
                <td className={cn(CELL, SECONDARY, 'text-(--ui-text-primary)')}>
                  {euro(position.price, position.price < 10 ? 4 : 2)}
                  {position.source === 'jurnal' && (
                    <span
                      className="ml-1.5 rounded-full bg-(--card-well) px-1.5 py-px text-[0.625rem] text-(--ui-text-tertiary)"
                      title={copy.journalPriceTip}
                    >
                      {copy.journalPrice}
                    </span>
                  )}
                </td>
                <td className={cn(CELL, SECONDARY)}>
                  <Change pct={position.day_change_pct} value={position.day_change} />
                </td>
                <td className={CELL}>
                  <div className="flex flex-col gap-0.5">
                    <span className="font-medium text-(--ui-text-primary)">{euro(position.value, 2)}</span>
                    <span className={cn('text-xs', MUTED)}>
                      {position.quantity.toLocaleString('ro-RO', { maximumFractionDigits: 6 })} {position.symbol}
                    </span>
                  </div>
                </td>
                <td className={cn(CELL, 'hidden @xl:table-cell')}>
                  <div className="flex items-center justify-end gap-2.5">
                    <span>{percent(position.weight)}</span>
                    <span className="block h-1 w-16 overflow-hidden rounded bg-(--card-well)">
                      <span
                        className="block h-full"
                        style={{
                          background: colors[position.class] ?? 'var(--ui-text-tertiary)',
                          width: `${Math.min(100, position.weight)}%`
                        }}
                      />
                    </span>
                  </div>
                </td>
                <td className={cn(CELL, LAST)}>
                  <Change pct={position.pnl_pct} value={position.pnl} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {positions.length > VISIBLE && (
        <div className={cn(INSET, 'flex justify-center pt-3.5 pb-4')}>
          <button className={BTN} onClick={() => setAll(current => !current)} type="button">
            {all ? copy.showFewer : copy.showAll(positions.length)}
            <Codicon name={all ? 'chevron-up' : 'chevron-down'} size="0.8125rem" />
          </button>
        </div>
      )}
    </section>
  )
}
