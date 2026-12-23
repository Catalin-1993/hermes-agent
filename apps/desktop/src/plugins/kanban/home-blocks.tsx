/**
 * Three of Home's four panels: the objective with its road of milestones, what waits on you (each with the one
 * button that settles it, in For you), and the team with each member's load in numbers. Each leads deeper: all
 * goals, For you, the whole team and adding a member.
 */

import { Button, cn, Codicon } from '@hermes/plugin-sdk'

import { $agentFile, $boardView } from './api'
import { DueChip, ProgressRing } from './goals-view'
import { HOME } from './home-copy'
import { type Milestone, milestones } from './home-model'
import { MoreLink, Panel, Segments } from './home-ui'
import { cardText } from './inbox'
import { $inboxFocus, KIND_META } from './inbox-card'
import type { InboxItem } from './inbox-model'
import { NewAgentButton } from './new-agent'
import { teamRows } from './overview-model'
import { PROJECT } from './project-copy'
import { primaryGoal } from './project-model'
import { useGoals } from './team-queries'
import { type AgentControl, columnMeta, type KanbanBoard } from './types'
import { AgentName, Avatar, usd, useKanban } from './ui'

export const openInInbox = (taskId: null | string) => {
  $inboxFocus.set(taskId)
  $boardView.set('inbox')
}

const showGoals = () => $boardView.set('goals')

const shortDate = (iso: string) =>
  new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' }).format(new Date(`${iso}T12:00:00`))

function Road({ steps }: { steps: Milestone[] }) {
  return (
    <ol
      aria-label={HOME.objective.road}
      className="grid border-t border-(--ui-stroke-tertiary) pt-4"
      style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}
    >
      {steps.map(({ current, done, goal }, index) => (
        <li className="relative flex min-w-0 flex-col items-center gap-1.5 px-1 text-center" key={goal.id}>
          {/* The road: a hairline from the previous step to the next, through this one's node. */}
          <span
            aria-hidden
            className={cn(
              'absolute top-[0.4375rem] h-px bg-(--ui-stroke-secondary)',
              index === 0 ? 'left-1/2' : 'left-0',
              index === steps.length - 1 ? 'right-1/2' : 'right-0'
            )}
          />
          <span
            className={cn(
              'relative grid size-3.5 place-items-center rounded-full',
              done && 'bg-(--ui-green) text-(--ui-bg-elevated)',
              current && 'bg-(--ui-bg-elevated) shadow-[0_0_0_2px_var(--kanban-progress)]',
              !done && !current && 'bg-(--ui-bg-elevated) shadow-[inset_0_0_0_1.5px_var(--ui-stroke-secondary)]'
            )}
          >
            {done && <Codicon name="check" size="0.5625rem" />}
            {current && <span className="size-1.5 rounded-full bg-(--kanban-progress)" />}
          </span>
          <span
            className={cn(
              'w-full truncate text-[0.75rem] font-medium',
              current ? 'text-foreground' : 'text-(--ui-text-secondary)'
            )}
          >
            {goal.title}
          </span>
          <span className="w-full truncate text-[0.6875rem] text-(--ui-text-quaternary) tabular-nums">
            {[goal.target_date && shortDate(goal.target_date), goal.total ? `${goal.done}/${goal.total}` : '']
              .filter(Boolean)
              .join(' · ')}
          </span>
        </li>
      ))}
    </ol>
  )
}

/** The objective itself: its ring, title, why and road, or the way to set one. */
export function ObjectiveBody() {
  const k = useKanban()
  const { data } = useGoals()
  const goals = data?.goals ?? []
  const goal = primaryGoal(goals)
  const road = milestones(goals, goal?.id ?? null)

  return goal ? (
    <>
      <div className="flex items-center gap-5">
        <ProgressRing goal={goal} size={68} tone="var(--kanban-progress)" />
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <h4 className="text-[1.0625rem] leading-snug font-semibold text-foreground">{goal.title}</h4>
          {goal.why && <p className="line-clamp-2 text-[0.8125rem] text-(--ui-text-secondary)">{goal.why}</p>}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.75rem] text-(--ui-text-tertiary)">
            <DueChip goal={goal} k={k} />
            <span>{PROJECT.tasksOfGoal(goal.done, goal.total)}</span>
          </div>
        </div>
      </div>
      {road.length > 1 && <Road steps={road} />}
    </>
  ) : (
    <div className="flex flex-1 flex-col items-start justify-center gap-1.5 py-1">
      <p className="text-[0.9375rem] font-medium text-foreground">{PROJECT.noObjective}</p>
      <p className="max-w-sm text-[0.8125rem] text-(--ui-text-tertiary)">{PROJECT.noObjectiveHint}</p>
      <Button className="mt-1" onClick={showGoals} size="sm" variant="outline">
        <Codicon name="target" size="0.85rem" />
        {PROJECT.setObjective}
      </Button>
    </div>
  )
}

export function ObjectivePanel() {
  const { data } = useGoals()

  return (
    <Panel
      action={(data?.goals.length ?? 0) > 0 && <MoreLink label={HOME.objective.all} onClick={showGoals} />}
      data-project-objective=""
      icon="target"
      title={HOME.objective.title}
    >
      <ObjectiveBody />
    </Panel>
  )
}

const SHOWN = 4

export function WaitingPanel({ agents, items }: { agents: AgentControl[]; items: InboxItem[] }) {
  const k = useKanban()

  return (
    <Panel
      action={items.length > 0 && <MoreLink label={HOME.waiting.all} onClick={() => openInInbox(null)} />}
      count={items.length}
      data-your-actions=""
      icon="bell"
      title={HOME.waiting.title}
    >
      {items.length ? (
        <ul className="-my-1 flex flex-col divide-y divide-(--ui-stroke-tertiary)">
          {items.slice(0, SHOWN).map(item => {
            const meta = KIND_META[item.kind]

            const { ask, title } = cardText(
              item,
              k,
              agents.find(agent => agent.profile === item.agent)
            )

            return (
              <li className="flex items-center gap-3 py-2" data-home-waiting={item.id} key={item.id}>
                {/* Who asks, with what kind of thing it is as a small mark on the avatar. */}
                <span className="relative shrink-0">
                  {item.agent ? (
                    <Avatar name={item.agent} size="1.75rem" />
                  ) : (
                    <span className="grid size-7 place-items-center rounded-full bg-(--ui-bg-quaternary) text-(--ui-text-secondary)">
                      <Codicon name={meta.icon} size="0.9rem" />
                    </span>
                  )}
                  <span
                    aria-hidden
                    className="absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full ring-2 ring-(--ui-bg-elevated)"
                    style={{ backgroundColor: meta.tone }}
                  />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="truncate text-[0.8125rem] font-medium text-foreground">{title}</span>
                  <span className="truncate text-[0.75rem] text-(--ui-text-tertiary)">
                    {item.kind !== 'budget' && item.agent && (
                      <span className="text-(--ui-text-secondary)">
                        <AgentName profile={item.agent} /> ·{' '}
                      </span>
                    )}
                    {ask}
                  </span>
                </span>
                <Button onClick={() => openInInbox(item.task?.id ?? null)} size="xs" variant="secondary">
                  {HOME.waiting.act[item.kind]}
                </Button>
              </li>
            )
          })}
          {items.length > SHOWN && (
            <li className="pt-2">
              <MoreLink label={HOME.waiting.more(items.length - SHOWN)} onClick={() => openInInbox(null)} />
            </li>
          )}
        </ul>
      ) : (
        <div className="flex flex-1 items-center gap-3 py-2">
          <span className="grid size-9 place-items-center rounded-full bg-(--ui-green)/12 text-(--ui-green)">
            <Codicon name="check-all" size="1rem" />
          </span>
          <span className="flex flex-col gap-0.5">
            <span className="text-[0.8125rem] font-medium text-foreground">{HOME.waiting.none}</span>
            <span className="text-[0.75rem] text-(--ui-text-tertiary)">{HOME.waiting.noneHint}</span>
          </span>
        </div>
      )}
    </Panel>
  )
}

const LOAD = [
  ['done', columnMeta('done').tone],
  ['running', columnMeta('running').tone],
  ['blocked', columnMeta('blocked').tone],
  ['queued', columnMeta('ready').tone]
] as const

const ROWS = 5

const showTeam = () => $boardView.set('agents')

export function TeamPanel({ agents, board }: { agents: AgentControl[]; board: KanbanBoard }) {
  const k = useKanban()
  const rows = teamRows(board)
  const running = board.columns.find(column => column.name === 'running')?.tasks ?? []

  const doing = (name: string, blocked: number) =>
    running.find(task => task.assignee === name)?.title || (blocked ? HOME.team.stuck : HOME.team.free)

  return (
    <Panel
      action={
        <>
          <NewAgentButton size="xs" variant="secondary">
            <Codicon name="add" size="0.75rem" />
            {HOME.team.add}
          </NewAgentButton>
          <MoreLink label={HOME.team.all} onClick={showTeam} />
        </>
      }
      data-home-team=""
      icon="organization"
      title={HOME.team.title}
    >
      {rows.length ? (
        <>
          <ul className="-mx-2 flex flex-col">
            {rows.slice(0, ROWS).map(row => {
              const spend = agents.find(agent => agent.profile === row.name)?.month_spend_usd ?? 0

              return (
                <li key={row.name}>
                  <button
                    className="grid w-full cursor-pointer grid-cols-[minmax(0,11rem)_minmax(0,1fr)_4rem] items-center gap-3 rounded-lg px-2 py-1 text-left transition-colors hover:bg-(--chrome-action-hover)"
                    onClick={() => $agentFile.set(row.name)}
                    type="button"
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <Avatar name={row.name} size="1.75rem" />
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate text-[0.8125rem] font-medium text-foreground">
                          <AgentName profile={row.name} />
                        </span>
                        <span
                          className={cn(
                            'truncate text-[0.6875rem]',
                            !row.running && row.blocked ? 'text-(--ui-red)' : 'text-(--ui-text-tertiary)'
                          )}
                        >
                          {doing(row.name, row.blocked)}
                        </span>
                      </span>
                    </span>
                    <Segments
                      className="h-1"
                      parts={LOAD.map(([key, tone]) => ({
                        key,
                        tip: `${row[key]} ${HOME.team.legend[key]}`,
                        tone,
                        value: row[key]
                      }))}
                    />
                    <span className="flex flex-col items-end text-[0.6875rem] leading-tight text-(--ui-text-tertiary) tabular-nums">
                      <span className="text-(--ui-text-secondary)">{HOME.team.doneCount(row.done)}</span>
                      <span>{spend ? usd(spend) : '—'}</span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
          <div className="mt-auto flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[0.6875rem] text-(--ui-text-tertiary)">
            {LOAD.map(([key, tone]) => (
              <span className="inline-flex items-center gap-1.5" key={key}>
                <span className="size-1.5 rounded-full" style={{ backgroundColor: tone }} />
                {HOME.team.legend[key]}
              </span>
            ))}
            {rows.length > ROWS && <span className="ml-auto">{HOME.waiting.more(rows.length - ROWS)}</span>}
          </div>
        </>
      ) : (
        <p className="text-[0.8125rem] text-(--ui-text-tertiary)">{k.overview.teamEmpty}</p>
      )}
    </Panel>
  )
}
