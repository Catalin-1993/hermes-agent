/**
 * Brain (Pro Mode): the project's page in the side panel, drawn with Activity's own pieces. What waits on you leads when
 * something does; then what the project is for and how far it got, its board in four numbers, who is on it and the
 * latest work. A part with nothing to show yet is one row at the foot, beside the spend, the rules and Setup.
 */

import './panel-brain.css'

import {
  AgentOrb,
  Codicon,
  PaneAct,
  PaneBlock,
  PaneLine,
  PaneLines,
  PaneLink,
  PaneMeter,
  type PaneOpen,
  PanePage,
  PaneRow,
  PaneRows,
  PortalStatusGlyph,
  Tip,
  useQuery,
  useValue
} from '@hermes/plugin-sdk'
import { useState } from 'react'

import { $agentFile, $boardSlug, $boardView, activityKey, type BoardView, fetchActivity, useKanbanScope } from './api'
import { DueChip, GoalEditor } from './goals-view'
import { openInInbox } from './home-blocks'
import { HOME } from './home-copy'
import { activityRuns, milestones, summarizeBudget } from './home-model'
import { RhythmBody, type Span, SPANS } from './home-rhythm'
import { cardText, useControls } from './inbox'
import type { InboxItem } from './inbox-model'
import { useRoster } from './org-view'
import { type TeamRow, teamRows } from './overview-model'
import { PANEL } from './panel-copy'
import { useFoldOf } from './panel-fold'
import { openFullBoard } from './panel-home'
import { $panelTab } from './panel-setup'
import { openWholeTeam } from './panel-team'
import { PROJECT } from './project-copy'
import { primaryGoal } from './project-model'
import { STAGE_COPY } from './stage-copy'
import { stageColumns } from './stage-model'
import { useGoals, useRules } from './team-queries'
import type { KanbanActivity, KanbanBoard } from './types'
import { ago, usd, useKanban, useNameOf } from './ui'

const p = PANEL.page

const go = (view: BoardView) => () => $boardView.set(view)

function usePart(id: string): PaneOpen {
  const { folded, toggle } = useFoldOf(id)

  return { open: !folded, toggle }
}

const WAITING_LINES = 3

function Waiting({ items }: { items: InboxItem[] }) {
  const { data: controls } = useControls()
  const fold = usePart('waiting')
  const k = useKanban()

  if (!items.length) {
    return null
  }

  return (
    <PaneBlock aside={items.length} fold={fold} title={PANEL.home.waiting}>
      <PaneLines>
        {items.slice(0, WAITING_LINES).map(item => {
          const agent = controls?.agents.find(({ profile }) => profile === item.agent)

          return (
            <PaneLine
              key={item.id}
              mark={<PortalStatusGlyph state="needs-input" />}
              meta={<PaneAct onClick={() => openInInbox(item.task?.id ?? null)}>{HOME.waiting.act[item.kind]}</PaneAct>}
            >
              <span className="pane-clip">{cardText(item, k, agent).title}</span>
            </PaneLine>
          )
        })}
      </PaneLines>
      {items.length > WAITING_LINES && (
        <PaneLink onClick={() => openInInbox(null)}>{HOME.waiting.more(items.length - WAITING_LINES)}</PaneLink>
      )}
    </PaneBlock>
  )
}

/** What the project is for: the goal it is on now with how far it got, and the ones around it. */
function Objective() {
  const { data } = useGoals()
  const [adding, setAdding] = useState(false)
  const fold = usePart('objective')
  const k = useKanban()

  if (!data) {
    return null
  }

  const goal = primaryGoal(data.goals)
  const others = milestones(data.goals, goal?.id ?? null).filter(({ current }) => !current)
  const add = () => setAdding(true)

  return (
    <PaneBlock
      aside={
        data.goals.length > 0 && (
          <>
            {goal && (
              <Tip label={PANEL.home.addGoal}>
                <PaneLink aria-label={PANEL.home.addGoal} className="pane-quiet" onClick={add}>
                  <Codicon name="add" />
                </PaneLink>
              </Tip>
            )}
            <PaneLink onClick={go('goals')}>{HOME.objective.all}</PaneLink>
          </>
        )
      }
      data-project-objective=""
      fold={goal ? fold : undefined}
      title={HOME.objective.title}
    >
      {goal ? (
        <>
          <p className="pane-lead">{goal.title}</p>
          {goal.why && <p className="pane-text line-clamp-2">{goal.why}</p>}
          {goal.total > 0 && (
            <PaneMeter done={goal.done} label={p.progress(goal.done, goal.total)} total={goal.total} />
          )}
          {goal.target_date && (
            <p className="pane-remark">
              <DueChip goal={goal} k={k} />
            </p>
          )}
          {others.length > 0 && (
            <PaneLines>
              {others.map(({ done, goal: other }) => (
                <PaneLine
                  key={other.id}
                  mark={<Codicon data-done={done || undefined} name={done ? 'pass' : 'circle-large-outline'} />}
                  meta={other.total > 0 && p.progress(other.done, other.total)}
                  onClick={go('goals')}
                >
                  <span className="pane-clip">{other.title}</span>
                </PaneLine>
              ))}
            </PaneLines>
          )}
        </>
      ) : (
        <>
          <p className="pane-text">{PROJECT.noObjectiveHint}</p>
          <PaneAct lead onClick={add}>
            {PROJECT.setObjective}
          </PaneAct>
        </>
      )}
      {adding && <GoalEditor k={k} onClose={() => setAdding(false)} />}
    </PaneBlock>
  )
}

const tasksIn = (board: KanbanBoard) =>
  stageColumns(board.columns).map(({ name, tasks }) => ({
    count: tasks.filter(task => task.status !== 'archived').length,
    name
  }))

function Board({ lanes }: { lanes: ReturnType<typeof tasksIn> }) {
  const fold = usePart('board')

  return (
    <PaneBlock
      aside={
        <PaneLink onClick={openFullBoard}>
          {PANEL.home.openBoard}
          <Codicon name="link-external" />
        </PaneLink>
      }
      fold={fold}
      title={PANEL.home.board}
    >
      <div className="kanban-page-lanes" data-kanban-board-brief="">
        {lanes.map(({ count, name }) => (
          <Tip key={name} label={PANEL.home.boardHint}>
            <button onClick={openFullBoard} type="button">
              <strong>{count}</strong>
              {STAGE_COPY[name].label}
            </button>
          </Tip>
        ))}
      </div>
    </PaneBlock>
  )
}

const TEAM_LINES = 5

function Members({ board, rows }: { board: KanbanBoard; rows: TeamRow[] }) {
  const nameOf = useNameOf()
  const running = board.columns.find(({ name }) => name === 'running')?.tasks ?? []

  const doing = ({ blocked, done, name }: TeamRow) =>
    running.find(({ assignee }) => assignee === name)?.title ||
    (blocked ? HOME.team.stuck : [HOME.team.free, done > 0 && HOME.team.doneCount(done)].filter(Boolean).join(' · '))

  return (
    <>
      <PaneLines>
        {rows.slice(0, TEAM_LINES).map(row => (
          <PaneLine
            key={row.name}
            mark={<AgentOrb profile={row.name} />}
            meta={
              row.running || row.blocked ? (
                <PortalStatusGlyph state={row.running ? 'working' : 'needs-input'} />
              ) : undefined
            }
            onClick={() => $agentFile.set(row.name)}
          >
            <span className="kanban-page-member pane-clip">{nameOf(row.name)}</span>
            <span className="pane-remark pane-clip">{doing(row)}</span>
          </PaneLine>
        ))}
      </PaneLines>
      <PaneLink onClick={go('agents')}>{rows.length > TEAM_LINES ? p.allAgents(rows.length) : HOME.team.all}</PaneLink>
    </>
  )
}

function Rhythm({ activity, failed }: { activity?: KanbanActivity; failed: boolean }) {
  const [span, setSpan] = useState<Span>('14')

  return (
    <div className="kanban-page-rhythm">
      <RhythmBody
        activity={activity}
        compact
        failed={failed}
        span={span}
        tools={
          <span className="pane-choice">
            {SPANS.map(({ id, label }) => (
              <PaneLink aria-pressed={span === id} key={id} onClick={() => setSpan(id)}>
                {label}
              </PaneLink>
            ))}
          </span>
        }
      />
    </div>
  )
}

const TEAM_VIEWS = ['members', 'rhythm'] as const

/** Who is on the project, or how its last days went, one word apart. */
function Team({
  activity,
  board,
  failed,
  rows
}: {
  activity?: KanbanActivity
  board: KanbanBoard
  failed: boolean
  rows: TeamRow[]
}) {
  const [view, setView] = useState<(typeof TEAM_VIEWS)[number]>('members')
  const fold = usePart('team')

  return (
    <PaneBlock
      aside={
        fold.open &&
        TEAM_VIEWS.map(id => (
          <PaneLink aria-pressed={view === id} key={id} onClick={() => setView(id)}>
            {PANEL.home[id]}
          </PaneLink>
        ))
      }
      data-kanban-page-team={view}
      fold={fold}
      title={HOME.team.title}
    >
      {view === 'members' ? <Members board={board} rows={rows} /> : <Rhythm activity={activity} failed={failed} />}
    </PaneBlock>
  )
}

const FACES = 4

/** Before the first task: everyone who could take one. */
function FreeTeam() {
  const { data } = useRoster()
  const agents = data?.profiles ?? []

  if (!agents.length) {
    return null
  }

  return (
    <PaneBlock
      aside={<PaneLink onClick={openWholeTeam}>{p.allAgents(agents.length)}</PaneLink>}
      title={HOME.team.title}
    >
      <div className="kanban-page-faces">
        <span aria-hidden>
          {agents.slice(0, FACES).map(({ name }) => (
            <AgentOrb key={name} profile={name} />
          ))}
        </span>
        <span className="pane-text">{p.allFree(agents.length)}</span>
      </div>
    </PaneBlock>
  )
}

const RECENT_LINES = 5

/** The latest thing that happened to each task, newest first. */
function Recent({ activity, onOpen }: { activity: KanbanActivity; onOpen: (id: string) => void }) {
  const fold = usePart('recent')
  const k = useKanban()
  const nameOf = useNameOf()
  const feed: Record<string, string> = k.overview.feed

  return (
    <PaneBlock aside={<PaneLink onClick={go('journal')}>{HOME.journal.title}</PaneLink>} fold={fold} title={p.recent}>
      <PaneLines>
        {activityRuns(activity.events)
          .slice(0, RECENT_LINES)
          .map(([event]) => (
            <PaneLine
              key={event.id}
              mark={event.actor ? <AgentOrb profile={event.actor} /> : <Codicon name="pulse" />}
              meta={ago(event.created_at)}
              onClick={() => onOpen(event.task_id)}
            >
              <Tip
                label={[event.actor && nameOf(event.actor), feed[event.kind] ?? event.kind, event.task_title]
                  .filter(Boolean)
                  .join(' ')}
              >
                <span className="pane-clip">
                  {event.task_title}
                  <span className="pane-aside"> · {p.did[event.kind] ?? event.kind}</span>
                </span>
              </Tip>
            </PaneLine>
          ))}
      </PaneLines>
    </PaneBlock>
  )
}

/** The rest of the project, one row each. */
function More({ empty }: { empty: { board: boolean; recent: boolean } }) {
  const { data: controls } = useControls()
  const { data: rules } = useRules()
  const { budget, spend } = summarizeBudget(controls?.agents ?? [], new Date())
  const held = Object.keys(rules?.holds ?? {}).length

  return (
    <PaneRows>
      {empty.board && <PaneRow label={PANEL.home.board} leads="out" onClick={openFullBoard} value={p.noTasks} />}
      {empty.recent && <PaneRow label={HOME.journal.title} onClick={go('journal')} />}
      <PaneRow
        label={HOME.kpi.budget}
        onClick={go('agents')}
        value={budget ? `${usd(spend)} ${HOME.kpi.budgetOf(usd(budget))}` : usd(spend)}
      />
      <PaneRow
        label={HOME.kpi.rules}
        onClick={go('rules')}
        value={
          rules && (held ? HOME.kpi.rulesHolding(held) : p.rulesOn(rules.rules.filter(({ enabled }) => enabled).length))
        }
      />
      <PaneRow label={PANEL.setupTitle} onClick={() => $panelTab.set('setup')} />
    </PaneRows>
  )
}

export function BrainProjectPage({
  board,
  items,
  onOpen
}: {
  board: KanbanBoard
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

  const lanes = tasksIn(board)
  const rows = teamRows(board)
  const empty = { board: lanes.every(({ count }) => count === 0), recent: activity?.events.length === 0 }

  return (
    <PanePage data-kanban-panel-home="">
      <Waiting items={items} />
      <Objective />
      {!empty.board && <Board lanes={lanes} />}
      {rows.length > 0 ? <Team activity={activity} board={board} failed={Boolean(error)} rows={rows} /> : <FreeTeam />}
      {activity && !empty.recent && <Recent activity={activity} onOpen={onOpen} />}
      <More empty={empty} />
    </PanePage>
  )
}
