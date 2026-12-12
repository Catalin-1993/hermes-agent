/**
 * Home, the project's first page. It answers, top to bottom: how is it going (one sentence, and the decisions
 * waiting, with the button that starts them); the five numbers that matter; the objective, what waits on you, the
 * team and its rhythm; and, quietly last, the journal and the recent work. Everything deeper (goals, the team,
 * rules, the journal) opens from here. The board comes from the page; the run history from GET /activity.
 */

import { Button, Codicon, useQuery, useValue } from '@hermes/plugin-sdk'

import { $boardSlug, $inboxSnoozed, activityKey, fetchActivity, useKanbanScope } from './api'
import { ObjectivePanel, openInInbox, TeamPanel, WaitingPanel } from './home-blocks'
import { HOME } from './home-copy'
import { HistoryRow } from './home-journal'
import { HomeKpis } from './home-kpis'
import { RhythmPanel } from './home-rhythm'
import { cardText, useControls, useInboxExtras } from './inbox'
import { buildInbox, type InboxItem } from './inbox-model'
import { PROJECT } from './project-copy'
import { useProjectMeta } from './project-meta'
import { type ProjectState, summarize } from './project-model'
import { columnMeta, type KanbanBoard } from './types'
import { useKanban } from './ui'

const STATE_TONE: Record<ProjectState, string> = {
  done: columnMeta('done').tone,
  empty: 'var(--ui-text-quaternary)',
  idle: columnMeta('ready').tone,
  needs: columnMeta('review').tone,
  running: columnMeta('running').tone
}

function Hero({ board, first, items }: { board: KanbanBoard; first: string; items: InboxItem[] }) {
  const meta = useProjectMeta()
  const { done, state, total } = summarize(board)
  const description = meta?.description?.trim()

  const line = items.length
    ? HOME.decisions(items.length, first)
    : state === 'empty'
      ? HOME.emptyHint
      : HOME.nothingWaits

  return (
    <section className="flex flex-wrap items-end gap-x-8 gap-y-4 pt-2" data-project-header="">
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <span className="flex items-center gap-2 text-[0.75rem] font-medium text-(--ui-text-tertiary)">
          <span className="size-2 rounded-full" style={{ backgroundColor: STATE_TONE[state] }} />
          {PROJECT.state[state]}
          {total > 0 && (
            <>
              <span className="text-(--ui-text-quaternary)">·</span>
              <span className="tabular-nums">{PROJECT.tasksDone(done, total)}</span>
              <span className="h-1 w-20 overflow-hidden rounded-full bg-(--ui-bg-quaternary)">
                <span
                  className="block h-full rounded-full bg-(--ui-green)"
                  style={{ width: `${Math.round((done / total) * 100)}%` }}
                />
              </span>
            </>
          )}
        </span>
        <h1 className="text-[1.75rem] leading-tight font-semibold tracking-[-0.025em] text-foreground">
          {HOME.headline[state]}
        </h1>
        <p className="max-w-3xl text-[0.9375rem] leading-relaxed text-(--ui-text-secondary)">
          {line}
          {description && <span className="block text-[0.8125rem] text-(--ui-text-tertiary)">{description}</span>}
        </p>
      </div>
      {items.length > 0 && (
        <Button onClick={() => openInInbox(null)} size="lg">
          {HOME.startDeciding(items.length)}
          <Codicon name="arrow-right" size="0.9rem" />
        </Button>
      )}
    </section>
  )
}

export function BoardOverview({ board, onOpen }: { board: KanbanBoard; onOpen: (id: string) => void }) {
  const k = useKanban()
  const scope = useKanbanScope()
  const slug = useValue($boardSlug)
  const { data: controls } = useControls()
  const extras = useInboxExtras()
  const snoozed = useValue($inboxSnoozed)
  const items = buildInbox(board, controls, snoozed, Date.now(), extras)
  const agents = controls?.agents ?? []

  const { data: activity, error } = useQuery({
    queryFn: fetchActivity,
    queryKey: activityKey(scope, slug),
    refetchInterval: 30_000
  })

  const first = items[0]
    ? cardText(
        items[0],
        k,
        agents.find(agent => agent.profile === items[0]!.agent)
      ).title
    : ''

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto" data-kanban-overview="">
      <div className="mx-auto flex w-full max-w-[90rem] flex-col gap-4 px-5 pt-2 pb-6">
        <Hero board={board} first={first} items={items} />
        <HomeKpis activity={activity} agents={agents} board={board} items={items} />
        <div className="grid items-stretch gap-4 lg:grid-cols-2">
          <ObjectivePanel />
          <WaitingPanel agents={agents} items={items} />
          <TeamPanel agents={agents} board={board} />
          <RhythmPanel activity={activity} failed={Boolean(error)} />
        </div>
        <HistoryRow activity={activity} onOpen={onOpen} />
      </div>
    </div>
  )
}
