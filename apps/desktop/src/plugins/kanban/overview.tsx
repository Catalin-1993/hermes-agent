/**
 * Home, the project's first page. Top to bottom: the five numbers that matter; the objective, what waits on you,
 * the team and its rhythm; and, quietly last, the journal and the recent work. The project's name and the way to
 * For you already stand in the top bar, so the page opens straight on the numbers. Everything deeper (goals, the
 * team, rules, the journal) opens from here. The board comes from the page; the run history from GET /activity.
 */

import { useQuery, useValue } from '@hermes/plugin-sdk'
import type { ReactNode } from 'react'

import { $boardSlug, $inboxSnoozed, activityKey, fetchActivity, useKanbanScope } from './api'
import { ObjectivePanel, TeamPanel, WaitingPanel } from './home-blocks'
import { HistoryRow } from './home-journal'
import { HomeKpis } from './home-kpis'
import { RhythmPanel } from './home-rhythm'
import { useControls, useInboxExtras } from './inbox'
import { buildInbox } from './inbox-model'
import type { KanbanBoard } from './types'

export function BoardOverview({
  board,
  footer,
  onOpen
}: {
  board: KanbanBoard
  /** What follows Home where it stands in the side panel: the project's menu. */
  footer?: ReactNode
  onOpen: (id: string) => void
}) {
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

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto" data-kanban-overview="">
      <div className="@container mx-auto flex w-full max-w-[90rem] flex-col gap-3 px-5 pt-3 pb-5">
        <HomeKpis activity={activity} agents={agents} board={board} items={items} />
        <div className="grid items-stretch gap-3 @3xl:grid-cols-2">
          <ObjectivePanel />
          <WaitingPanel agents={agents} items={items} />
          <TeamPanel agents={agents} board={board} />
          <RhythmPanel activity={activity} failed={Boolean(error)} />
        </div>
        <HistoryRow activity={activity} onOpen={onOpen} />
        {footer}
      </div>
    </div>
  )
}
