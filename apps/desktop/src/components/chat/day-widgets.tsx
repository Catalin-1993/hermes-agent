/** Brain (Pro Mode): the dashboard's instruments — the time, how far the day has come, what is live. */

import { type ReactNode, useEffect, useState } from 'react'
import { useNavigate } from 'react-router'

import { SessionStatusDot } from '@/app/chat/session-status-dot'
import { openSessionFromPicker } from '@/app/open-session'
import { CRON_ROUTE } from '@/app/routes'
import { routineTitle } from '@/app/routines/routine-model'
import { formatMoment } from '@/app/routines/routine-schedule'
import { Codicon } from '@/components/ui/codicon'
import { RowButton } from '@/components/ui/row-button'
import { type Translations, useI18n } from '@/i18n'
import { sessionTitle } from '@/lib/chat-runtime'
import { fmtClock, MINUTE } from '@/lib/time'
import { cn } from '@/lib/utils'
import { type DayTask, PRIORITY_COUNT } from '@/store/day-plan'
import { type SessionDotState, sessionStatusBucket, type SessionStatusBucket } from '@/store/session-dot-state'

import { useLiveOverview } from './use-live-overview'

/** Rows the live list shows before it counts the rest: it is a glance, the sidebar is the list. */
const LIVE_ROWS = 3

/** The time, told again at each minute's turn. Its own component, so nothing else repaints with it. */
export function DayClock({ date }: { date: number }) {
  const { locale } = useI18n()
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const timer = window.setTimeout(() => setNow(Date.now()), MINUTE - (Date.now() % MINUTE))

    return () => window.clearTimeout(timer)
  }, [now])

  return (
    <div className="text-right" data-slot="day-clock">
      <time className="block text-[1.4375rem] leading-none font-light tracking-[-0.03em] text-(--ui-text-primary) tabular-nums">
        {/* The machine's own 12 or 24 hour clock; "AM" is set small beside it. */}
        {fmtClock.formatToParts(now).map((part, index) =>
          part.type === 'dayPeriod' ? (
            <span className="text-sm tracking-normal text-(--ui-text-tertiary)" key={index}>
              {part.value}
            </span>
          ) : (
            part.value
          )
        )}
      </time>
      <p className="mt-1 text-xs whitespace-nowrap text-(--ui-text-tertiary) first-letter:uppercase">
        {new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', weekday: 'long' }).format(date)}
      </p>
    </div>
  )
}

const RING = { radius: 16, size: 37, stroke: 3 }
const RING_LENGTH = 2 * Math.PI * RING.radius

/** The whole day's list as a ring, with the three priorities told apart beside it. */
export function DayProgress({ tasks }: { tasks: DayTask[] }) {
  const { t } = useI18n()
  const copy = t.dayDashboard
  const priorities = tasks.slice(0, PRIORITY_COUNT)
  const done = tasks.filter(task => task.done).length
  const prioritiesDone = priorities.filter(task => task.done).length
  const share = tasks.length === 0 ? 0 : done / tasks.length

  return (
    <div className="flex items-center gap-3" data-slot="day-progress">
      <span className="relative grid shrink-0 place-items-center" style={{ height: RING.size, width: RING.size }}>
        <svg aria-hidden className="absolute inset-0 -rotate-90" viewBox={`0 0 ${RING.size} ${RING.size}`}>
          <circle
            className="stroke-(--ui-stroke-secondary)"
            cx={RING.size / 2}
            cy={RING.size / 2}
            fill="none"
            r={RING.radius}
            strokeWidth={RING.stroke}
          />
          <circle
            className={cn(
              'stroke-(--ui-accent) transition-[stroke-dashoffset] duration-500 ease-out',
              done === 0 && 'opacity-0'
            )}
            cx={RING.size / 2}
            cy={RING.size / 2}
            fill="none"
            r={RING.radius}
            strokeDasharray={RING_LENGTH}
            strokeDashoffset={RING_LENGTH * (1 - share)}
            strokeLinecap="round"
            strokeWidth={RING.stroke}
          />
        </svg>
        <span aria-hidden className="text-[0.625rem] font-medium text-(--ui-text-secondary) tabular-nums">
          {Math.round(share * 100)}%
        </span>
      </span>
      <div aria-live="polite" className="min-w-0">
        {/* An empty day has no count of its own yet, only the three places to fill. */}
        {tasks.length > 0 && (
          <p className="mb-0.5 text-[0.8125rem] leading-4 text-(--ui-text-primary)">
            {copy.progress(done, tasks.length)}
          </p>
        )}
        <p className="text-xs text-(--ui-text-tertiary)">
          {priorities.length === PRIORITY_COUNT && prioritiesDone === PRIORITY_COUNT
            ? copy.allDone
            : copy.priorities(prioritiesDone, PRIORITY_COUNT)}
        </p>
      </div>
    </div>
  )
}

function statusLabel(state: SessionDotState, row: Translations['sidebar']['row']): string {
  const bucket = sessionStatusBucket(state)

  if (bucket === 'needs-input') {
    return row.statusNeedsYou
  }

  return bucket === 'working' ? row.statusWorking : row.finishedUnread
}

/** One figure of the overview: how many chats are in that state, in ink only when there is one. */
function LiveFigure({ label, tone, value }: { label: string; tone?: string; value: number }) {
  return (
    <div className="flex min-w-0 flex-col-reverse justify-end gap-1">
      <dt className="truncate text-[0.6875rem] text-(--ui-text-tertiary)">{label}</dt>
      <dd
        className={cn(
          'font-display text-[1.4375rem] leading-none italic transition-colors duration-200',
          value === 0 ? 'text-(--ui-text-quaternary)' : (tone ?? 'text-(--ui-text-primary)')
        )}
      >
        {value}
      </dd>
    </div>
  )
}

interface LiveRowProps {
  detail: string
  mark: ReactNode
  onClick: () => void
  title: string
}

/** A stop on the line: its mark sits on the rail, and the rail runs on to the next. */
function LiveRow({ detail, mark, onClick, title }: LiveRowProps) {
  return (
    <li className="group/live relative">
      <span
        aria-hidden
        className="absolute top-5 -bottom-1 left-[0.46875rem] w-px bg-(--ui-stroke-secondary) group-last/live:hidden"
      />
      <RowButton
        className="relative flex w-full cursor-pointer items-start gap-3 rounded-lg py-1.5 pr-2 text-left transition-colors duration-100 hover:bg-(--ui-row-hover-background) hover:transition-none"
        onClick={onClick}
      >
        <span className="grid h-5 w-4 shrink-0 place-items-center">{mark}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[0.8125rem] leading-5 text-(--ui-text-primary)">{title}</span>
          <span className="block truncate text-xs leading-4 text-(--ui-text-tertiary)">{detail}</span>
        </span>
      </RowButton>
    </li>
  )
}

/** What is happening without you: three figures, then a line of stops — the chats waiting or at work, and the next
 *  scheduled job at its end. A stop opens its place. */
export function DayLive({ className }: { className?: string }) {
  const { locale, t } = useI18n()
  const copy = t.dayDashboard
  const states = t.sidebar.filter
  const navigate = useNavigate()
  const { chats, next } = useLiveOverview()
  const shown = chats.slice(0, LIVE_ROWS)
  const count = (bucket: SessionStatusBucket) => chats.filter(chat => sessionStatusBucket(chat.state) === bucket).length

  return (
    <section aria-labelledby="day-live-title" className={cn('min-w-0 pt-4', className)} data-slot="day-live">
      <h2 className="text-xs font-medium text-(--ui-text-tertiary)" id="day-live-title">
        {copy.live}
      </h2>
      <dl className="mt-2.5 mb-3 grid grid-cols-[repeat(3,auto)] justify-between gap-2.5 border-b border-(--ui-stroke-tertiary) pb-3">
        <LiveFigure label={states.needsInput} tone="text-ds-warning" value={count('needs-input')} />
        <LiveFigure label={states.working} tone="text-(--ui-accent)" value={count('working')} />
        <LiveFigure label={states.unread} value={count('unread')} />
      </dl>
      {shown.length === 0 && <p className="pb-2 text-[0.8125rem] leading-5 text-(--ui-text-secondary)">{copy.quiet}</p>}
      <ol>
        {shown.map(({ session, state }) => (
          <LiveRow
            detail={statusLabel(state, t.sidebar.row)}
            key={session.id}
            mark={<SessionStatusDot session={session} storedSessionId={session.id} />}
            onClick={() => openSessionFromPicker(session.id, navigate)}
            title={sessionTitle(session)}
          />
        ))}
        {next && (
          <LiveRow
            detail={`${copy.next} · ${formatMoment(next.next_run_at!, locale)}`}
            mark={<Codicon className="text-(--ui-text-tertiary)" name="watch" size="0.8125rem" />}
            onClick={() => navigate(CRON_ROUTE)}
            title={routineTitle(next)}
          />
        )}
      </ol>
      {chats.length > LIVE_ROWS && (
        <p className="pt-1 pl-7 text-xs text-(--ui-text-tertiary)">{copy.more(chats.length - LIVE_ROWS)}</p>
      )}
    </section>
  )
}
