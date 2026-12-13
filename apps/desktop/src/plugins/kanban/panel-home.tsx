/**
 * Home as it stands in the project panel beside the Lead chat: the same answers as the full page (who works, what
 * waits on you, what got done, what it costs, the objective, the team, the week, the latest work), each in a line
 * or two so the whole project reads in one glance at panel width. Everything leads into its page in the panel.
 */

import { Button, cn, Codicon, Tip, useQuery, useValue } from '@hermes/plugin-sdk'
import type { ReactNode } from 'react'

import { $agentFile, $boardSlug, $boardView, activityKey, type BoardView, fetchActivity, useKanbanScope } from './api'
import { ProgressRing } from './goals-view'
import { openInInbox } from './home-blocks'
import { HOME } from './home-copy'
import { compareWeeks, rhythmDays, rhythmStats, summarizeBudget } from './home-model'
import { cardText } from './inbox'
import { KIND_META } from './inbox-card'
import type { InboxItem } from './inbox-model'
import { agentsAtWork, teamRows } from './overview-model'
import { PANEL } from './panel-copy'
import { primaryGoal } from './project-model'
import { useGoals } from './team-queries'
import type { AgentControl, KanbanActivity, KanbanBoard } from './types'
import { ago, Avatar, type KanbanText, usd, useKanban } from './ui'

const p = PANEL.home

const go = (view: BoardView) => () => $boardView.set(view)

const ROW =
  'flex w-full min-w-0 cursor-pointer items-center gap-2 rounded-md px-1.5 py-1 text-left transition-colors hover:bg-(--chrome-action-hover)'

/** A labelled group: a quiet heading (with a way into its page) over a hairline card. */
function Block({
  action,
  children,
  count,
  title
}: {
  action?: { label: string; onClick: () => void }
  children: ReactNode
  count?: number
  title: string
}) {
  return (
    <section className="flex flex-col gap-1.5">
      <header className="flex h-5 items-center gap-1.5 px-0.5">
        <h3 className="text-[0.6875rem] font-semibold tracking-[0.06em] text-(--ui-text-tertiary) uppercase">
          {title}
        </h3>
        {typeof count === 'number' && count > 0 && (
          <span className="rounded bg-(--kanban-gold)/15 px-1 text-[0.625rem] font-semibold text-(--kanban-gold) tabular-nums">
            {count}
          </span>
        )}
        {action && (
          <button
            className="ml-auto cursor-pointer text-[0.6875rem] text-(--ui-text-tertiary) hover:text-foreground"
            onClick={action.onClick}
            type="button"
          >
            {action.label}
          </button>
        )}
      </header>
      <div className="rounded-lg border border-(--ui-stroke-tertiary) bg-(--ui-bg-elevated) p-1">{children}</div>
    </section>
  )
}

function Stat({
  highlight,
  hint,
  label,
  onClick,
  value
}: {
  highlight?: boolean
  hint?: string
  label: string
  onClick: () => void
  value: ReactNode
}) {
  return (
    <Tip label={hint ?? label}>
      <button
        className={cn(
          'flex min-w-0 cursor-pointer flex-col gap-0.5 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-(--chrome-action-hover)',
          highlight && 'bg-(--kanban-gold)/[0.08]'
        )}
        onClick={onClick}
        type="button"
      >
        <span
          className={cn(
            'truncate text-[1.0625rem] leading-tight font-semibold tabular-nums',
            highlight ? 'text-(--kanban-gold)' : 'text-foreground'
          )}
        >
          {value}
        </span>
        <span className="truncate text-[0.6875rem] text-(--ui-text-tertiary)">{label}</span>
      </button>
    </Tip>
  )
}

function Numbers({
  activity,
  agents,
  board,
  items
}: {
  activity?: KanbanActivity
  agents: AgentControl[]
  board: KanbanBoard
  items: InboxItem[]
}) {
  const week = activity ? compareWeeks(activity.days) : null
  const budget = summarizeBudget(agents, new Date())

  return (
    <div
      className="grid grid-cols-2 gap-0.5 rounded-lg border border-(--ui-stroke-tertiary) bg-(--ui-bg-elevated) p-1 @xs:grid-cols-4"
      data-panel-numbers=""
    >
      <Stat label={p.working} onClick={go('board')} value={agentsAtWork(board)} />
      <Stat highlight={items.length > 0} label={p.waiting} onClick={() => openInInbox(null)} value={items.length} />
      <Stat
        hint={week ? HOME.kpi.weekHint(week.change, week.last) : undefined}
        label={p.done}
        onClick={go('journal')}
        value={week ? week.now : '—'}
      />
      <Stat
        hint={budget.budget ? HOME.kpi.budgetOf(usd(budget.budget)) : HOME.kpi.budgetNoLimit}
        label={p.spend}
        onClick={go('agents')}
        value={usd(budget.spend)}
      />
    </div>
  )
}

function Objective() {
  const { data } = useGoals()
  const goal = primaryGoal(data?.goals ?? [])

  if (!goal) {
    return null
  }

  return (
    <button
      className="flex w-full min-w-0 cursor-pointer items-center gap-2.5 rounded-lg border border-(--ui-stroke-tertiary) bg-(--ui-bg-elevated) px-2.5 py-2 text-left transition-colors hover:bg-(--chrome-action-hover)"
      data-panel-objective=""
      onClick={go('goals')}
      type="button"
    >
      <ProgressRing goal={goal} size={30} tone="var(--kanban-gold)" />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-[0.625rem] font-semibold tracking-[0.06em] text-(--ui-text-tertiary) uppercase">
          {HOME.objective.title}
        </span>
        <span className="truncate text-[0.8125rem] font-medium text-foreground">{goal.title}</span>
      </span>
      <span className="shrink-0 text-[0.6875rem] text-(--ui-text-tertiary) tabular-nums">
        {goal.total ? `${goal.done}/${goal.total}` : ''}
      </span>
    </button>
  )
}

const WAITING_ROWS = 3

function Waiting({ agents, items }: { agents: AgentControl[]; items: InboxItem[] }) {
  const k = useKanban()

  if (!items.length) {
    return null
  }

  return (
    <Block
      action={{ label: HOME.waiting.all, onClick: () => openInInbox(null) }}
      count={items.length}
      title={p.waiting}
    >
      <ul className="flex flex-col">
        {items.slice(0, WAITING_ROWS).map(item => {
          const { title } = cardText(
            item,
            k,
            agents.find(agent => agent.profile === item.agent)
          )

          return (
            <li key={item.id}>
              <div className="flex min-w-0 items-center gap-2 px-1.5 py-1">
                <span
                  className="size-1.5 shrink-0 rounded-full"
                  style={{ backgroundColor: KIND_META[item.kind].tone }}
                />
                <span className="min-w-0 flex-1 truncate text-[0.8125rem] text-foreground">{title}</span>
                <Button onClick={() => openInInbox(item.task?.id ?? null)} size="xs" variant="secondary">
                  {HOME.waiting.act[item.kind]}
                </Button>
              </div>
            </li>
          )
        })}
        {items.length > WAITING_ROWS && (
          <li>
            <button
              className={cn(ROW, 'text-[0.75rem] text-(--ui-text-tertiary)')}
              onClick={() => openInInbox(null)}
              type="button"
            >
              {HOME.waiting.more(items.length - WAITING_ROWS)}
            </button>
          </li>
        )}
      </ul>
    </Block>
  )
}

const TEAM_ROWS = 4

function Team({ board }: { board: KanbanBoard }) {
  const rows = teamRows(board)
  const running = board.columns.find(column => column.name === 'running')?.tasks ?? []

  if (!rows.length) {
    return null
  }

  const doing = (name: string, blocked: number) =>
    running.find(task => task.assignee === name)?.title || (blocked ? HOME.team.stuck : HOME.team.free)

  return (
    <Block action={{ label: p.all, onClick: go('agents') }} title={HOME.team.title}>
      <ul className="flex flex-col">
        {rows.slice(0, TEAM_ROWS).map(row => (
          <li key={row.name}>
            <button className={ROW} onClick={() => $agentFile.set(row.name)} type="button">
              <Avatar name={row.name} size="1.25rem" />
              <span className="w-[38%] shrink-0 truncate text-[0.8125rem] font-medium text-foreground">{row.name}</span>
              <span
                className={cn(
                  'min-w-0 flex-1 truncate text-[0.75rem]',
                  !row.running && row.blocked ? 'text-(--ui-red)' : 'text-(--ui-text-tertiary)'
                )}
              >
                {doing(row.name, row.blocked)}
              </span>
              <span className="shrink-0 text-[0.6875rem] text-(--ui-text-quaternary) tabular-nums">{row.done}</span>
            </button>
          </li>
        ))}
        {rows.length > TEAM_ROWS && (
          <li>
            <button
              className={cn(ROW, 'text-[0.75rem] text-(--ui-text-tertiary)')}
              onClick={go('agents')}
              type="button"
            >
              {HOME.waiting.more(rows.length - TEAM_ROWS)}
            </button>
          </li>
        )}
      </ul>
    </Block>
  )
}

const weekday = new Intl.DateTimeFormat(undefined, { weekday: 'narrow' })

/** The last seven days of finished work as seven small bars, with the week's total and average beside them. */
function Rhythm({ activity }: { activity?: KanbanActivity }) {
  if (!activity) {
    return null
  }

  const days = rhythmDays(activity, 7)
  const stats = rhythmStats(days)
  const peak = Math.max(1, ...days.map(day => day.total))

  return (
    <Block title={p.week}>
      <div className="flex items-end gap-3 px-1.5 py-1">
        <div className="flex h-9 flex-1 items-end gap-1">
          {days.map((day, index) => (
            <Tip key={day.date} label={`${day.date} · ${day.completed} ${HOME.rhythm.done}`}>
              <span className="flex flex-1 flex-col items-center gap-0.5">
                <span
                  className={cn(
                    'w-full rounded-sm',
                    day.total ? 'bg-(--ui-green)/70' : 'bg-(--ui-stroke-tertiary)',
                    index === days.length - 1 && 'bg-(--kanban-gold)'
                  )}
                  style={{ height: Math.max(2, (day.total / peak) * 24) }}
                />
                <span className="text-[0.5625rem] text-(--ui-text-quaternary)">
                  {weekday.format(new Date(`${day.date}T12:00:00`))}
                </span>
              </span>
            </Tip>
          ))}
        </div>
        <span className="flex shrink-0 flex-col items-end text-[0.6875rem] leading-tight text-(--ui-text-tertiary) tabular-nums">
          <span className="text-[0.8125rem] font-semibold text-foreground">{stats.completed}</span>
          {HOME.rhythm.average(stats.average.toFixed(1))}
        </span>
      </div>
    </Block>
  )
}

const RECENT_ROWS = 4

function Recent({ activity, onOpen }: { activity?: KanbanActivity; onOpen: (id: string) => void }) {
  const k = useKanban()
  const events = activity?.events ?? []
  const verb = (kind: string) => k.overview.feed[kind as keyof KanbanText['overview']['feed']] ?? kind

  if (!events.length) {
    return null
  }

  return (
    <Block action={{ label: HOME.journal.title, onClick: go('journal') }} title={HOME.recent.title}>
      <ul className="flex flex-col">
        {events.slice(0, RECENT_ROWS).map(event => (
          <li key={event.id}>
            <button className={ROW} onClick={() => onOpen(event.task_id)} type="button">
              {event.actor ? (
                <Avatar name={event.actor} size="1rem" />
              ) : (
                <Codicon className="shrink-0 text-(--ui-text-tertiary)" name="pulse" size="0.8rem" />
              )}
              <span className="min-w-0 flex-1 truncate text-[0.75rem] text-(--ui-text-tertiary)">
                {verb(event.kind)} <span className="text-(--ui-text-secondary)">{event.task_title}</span>
              </span>
              <span className="shrink-0 text-[0.625rem] text-(--ui-text-quaternary)">{ago(event.created_at)}</span>
            </button>
          </li>
        ))}
      </ul>
    </Block>
  )
}

export function PanelHome({
  agents,
  board,
  footer,
  items,
  onOpen
}: {
  agents: AgentControl[]
  board: KanbanBoard
  footer: ReactNode
  items: InboxItem[]
  onOpen: (id: string) => void
}) {
  const scope = useKanbanScope()
  const slug = useValue($boardSlug)

  const { data: activity } = useQuery({
    queryFn: fetchActivity,
    queryKey: activityKey(scope, slug),
    refetchInterval: 30_000
  })

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto" data-kanban-panel-home="">
      <div className="@container flex flex-col gap-3 px-3 pt-3 pb-4">
        <Numbers activity={activity} agents={agents} board={board} items={items} />
        <Objective />
        <Waiting agents={agents} items={items} />
        <Team board={board} />
        <Rhythm activity={activity} />
        <Recent activity={activity} onOpen={onOpen} />
        {footer}
      </div>
    </div>
  )
}
