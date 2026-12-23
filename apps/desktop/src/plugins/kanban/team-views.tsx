/**
 * The page's faces and the top bar that picks them: Home · Board · For you (with its count); Agents, the
 * Org chart, Goals, Journal and Rules open from Home's cards. The page asks `useTeamView()` which face to show instead of the
 * lanes (null = the lanes) and renders it through `TeamViewBody`, which also hosts the agent file opened
 * from the Agents and Org chart faces.
 */

import { cn, Codicon, PaneTab, PaneTabLabel, PaneTabStrip, useProMode, useValue } from '@hermes/plugin-sdk'
import type { ComponentType } from 'react'

import { AgentFileDialog } from './agent-file'
import { $boardView, type BoardView } from './api'
import { BoardAutomations } from './automations-view'
import { BoardContext } from './context-view'
import { FaceBoundary } from './face-boundary'
import { BoardGoals } from './goals-view'
import { BoardInbox, useInboxCount } from './inbox'
import { JOURNAL } from './journal-copy'
import { BoardJournal } from './journal-view'
import { BoardOverview } from './overview'
import { PANEL } from './panel-copy'
import { BoardRules } from './rules-view'
import { BoardSettings } from './settings-view'
import { BoardTeam } from './team-page'
import type { KanbanBoard } from './types'
import { useKanban } from './ui'

type TeamFace = Exclude<BoardView, 'board'>

export const FACES: Record<TeamFace, ComponentType<{ board: KanbanBoard; onOpen: (id: string) => void }>> = {
  agents: BoardTeam,
  automations: BoardAutomations,
  context: BoardContext,
  goals: BoardGoals,
  inbox: BoardInbox,
  journal: BoardJournal,
  org: BoardTeam,
  overview: BoardOverview,
  rules: BoardRules,
  settings: BoardSettings
}

/** The face to show instead of the lanes, or null for the lanes (always null in Classic). */
export function useTeamView(): null | TeamFace {
  const view = useValue($boardView)

  return view === 'board' ? null : view
}

export function TeamViewBody({
  board,
  onOpen,
  view
}: {
  board: KanbanBoard
  onOpen: (id: string) => void
  view: TeamFace
}) {
  const Face = FACES[view]

  return (
    <>
      <FaceBoundary view={view}>
        <Face board={board} onOpen={onOpen} />
      </FaceBoundary>
      <AgentFileDialog board={board} onOpen={onOpen} />
    </>
  )
}

/** The page's three places: Home · Board · For you (with its count). The deeper pages (Agents, the Org
 *  chart, Goals, Journal, Rules) have no tab of their own: they open from Home's cards, and while one is open it
 *  stands beside the tabs as a closable pill that leads back Home. */
const TABS: { icon: string; id: BoardView }[] = [
  { icon: 'home', id: 'overview' },
  { icon: 'project', id: 'board' },
  { icon: 'inbox', id: 'inbox' }
]

const DEEPER: Partial<Record<BoardView, string>> = {
  agents: 'organization',
  automations: 'clock',
  context: 'files',
  goals: 'target',
  journal: 'book',
  org: 'type-hierarchy-sub',
  rules: 'law',
  settings: 'settings-gear'
}

const goHome = () => $boardView.set('overview')

/** Brain (Pro Mode): the same places as tabs of the page's sheet; a deeper page is one more of them, and closes. */
function BrainNav({ label, view, waiting }: { label: (id: BoardView) => string; view: BoardView; waiting: number }) {
  return (
    <nav aria-label={NAV_LABEL.nav} className="flex min-w-0 self-stretch" data-kanban-nav="">
      <PaneTabStrip className="h-full shrink bg-transparent">
        {TABS.map(({ id }) => (
          <PaneTab
            active={view === id}
            aria-selected={view === id}
            key={id}
            onActivate={() => $boardView.set(id)}
            onClick={() => $boardView.set(id)}
            role="tab"
            tabIndex={0}
          >
            <PaneTabLabel>{label(id)}</PaneTabLabel>
            {id === 'inbox' && waiting > 0 && <span className="kanban-waiting">{waiting}</span>}
          </PaneTab>
        ))}
        {DEEPER[view] && (
          <PaneTab active aria-selected onClose={goHome} role="tab" tabIndex={0}>
            <PaneTabLabel>{label(view)}</PaneTabLabel>
          </PaneTab>
        )}
      </PaneTabStrip>
    </nav>
  )
}

export function TopNav({ board }: { board: KanbanBoard | null }) {
  const k = useKanban()
  const brain = useProMode()
  const view = useValue($boardView)
  const waiting = useInboxCount(board)
  const label = (id: BoardView) => NAV_LABEL[id] ?? k.overview.views[id as keyof typeof k.overview.views] ?? id
  const deeper = DEEPER[view]

  if (brain) {
    return <BrainNav label={label} view={view} waiting={waiting} />
  }

  return (
    <nav
      aria-label={NAV_LABEL.nav}
      className="kanban-nav flex min-w-0 items-center gap-1.5 [-webkit-app-region:no-drag]"
      data-kanban-nav=""
    >
      <div
        className="inline-flex items-center gap-0.5 rounded-[0.625rem] bg-(--ui-bg-quinary) p-0.5 shadow-[inset_0_0_0_1px_var(--ui-stroke-tertiary)]"
        data-dot-tabs=""
      >
        {TABS.map(tab => {
          const on = view === tab.id

          return (
            <button
              aria-current={on ? 'page' : undefined}
              aria-label={label(tab.id)}
              className={cn(
                'kanban-tab relative inline-flex h-6 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-[0.8125rem] font-medium',
                on
                  ? 'bg-(--ui-bg-elevated) text-foreground shadow-[0_1px_2px_rgb(0_0_0/0.25),inset_0_0_0_1px_var(--ui-stroke-secondary)]'
                  : 'text-(--ui-text-secondary) hover:bg-(--chrome-action-hover) hover:text-foreground'
              )}
              key={tab.id}
              onClick={() => $boardView.set(tab.id)}
              type="button"
            >
              <Codicon name={tab.icon} size="0.9rem" />
              {/* The names show while the room allows; the open page always keeps its name. */}
              <span className={on ? undefined : 'hidden @[44rem]:inline'}>{label(tab.id)}</span>
              {tab.id === 'inbox' && waiting > 0 && (
                <span className="grid h-4 min-w-4 place-items-center rounded-full bg-(--kanban-gold) px-1 text-[0.625rem] font-bold text-(--kanban-on-gold) tabular-nums">
                  {waiting}
                </span>
              )}
            </button>
          )
        })}
      </div>
      {deeper && (
        <button
          aria-current="page"
          className="kanban-tab inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-lg bg-(--ui-bg-elevated) pr-1.5 pl-2.5 text-[0.8125rem] font-medium text-foreground shadow-[inset_0_0_0_1px_var(--ui-stroke-secondary)]"
          onClick={goHome}
          type="button"
        >
          <Codicon name={deeper} size="0.9rem" />
          {label(view)}
          <Codicon className="text-(--ui-text-tertiary)" name="close" size="0.8rem" />
        </button>
      )}
    </nav>
  )
}

/** Tab names this page adds to the Kanban words (English, like the rest). */
const NAV_LABEL: Partial<Record<BoardView | 'nav', string>> = {
  automations: PANEL.menu.automations,
  context: PANEL.menu.context,
  journal: JOURNAL.tab,
  nav: 'Projects',
  settings: PANEL.menu.settings
}
