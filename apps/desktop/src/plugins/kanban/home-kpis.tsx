/**
 * Home's five numbers in one strip: who works now, what waits on you (by kind), what got done this week against
 * the last, the month's spend against the limits, and the approval rules. Every bar explains its parts on hover;
 * the spend and the rules lead into the pages behind them.
 */

import { cn, Codicon, profileColor } from '@hermes/plugin-sdk'
import type { ReactNode } from 'react'

import { $boardView } from './api'
import { HOME } from './home-copy'
import { compareWeeks, kindCounts, oldestSince, summarizeBudget } from './home-model'
import { Dot, Segments, Sparkline, TipCard, TipRow } from './home-ui'
import { KIND_META } from './inbox-card'
import type { InboxItem } from './inbox-model'
import { agentsAtWork } from './overview-model'
import { usePanelMode } from './panel-mode'
import { useRules } from './team-queries'
import { type AgentControl, columnMeta, type KanbanActivity, type KanbanBoard } from './types'
import { AgentName, ago, Avatar, usd, useKanban } from './ui'

const RUNNING = columnMeta('running').tone

function Cell({
  adornment,
  children,
  highlight = false,
  label,
  onClick,
  short,
  tone,
  value,
  ...rest
}: {
  adornment?: ReactNode
  children?: ReactNode
  /** The card that asks for you: framed and washed in the accent. */
  highlight?: boolean
  label: string
  onClick?: () => void
  /** The name on the small tile beside the chat, where the full one would break onto more lines. */
  short?: string
  tone: string
  value: ReactNode
  [data: `data-${string}`]: string
}) {
  const panel = usePanelMode()

  // Beside the chat: a small tile like the board's lanes, the name over the number; the rest reads on hover.
  const body = panel ? (
    <>
      <span className="flex min-w-0 items-center gap-1.5 text-[0.6875rem] text-(--ui-text-secondary)" title={label}>
        <Dot tone={tone} />
        <span className="truncate">{short ?? label}</span>
      </span>
      <span
        className={cn(
          'mt-auto text-[1.0625rem] font-semibold tabular-nums',
          highlight ? 'text-(--kanban-gold-ink)' : 'text-foreground'
        )}
      >
        {value}
      </span>
    </>
  ) : (
    <>
      <span className="flex items-center gap-1.5 text-[0.6875rem] font-medium text-(--ui-text-tertiary)">
        <Dot tone={tone} />
        {label}
        {onClick && <Codicon className="ml-auto opacity-60" name="arrow-right" size="0.75rem" />}
      </span>
      <span className="flex min-h-6 items-end justify-between gap-2">
        <span className="text-[1.375rem] leading-none font-semibold tracking-[-0.02em] text-foreground tabular-nums">
          {value}
        </span>
        {adornment}
      </span>
      <span className="mt-auto flex flex-col gap-1.5 text-[0.6875rem] text-(--ui-text-quaternary)">{children}</span>
    </>
  )

  const cell = panel
    ? cn('flex min-w-0 flex-col gap-1 rounded-lg px-2 py-2 text-left', highlight && 'bg-(--kanban-gold)/[0.07]')
    : cn(
        'kanban-kpi flex min-w-0 flex-col gap-2 rounded-xl border px-3.5 py-3 text-left',
        highlight
          ? 'kanban-kpi-asks border-(--kanban-gold)/45 bg-(--kanban-gold)/[0.07]'
          : 'border-(--ui-stroke-tertiary) bg-(--ui-bg-elevated)'
      )

  return onClick ? (
    <button
      className={cn(cell, 'cursor-pointer transition-colors hover:bg-(--chrome-action-hover)')}
      onClick={onClick}
      type="button"
      {...rest}
    >
      {body}
    </button>
  ) : (
    <div className={cell} {...rest}>
      {body}
    </div>
  )
}

function Working({ board }: { board: KanbanBoard }) {
  const k = useKanban()
  const running = board.columns.find(column => column.name === 'running')?.tasks ?? []
  const names = [...new Set(running.flatMap(task => (task.assignee ? [task.assignee] : [])))]

  return (
    <Cell
      adornment={
        names.length > 0 && (
          <span className="flex -space-x-1.5 pb-0.5">
            {names.slice(0, 4).map(name => (
              <span className="rounded-full ring-2 ring-(--ui-bg-elevated)" key={name}>
                <Avatar name={name} size="1.5rem" />
              </span>
            ))}
          </span>
        )
      }
      label={HOME.kpi.working}
      short={HOME.kpi.workingShort}
      tone={RUNNING}
      value={agentsAtWork(board)}
    >
      {k.overview.tasksInProgress(running.length)}
    </Cell>
  )
}

function Waiting({ items }: { items: InboxItem[] }) {
  const k = useKanban()
  const counts = kindCounts(items)
  const oldest = ago(oldestSince(items))

  return (
    <Cell
      adornment={
        oldest && <span className="pb-0.5 text-[0.6875rem] text-(--ui-text-tertiary)">{HOME.kpi.oldest(oldest)}</span>
      }
      highlight={items.length > 0}
      label={HOME.kpi.waiting}
      tone={items.length ? 'var(--kanban-gold)' : 'var(--ui-text-quaternary)'}
      value={items.length}
    >
      <Segments
        parts={counts.map(({ count, kind }) => ({
          key: kind,
          tip: `${count} · ${k.inbox.kinds[kind]}`,
          tone: KIND_META[kind].tone,
          value: count
        }))}
      />
      <span className="truncate">
        {counts.length
          ? counts.map(({ count, kind }) => HOME.kpi.kindCount(count, kind)).join(' · ')
          : HOME.kpi.waitingNone}
      </span>
    </Cell>
  )
}

function Week({ activity }: { activity?: KanbanActivity }) {
  const week = activity ? compareWeeks(activity.days) : null
  const up = (week?.change ?? 0) >= 0

  return (
    <Cell
      adornment={week && <Sparkline tone="var(--ui-accent)" values={week.days} />}
      label={HOME.kpi.week}
      tone="var(--ui-accent)"
      value={week ? week.now : '—'}
    >
      {week && (
        <span>
          {week.change !== null && (
            <span className={cn('mr-1 font-semibold', up ? 'text-(--ui-green)' : 'text-(--ui-red)')}>
              {up ? '↑' : '↓'} {Math.abs(week.change)}%
            </span>
          )}
          {HOME.kpi.weekHint(week.change, week.last)}
        </span>
      )}
    </Cell>
  )
}

function agentState(agent: AgentControl) {
  const tip = HOME.kpi.budgetTip

  return agent.paused ? (agent.pause_reason === 'budget' ? tip.pausedBudget : tip.paused) : tip.working
}

function Budget({ agents }: { agents: AgentControl[] }) {
  const summary = summarizeBudget(agents, new Date())
  const tip = HOME.kpi.budgetTip

  return (
    <Cell
      adornment={
        <span className="pb-0.5 text-[0.6875rem] text-(--ui-text-tertiary)">
          {summary.budget ? HOME.kpi.budgetOf(usd(summary.budget)) : HOME.kpi.budgetNoLimit}
        </span>
      }
      data-home-budget=""
      label={HOME.kpi.budget}
      onClick={() => $boardView.set('agents')}
      short={HOME.kpi.budgetShort}
      tone={columnMeta('ready').tone}
      value={usd(summary.spend)}
    >
      <Segments
        parts={summary.agents.map(agent => ({
          key: agent.profile,
          tip: (
            <TipCard title={<AgentName profile={agent.profile} />}>
              <TipRow label={tip.spent} value={usd(agent.month_spend_usd ?? 0)} />
              <TipRow label={tip.limit} value={agent.monthly_budget_usd ? usd(agent.monthly_budget_usd) : tip.none} />
              <TipRow label={tip.state} value={agentState(agent)} />
            </TipCard>
          ),
          tone: profileColor(agent.profile) ?? 'var(--ui-text-tertiary)',
          value: Math.max(agent.month_spend_usd ?? 0, 0.01)
        }))}
      />
      <span className="truncate">
        {summary.pace === null ? HOME.kpi.budgetEarly : HOME.kpi.budgetPace(usd(summary.pace))}
      </span>
    </Cell>
  )
}

function Rules() {
  const { data } = useRules()
  const on = data?.rules.filter(rule => rule.enabled).length ?? 0
  const held = Object.keys(data?.holds ?? {}).length

  return (
    <Cell
      adornment={
        held > 0 && (
          <span className="inline-flex items-center gap-1 pb-0.5 text-[0.6875rem] font-medium text-(--ui-yellow)">
            <Codicon name="shield" size="0.75rem" />
            {held}
          </span>
        )
      }
      data-overview-rules=""
      label={HOME.kpi.rules}
      onClick={() => $boardView.set('rules')}
      tone="var(--ui-purple)"
      value={
        <>
          {data ? on : '—'}
          <span className="ml-1.5 text-[0.8125rem] font-medium tracking-normal text-(--ui-text-tertiary)">
            {HOME.kpi.rulesOn}
          </span>
        </>
      }
    >
      <span className="truncate">{held ? HOME.kpi.rulesHolding(held) : HOME.kpi.rulesHint}</span>
    </Cell>
  )
}

export function HomeKpis({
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
  const panel = usePanelMode()

  return (
    // The row follows the page's own width (the app's sidebars can take half of a wide window).
    <div className="@container">
      <div
        className={cn(
          'grid',
          // Beside the chat: the board's own tile grid.
          panel ? 'grid-cols-2 gap-1 @[22rem]:grid-cols-4' : 'gap-3 @lg:grid-cols-2 @2xl:grid-cols-3 @4xl:grid-cols-5'
        )}
        data-home-kpis=""
      >
        <Working board={board} />
        <Waiting items={items} />
        {/* Beside the chat the week reads in the team's rhythm, one block down. */}
        {!panel && <Week activity={activity} />}
        <Budget agents={agents} />
        <Rules />
      </div>
    </div>
  )
}
