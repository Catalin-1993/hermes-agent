/**
 * Home's rhythm panel: the last 7, 14 or 30 days of finished work. Four numbers on top, then a bar per day with its
 * count written on it, the daily average as a dashed line, and on hover the day in full — what got done, what
 * failed, what ended stuck, and who finished what.
 */

import { cn, Loader, SegmentedControl, Tip, useQuery, useValue } from '@hermes/plugin-sdk'
import { useState } from 'react'

import { $boardSlug, activitySpanKey, fetchActivitySpan, useKanbanScope } from './api'
import { HOME } from './home-copy'
import { type RhythmDay, rhythmDays, rhythmStats } from './home-model'
import { Dot, Panel, TipCard, TipRow } from './home-ui'
import type { KanbanActivity } from './types'
import { Avatar, useKanban } from './ui'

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

const PLOT = 104

const dayOf = (iso: string) => new Date(`${iso}T12:00:00`)

const weekday = new Intl.DateTimeFormat(undefined, { weekday: 'narrow' })
const fullDay = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'long', weekday: 'long' })

function DayTip({ day }: { day: RhythmDay }) {
  const tip = HOME.rhythm.tip

  return (
    <TipCard title={fullDay.format(dayOf(day.date))}>
      <TipRow label={tip.done} lead={<Dot tone={PARTS[0][1]} />} value={day.completed} />
      {day.failed > 0 && <TipRow label={tip.failed} lead={<Dot tone={PARTS[1][1]} />} value={day.failed} />}
      {day.blocked > 0 && <TipRow label={tip.blocked} lead={<Dot tone={PARTS[2][1]} />} value={day.blocked} />}
      {day.agents.length > 0 && <span className="my-0.5 h-px bg-(--ui-stroke-tertiary)" />}
      {day.agents.map(agent => (
        <TipRow
          key={agent.name}
          label={agent.name}
          lead={<Avatar name={agent.name} size="1rem" />}
          value={agent.count}
        />
      ))}
    </TipCard>
  )
}

function Bars({ days }: { days: RhythmDay[] }) {
  const stats = rhythmStats(days)
  const peak = Math.max(1, ...days.map(day => day.total))
  const dense = days.length > 14
  const average = (stats.average / peak) * PLOT

  return (
    <div className="flex flex-col gap-2">
      <div className="relative" style={{ height: PLOT + 16 }}>
        {stats.average > 0 && (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 z-[1] border-t border-dashed border-(--ui-text-quaternary)"
            style={{ bottom: average }}
          >
            <span className="absolute right-0 bottom-0.5 bg-(--ui-bg-elevated) pl-1.5 text-[0.625rem] text-(--ui-text-tertiary)">
              {HOME.rhythm.average(stats.average.toFixed(1))}
            </span>
          </div>
        )}
        <div className={cn('absolute inset-0 flex items-end', dense ? 'gap-[3px]' : 'gap-1.5')}>
          {days.map((day, index) => {
            const today = index === days.length - 1

            return (
              <Tip key={day.date} label={<DayTip day={day} />}>
                <div className="group/day flex h-full min-w-0 flex-1 cursor-help flex-col items-center justify-end gap-1">
                  {today && day.total > 0 && (
                    <span className="rounded-md bg-(--ui-bg-quaternary) px-1.5 py-0.5 text-[0.625rem] font-semibold whitespace-nowrap text-foreground tabular-nums">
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
                      style={{ height: Math.max(4, (day.total / peak) * PLOT) }}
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

/** The rhythm itself (numbers, bars, legend) for the span chosen by whoever holds the span control. */
export function RhythmBody({ activity, failed, span }: { activity?: KanbanActivity; failed: boolean; span: Span }) {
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
      {days && numbers ? (
        <>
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
          <Bars days={days} />
          <div className="flex flex-wrap gap-3.5 text-[0.6875rem] text-(--ui-text-tertiary)">
            {PARTS.map(([key, tone]) => (
              <span className="inline-flex items-center gap-1.5" key={key}>
                <span className="size-1.5 rounded-full" style={{ backgroundColor: tone }} />
                {k.overview.outcomes[key]}
              </span>
            ))}
          </div>
        </>
      ) : (
        <div className="grid h-44 place-items-center">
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
