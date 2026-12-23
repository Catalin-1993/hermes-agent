/**
 * Home's rhythm panel: the last 7, 14 or 30 days of finished work. Four numbers on top, then a bar per day with its
 * count written on it, the daily average as a dashed line, and on hover the day in full — what got done, what
 * failed, what ended stuck, and who finished what.
 */

import { cn, Loader, SegmentedControl, Tip, useQuery, useValue } from '@hermes/plugin-sdk'
import { type ReactNode, useState } from 'react'

import { $boardSlug, activitySpanKey, fetchActivitySpan, useKanbanScope } from './api'
import { HOME } from './home-copy'
import { type RhythmDay, rhythmDays, rhythmStats } from './home-model'
import { Dot, Panel, TipCard, TipRow } from './home-ui'
import type { KanbanActivity } from './types'
import { Avatar, useKanban, useNameOf } from './ui'

export type Span = '7' | '14' | '30'

export const SPANS: { id: Span; label: string }[] = (['7', '14', '30'] as const).map(id => ({
  id,
  label: HOME.rhythm.span(Number(id))
}))

const PARTS = [
  ['completed', 'var(--ui-green)'],
  ['failed', 'var(--ui-red)'],
  ['blocked', 'var(--kanban-gold)']
] as const

/** Bar area heights: the full page, and the project panel's short one. */
const PLOT = 104
const PLOT_COMPACT = 48

const dayOf = (iso: string) => new Date(`${iso}T12:00:00`)

const weekday = new Intl.DateTimeFormat(undefined, { weekday: 'narrow' })
const fullDay = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'long', weekday: 'long' })

function DayTip({ day }: { day: RhythmDay }) {
  const nameOf = useNameOf()
  const tip = HOME.rhythm.tip

  return (
    <TipCard title={fullDay.format(dayOf(day.date))}>
      <TipRow label={tip.done} lead={<Dot tone={PARTS[0][1]} />} value={day.completed} />
      {day.failed > 0 && <TipRow label={tip.failed} lead={<Dot tone={PARTS[1][1]} />} value={day.failed} />}
      {day.blocked > 0 && <TipRow label={tip.blocked} lead={<Dot tone={PARTS[2][1]} />} value={day.blocked} />}
      {day.agents.length > 0 && <span className="my-0.5 h-px bg-current opacity-20" />}
      {day.agents.map(agent => (
        <TipRow
          key={agent.name}
          label={nameOf(agent.name)}
          lead={<Avatar name={agent.name} size="1rem" />}
          value={agent.count}
        />
      ))}
    </TipCard>
  )
}

function Bars({ compact, days }: { compact: boolean; days: RhythmDay[] }) {
  const stats = rhythmStats(days)
  const peak = Math.max(1, ...days.map(day => day.total))
  const dense = days.length > 14
  const plot = compact ? PLOT_COMPACT : PLOT
  const average = (stats.average / peak) * plot

  return (
    <div className="flex flex-col gap-2">
      <div className="relative" style={{ height: plot + 16 }}>
        {stats.average > 0 && (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 z-[1] border-t border-dashed border-(--ui-text-quaternary)"
            style={{ bottom: average }}
          >
            {!compact && (
              <span className="absolute right-0 bottom-0.5 bg-(--ui-bg-elevated) pl-1.5 text-[0.625rem] text-(--ui-text-tertiary)">
                {HOME.rhythm.average(stats.average.toFixed(1))}
              </span>
            )}
          </div>
        )}
        <div className={cn('absolute inset-0 flex items-end', dense ? 'gap-[3px]' : 'gap-1.5')}>
          {days.map((day, index) => {
            const today = index === days.length - 1

            return (
              <Tip key={day.date} label={<DayTip day={day} />}>
                <div className="group/day flex h-full min-w-0 flex-1 cursor-help flex-col items-center justify-end gap-1">
                  {today && day.total > 0 && (
                    <span className="self-end rounded-md bg-(--ui-bg-quaternary) px-1.5 py-0.5 text-[0.625rem] font-semibold whitespace-nowrap text-foreground tabular-nums">
                      {HOME.rhythm.today(day.completed, day.total)}
                    </span>
                  )}
                  {!dense && !today && day.total > 0 && (
                    <span className="text-[0.625rem] font-medium text-(--ui-text-tertiary) tabular-nums">
                      {day.completed}
                      {day.total > day.completed && (
                        <span className="text-(--ui-text-quaternary)">+{day.total - day.completed}</span>
                      )}
                    </span>
                  )}
                  {day.total > 0 ? (
                    <div
                      className={cn(
                        'flex w-full max-w-8 flex-col-reverse overflow-hidden rounded-t-md rounded-b-[0.1875rem] transition-opacity',
                        today ? 'opacity-100' : 'opacity-55 group-hover/day:opacity-90'
                      )}
                      style={{ height: Math.max(4, (day.total / peak) * plot) }}
                    >
                      {PARTS.map(([key, tone]) =>
                        day[key] ? <span key={key} style={{ backgroundColor: tone, flexGrow: day[key] }} /> : null
                      )}
                    </div>
                  ) : (
                    <span className="h-1 w-full max-w-9 rounded-full bg-(--ui-bg-quaternary)" />
                  )}
                </div>
              </Tip>
            )
          })}
        </div>
      </div>
      <div
        className={cn('flex text-[0.625rem] text-(--ui-text-quaternary) tabular-nums', dense ? 'gap-[3px]' : 'gap-1.5')}
      >
        {days.map((day, index) => (
          <span className="min-w-0 flex-1 text-center" key={day.date}>
            {dense
              ? (days.length - 1 - index) % 5 === 0
                ? dayOf(day.date).getDate()
                : ''
              : weekday.format(dayOf(day.date))}
          </span>
        ))}
      </div>
    </div>
  )
}

/** The rhythm itself (numbers, bars, legend) for the span chosen by whoever holds the span control. `compact`
 *  is the project panel's look: one headline number with `tools` beside it, the rest in a line, shorter bars. */
export function RhythmBody({
  activity,
  compact = false,
  failed,
  span,
  tools
}: {
  activity?: KanbanActivity
  compact?: boolean
  failed: boolean
  span: Span
  tools?: ReactNode
}) {
  const k = useKanban()
  const scope = useKanbanScope()
  const slug = useValue($boardSlug)

  // 7 and 14 days come from the page's own 14-day history; 30 asks for its own.
  const month = useQuery({
    enabled: span === '30',
    queryFn: () => fetchActivitySpan(30),
    queryKey: activitySpanKey(scope, slug, 30),
    refetchInterval: 60_000
  })

  const source = span === '30' ? month.data : activity
  const days = source ? rhythmDays(source, Number(span)) : null
  const stats = days ? rhythmStats(days) : null

  const numbers = stats && [
    [String(stats.completed), HOME.rhythm.done, 'text-foreground'],
    [stats.rate === null ? '—' : `${stats.rate}%`, HOME.rhythm.rate, 'text-(--ui-green)'],
    [String(stats.failed), HOME.rhythm.failed, stats.failed ? 'text-(--ui-red)' : 'text-foreground'],
    [String(stats.blocked), HOME.rhythm.blocked, 'text-foreground']
  ]

  return (
    <>
      {compact && (
        <div className="flex items-end justify-between gap-2">
          <span className="flex min-w-0 items-baseline gap-1.5">
            <span className="text-[1.5rem] leading-none font-semibold tracking-[-0.03em] text-foreground tabular-nums">
              {stats ? stats.completed : '—'}
            </span>
            <span className="truncate text-[0.6875rem] text-(--ui-text-tertiary)">{HOME.rhythm.done}</span>
          </span>
          {tools}
        </div>
      )}
      {days && numbers ? (
        <>
          {compact ? (
            <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[0.6875rem] text-(--ui-text-tertiary)">
              {numbers.slice(1).map(([value, label, tone]) => (
                <span key={label}>
                  <span className={cn('font-semibold tabular-nums', tone)}>{value}</span> {label}
                </span>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-4 gap-3">
              {numbers.map(([value, label, tone]) => (
                <div className="flex min-w-0 flex-col gap-0.5" key={label}>
                  <span
                    className={cn('text-[1.125rem] leading-tight font-semibold tracking-[-0.02em] tabular-nums', tone)}
                  >
                    {value}
                  </span>
                  <span className="truncate text-[0.6875rem] text-(--ui-text-tertiary)">{label}</span>
                </div>
              ))}
            </div>
          )}
          <Bars compact={compact} days={days} />
          <div
            className={cn(
              'flex flex-wrap text-(--ui-text-tertiary)',
              compact ? 'gap-2.5 text-[0.625rem]' : 'gap-3.5 text-[0.6875rem]'
            )}
          >
            {PARTS.map(([key, tone]) => (
              <span className="inline-flex items-center gap-1.5" key={key}>
                <span className="size-1.5 rounded-full" style={{ backgroundColor: tone }} />
                {k.overview.outcomes[key]}
              </span>
            ))}
            {compact && stats && stats.average > 0 && (
              <span className="ml-auto tabular-nums">{HOME.rhythm.average(stats.average.toFixed(1))}</span>
            )}
          </div>
        </>
      ) : (
        <div className={cn('grid place-items-center', compact ? 'h-24' : 'h-44')}>
          {(span === '30' ? month.error : failed) ? (
            <span className="text-[0.75rem] text-(--ui-text-quaternary)">{k.overview.loadFailed}</span>
          ) : (
            <Loader type="lemniscate-bloom" />
          )}
        </div>
      )}
    </>
  )
}

export function RhythmPanel({ activity, failed }: { activity?: KanbanActivity; failed: boolean }) {
  const [span, setSpan] = useState<Span>('14')

  return (
    <Panel
      action={<SegmentedControl onChange={setSpan} options={SPANS} value={span} />}
      data-home-rhythm=""
      icon="pulse"
      title={HOME.rhythm.title}
    >
      <RhythmBody activity={activity} failed={failed} span={span} />
    </Panel>
  )
}
