/**
 * Home as it stands in the project panel beside the Lead chat. The headline answers (who works, what waits on you,
 * what it costs, the rules) keep the full page's tiles; then the board's four lanes in brief, the objective, what waits on you, the team with its
 * rhythm one switch away, and the latest work. Every block's title stands above its card and folds it away.
 */

import { Button, cn, Codicon, host, SegmentedControl, Tip, useQuery, useValue } from '@hermes/plugin-sdk'
import { type ReactNode, useState } from 'react'

import { $agentFile, $boardSlug, $boardView, activityKey, type BoardView, fetchActivity, useKanbanScope } from './api'
import { GoalEditor } from './goals-view'
import { ObjectiveBody, openInInbox } from './home-blocks'
import { HOME } from './home-copy'
import { HomeKpis } from './home-kpis'
import { activityRuns } from './home-model'
import { RhythmBody, type Span, SPANS } from './home-rhythm'
import { FoldButton } from './home-ui'
import { cardText } from './inbox'
import { KIND_META } from './inbox-card'
import type { InboxItem } from './inbox-model'
import { teamRows } from './overview-model'
import { PANEL } from './panel-copy'
import { FoldId, useFold } from './panel-fold'
import { STAGE_COPY, STAGE_TONE } from './stage-copy'
import { stageColumns } from './stage-model'
import type { AgentControl, KanbanActivity, KanbanBoard } from './types'
import { ago, Avatar, type KanbanText, useKanban } from './ui'

const p = PANEL.home

const go = (view: BoardView) => () => $boardView.set(view)

/** The whole project in the main window, on the board's four lanes. */
export function openFullBoard() {
  $boardView.set('board')
  host.navigate('/kanban-board')
}

/** The board in brief: its four lanes with their cards counted; any of them opens the board in the main window. */
function BoardBlock({ board }: { board: KanbanBoard }) {
  return (
    <Block action={{ label: p.openBoard, onClick: openFullBoard }} title={p.board}>
      <div className="grid grid-cols-2 gap-1 @[22rem]:grid-cols-4" data-kanban-board-brief="">
        {stageColumns(board.columns).map(({ name, tasks }) => (
          <button
            className="flex min-w-0 cursor-pointer flex-col gap-1 rounded-lg px-2 py-2 text-left transition-colors hover:bg-(--chrome-action-hover)"
            key={name}
            onClick={openFullBoard}
            title={p.boardHint}
            type="button"
          >
            <span className="flex min-w-0 items-center gap-1.5 text-[0.6875rem] text-(--ui-text-secondary)">
              <span className="size-1.5 shrink-0 rounded-full" style={{ backgroundColor: STAGE_TONE[name] }} />
              <span className="truncate">{STAGE_COPY[name].label}</span>
            </span>
            <span className="text-[1.0625rem] font-semibold text-foreground tabular-nums">
              {tasks.filter(task => task.status !== 'archived').length}
            </span>
          </button>
        ))}
      </div>
    </Block>
  )
}

const ROW =
  'flex w-full min-w-0 cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-(--chrome-action-hover)'

/** A list line inside a card: the hairlines between lines do the separating, so it only tints on hover. */
const LINE =
  'flex w-full min-w-0 cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-left transition-colors hover:bg-(--chrome-action-hover)'

const MORE = cn(ROW, 'justify-center text-[0.75rem] text-(--ui-text-tertiary) hover:text-foreground')

/** A labelled group: its title (with the fold, and a way into its page) above the card it names. */
export function Block({
  action,
  bare = false,
  children,
  count,
  padded = false,
  title,
  tools
}: {
  action?: { label: string; onClick: () => void }
  bare?: boolean
  children: ReactNode
  count?: number
  padded?: boolean
  title: string
  tools?: ReactNode
}) {
  const fold = useFold()
  const folded = fold?.folded ?? false

  return (
    <section className="flex flex-col gap-1.5">
      <header className="flex h-6 items-center gap-1.5 px-0.5">
        {fold && <FoldButton fold={fold} title={title} />}
        <h3 className="text-[0.6875rem] font-semibold tracking-[0.06em] text-(--ui-text-tertiary) uppercase">
          {title}
        </h3>
        {typeof count === 'number' && count > 0 && (
          <span className="rounded bg-(--kanban-gold)/15 px-1 text-[0.625rem] font-semibold text-(--kanban-gold) tabular-nums">
            {count}
          </span>
        )}
        {!folded && (
          <span className="ml-auto flex items-center gap-1">
            {tools}
            {action && (
              <button
                className="cursor-pointer rounded px-1 text-[0.6875rem] text-(--ui-text-tertiary) hover:text-foreground"
                onClick={action.onClick}
                type="button"
              >
                {action.label}
              </button>
            )}
          </span>
        )}
      </header>
      {!folded &&
        (bare ? (
          children
        ) : (
          <div
            className={cn(
              'flex flex-col rounded-xl border border-(--ui-stroke-tertiary) bg-(--ui-bg-elevated)',
              padded ? 'gap-3 px-3.5 py-3' : 'p-1'
            )}
          >
            {children}
          </div>
        ))}
    </section>
  )
}

/** The objective under its own title, with a quiet way to add another goal right here. */
function Objective() {
  const [adding, setAdding] = useState(false)
  const k = useKanban()

  return (
    <>
      <Block
        action={{ label: HOME.objective.all, onClick: go('goals') }}
        padded
        title={HOME.objective.title}
        tools={
          <Tip label={p.addGoal}>
            <button
              aria-label={p.addGoal}
              className="grid size-5 cursor-pointer place-items-center rounded text-(--ui-text-tertiary) transition-colors hover:bg-(--chrome-action-hover) hover:text-foreground"
              onClick={() => setAdding(true)}
              type="button"
            >
              <Codicon name="add" size="0.75rem" />
            </button>
          </Tip>
        }
      >
        <ObjectiveBody />
      </Block>
      {adding && <GoalEditor k={k} onClose={() => setAdding(false)} />}
    </>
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
            <button className={MORE} onClick={() => openInInbox(null)} type="button">
              {HOME.waiting.more(items.length - WAITING_ROWS)}
            </button>
          </li>
        )}
      </ul>
    </Block>
  )
}

const TEAM_ROWS = 5

type TeamFace = 'members' | 'rhythm'

const FACES: { id: TeamFace; label: string }[] = [
  { id: 'rhythm', label: p.rhythm },
  { id: 'members', label: p.members }
]

function Members({ board }: { board: KanbanBoard }) {
  const rows = teamRows(board)
  const running = board.columns.find(column => column.name === 'running')?.tasks ?? []

  const doing = (name: string, blocked: number) =>
    running.find(task => task.assignee === name)?.title || (blocked ? HOME.team.stuck : HOME.team.free)

  return (
    <ul className="flex flex-col divide-y divide-(--ui-stroke-tertiary)">
      {rows.slice(0, TEAM_ROWS).map(row => (
        <li key={row.name}>
          <button className={LINE} onClick={() => $agentFile.set(row.name)} type="button">
            <span className="relative shrink-0">
              <Avatar name={row.name} size="1.75rem" />
              <span
                className={cn(
                  'absolute -right-px -bottom-px size-2 rounded-full ring-2 ring-(--ui-bg-elevated)',
                  row.running ? 'bg-(--ui-blue)' : row.blocked ? 'bg-(--ui-red)' : 'bg-(--ui-green)'
                )}
              />
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-[0.8125rem] font-medium text-foreground">{row.name}</span>
              <span className="truncate text-[0.6875rem] text-(--ui-text-tertiary)">
                {doing(row.name, row.blocked)}
              </span>
            </span>
            <span className="shrink-0 text-[0.6875rem] text-(--ui-text-tertiary) tabular-nums">
              {HOME.team.doneCount(row.done)}
            </span>
          </button>
        </li>
      ))}
      {rows.length > TEAM_ROWS && (
        <li>
          <button className={MORE} onClick={go('agents')} type="button">
            {HOME.waiting.more(rows.length - TEAM_ROWS)}
          </button>
        </li>
      )}
    </ul>
  )
}

/** The team and its rhythm in one card: who is on the project, or how the last days went, one switch apart. */
function Team({ activity, board, failed }: { activity?: KanbanActivity; board: KanbanBoard; failed: boolean }) {
  const [face, setFace] = useState<TeamFace>('rhythm')
  const [span, setSpan] = useState<Span>('14')

  if (!teamRows(board).length) {
    return null
  }

  return (
    <Block
      action={face === 'members' ? { label: p.all, onClick: go('agents') } : undefined}
      padded={face === 'rhythm'}
      title={HOME.team.title}
      tools={<SegmentedControl onChange={setFace} options={FACES} value={face} />}
    >
      {face === 'members' ? (
        <Members board={board} />
      ) : (
        <RhythmBody
          activity={activity}
          compact
          failed={failed}
          span={span}
          tools={
            <SegmentedControl
              className="shrink-0 whitespace-nowrap [&_button]:px-1.5"
              onChange={setSpan}
              options={SPANS}
              value={span}
            />
          }
        />
      )}
    </Block>
  )
}

const RECENT_ROWS = 6

/** The latest work: who did what and when, then the card they did it to, once per run of events on it. */
function Recent({ activity, onOpen }: { activity?: KanbanActivity; onOpen: (id: string) => void }) {
  const k = useKanban()
  const events = activity?.events ?? []
  const verb = (kind: string) => k.overview.feed[kind as keyof KanbanText['overview']['feed']] ?? kind

  if (!events.length) {
    return null
  }

  return (
    <Block action={{ label: HOME.journal.title, onClick: go('journal') }} title={HOME.recent.title}>
      <ul className="flex flex-col divide-y divide-(--ui-stroke-tertiary)">
        {activityRuns(events.slice(0, RECENT_ROWS)).map(run => (
          <li key={run[0].id}>
            <button
              className={cn(LINE, 'flex-col items-stretch gap-1')}
              onClick={() => onOpen(run[0].task_id)}
              type="button"
            >
              {run.map(event => (
                <span className="flex min-w-0 items-center gap-2 text-[0.6875rem]" key={event.id}>
                  {event.actor ? (
                    <Avatar name={event.actor} size="1.125rem" />
                  ) : (
                    <span className="grid size-[1.125rem] shrink-0 place-items-center rounded-full bg-(--ui-bg-quaternary) text-(--ui-text-tertiary)">
                      <Codicon name="pulse" size="0.625rem" />
                    </span>
                  )}
                  <span className="min-w-0 truncate text-(--ui-text-tertiary)">
                    {event.actor && <span className="font-medium text-(--ui-text-secondary)">{event.actor} </span>}
                    {verb(event.kind)}
                  </span>
                  <span className="ml-auto shrink-0 text-(--ui-text-quaternary)">{ago(event.created_at)}</span>
                </span>
              ))}
              <span className="truncate pl-[1.625rem] text-[0.8125rem] text-foreground">{run[0].task_title}</span>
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
          <Block title={p.glance}>
            <HomeKpis activity={activity} agents={agents} board={board} items={items} />
          </Block>
        </FoldId.Provider>
        <FoldId.Provider value="board">
          <BoardBlock board={board} />
        </FoldId.Provider>
        <FoldId.Provider value="objective">
          <Objective />
        </FoldId.Provider>
        <FoldId.Provider value="waiting">
          <Waiting agents={agents} items={items} />
        </FoldId.Provider>
        <FoldId.Provider value="team">
          <Team activity={activity} board={board} failed={Boolean(error)} />
        </FoldId.Provider>
        <FoldId.Provider value="recent">
          <Recent activity={activity} onOpen={onOpen} />
        </FoldId.Provider>
        {footer}
      </div>
    </div>
  )
}
