/**
 * Home as it stands in the project panel beside the Lead chat. The headline answers (who works, what waits on you,
 * what got done, what it costs, the rules, the objective, the week) keep the full page's tiles; the lists under them
 * (what waits, the team, the latest work) are a line per row. Every block folds to its title bar and stays so.
 */

import { Button, cn, Codicon, useQuery, useValue } from '@hermes/plugin-sdk'
import type { ReactNode } from 'react'

import { $agentFile, $boardSlug, $boardView, activityKey, type BoardView, fetchActivity, useKanbanScope } from './api'
import { ObjectivePanel, openInInbox } from './home-blocks'
import { HOME } from './home-copy'
import { HomeKpis } from './home-kpis'
import { RhythmPanel } from './home-rhythm'
import { FoldButton } from './home-ui'
import { cardText } from './inbox'
import { KIND_META } from './inbox-card'
import type { InboxItem } from './inbox-model'
import { teamRows } from './overview-model'
import { PANEL } from './panel-copy'
import { FoldId, useFold } from './panel-fold'
import type { AgentControl, KanbanActivity, KanbanBoard } from './types'
import { ago, Avatar, type KanbanText, useKanban } from './ui'

const p = PANEL.home

const go = (view: BoardView) => () => $boardView.set(view)

const ROW =
  'flex w-full min-w-0 cursor-pointer items-center gap-2 rounded-md px-1.5 py-1 text-left transition-colors hover:bg-(--chrome-action-hover)'

/** A labelled group: a quiet heading (with a way into its page) over a hairline card. */
function Block({
  action,
  bare = false,
  children,
  count,
  title
}: {
  action?: { label: string; onClick: () => void }
  bare?: boolean
  children: ReactNode
  count?: number
  title: string
}) {
  const fold = useFold()
  const folded = fold?.folded ?? false

  return (
    <section className="flex flex-col gap-1.5">
      <header className="flex h-5 items-center gap-1.5 px-0.5">
        {fold && <FoldButton fold={fold} title={title} />}
        <h3 className="text-[0.6875rem] font-semibold tracking-[0.06em] text-(--ui-text-tertiary) uppercase">
          {title}
        </h3>
        {typeof count === 'number' && count > 0 && (
          <span className="rounded bg-(--kanban-gold)/15 px-1 text-[0.625rem] font-semibold text-(--kanban-gold) tabular-nums">
            {count}
          </span>
        )}
        {action && !folded && (
          <button
            className="ml-auto cursor-pointer text-[0.6875rem] text-(--ui-text-tertiary) hover:text-foreground"
            onClick={action.onClick}
            type="button"
          >
            {action.label}
          </button>
        )}
      </header>
      {!folded &&
        (bare ? (
          children
        ) : (
          <div className="rounded-lg border border-(--ui-stroke-tertiary) bg-(--ui-bg-elevated) p-1">{children}</div>
        ))}
    </section>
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

  const { data: activity, error } = useQuery({
    queryFn: fetchActivity,
    queryKey: activityKey(scope, slug),
    refetchInterval: 30_000
  })

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto" data-kanban-panel-home="">
      <div className="@container flex flex-col gap-3 px-3 pt-3 pb-4">
        <FoldId.Provider value="glance">
          <Block bare title={p.glance}>
            <HomeKpis activity={activity} agents={agents} board={board} items={items} />
          </Block>
        </FoldId.Provider>
        <FoldId.Provider value="objective">
          <ObjectivePanel />
        </FoldId.Provider>
        <FoldId.Provider value="waiting">
          <Waiting agents={agents} items={items} />
        </FoldId.Provider>
        <FoldId.Provider value="team">
          <Team board={board} />
        </FoldId.Provider>
        <FoldId.Provider value="rhythm">
          <RhythmPanel activity={activity} failed={Boolean(error)} />
        </FoldId.Provider>
        <FoldId.Provider value="recent">
          <Recent activity={activity} onOpen={onOpen} />
        </FoldId.Provider>
        {footer}
      </div>
    </div>
  )
}
