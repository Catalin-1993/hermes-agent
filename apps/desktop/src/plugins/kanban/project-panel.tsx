/**
 * The project panel: the side panel beside every chat of a project. In Brain's window (Pro Mode) it opens on Overview,
 * and the window's menu leads to Setup and Full Kanban; elsewhere Overview and Setup are two tabs with Full Kanban beside
 * them for the whole project in the main window. Overview is Home in its compact panel form (the numbers, the objective,
 * what waits on you, the team, the week, the latest work); Setup is the project's cards, the same a plain project shows
 * (panel-setup.tsx), whose rows open the rest of the project's pages; every page opens in the panel itself and "‹" leads
 * back. The page shown is the same `$boardView` the full project view uses, so Home's links (all goals, the team, the
 * rules, For you…) land in the panel as they do there.
 */

import {
  Button,
  cn,
  Codicon,
  Loader,
  ProjectPanelTabs,
  Tip,
  usePortalShell,
  useProMode,
  useQuery,
  useValue
} from '@hermes/plugin-sdk'
import { type ReactNode, useState } from 'react'

import { AgentFileDialog } from './agent-file'
import { $boardSlug, $boardView, $inboxSnoozed, boardKey, type BoardView, fetchBoard, useKanbanScope } from './api'
import { TaskDrawer } from './drawer'
import { FaceBoundary } from './face-boundary'
import { useControls, useInboxExtras } from './inbox'
import { buildInbox } from './inbox-model'
import { BrainProjectPage } from './panel-brain'
import { PANEL } from './panel-copy'
import { FoldId } from './panel-fold'
import { Block, openFullBoard, PanelHome } from './panel-home'
import { PanelMode } from './panel-mode'
import { $panelTab, PanelSetup } from './panel-setup'
import { PanelTeam } from './panel-team'
import { FACES } from './team-views'

type PanelPage = Exclude<BoardView, 'board' | 'org'>

const m = PANEL.menu

const TITLES: Record<PanelPage, string> = {
  agents: m.agents,
  automations: m.automations,
  context: m.context,
  goals: m.goals,
  inbox: 'For you',
  journal: m.journal,
  overview: PANEL.title,
  rules: m.rules,
  settings: m.settings
}

/** The page to show: the wide ones live in the main window, so the board folds into Overview and the org chart into
 *  the team. */
const pageOf = (view: BoardView): PanelPage => (view === 'board' ? 'overview' : view === 'org' ? 'agents' : view)

function MenuRow({
  icon,
  label,
  onClick,
  value
}: {
  icon: string
  label: string
  onClick: () => void
  value?: ReactNode
}) {
  return (
    <li>
      <button
        className="flex w-full cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-(--chrome-action-hover)"
        onClick={onClick}
        type="button"
      >
        <span
          className="grid size-6 shrink-0 place-items-center rounded-md bg-(--ui-bg-quaternary) text-(--ui-text-secondary)"
          data-row-icon=""
        >
          <Codicon name={icon} size="0.8rem" />
        </span>
        <span className="min-w-0 flex-1 truncate text-[0.8125rem] text-foreground">{label}</span>
        {value !== undefined && <span className="shrink-0 text-xs text-(--ui-text-tertiary)">{value}</span>}
        <Codicon className="shrink-0 text-(--ui-text-quaternary)" name="chevron-right" size="0.75rem" />
      </button>
    </li>
  )
}

/** The whole project in the main window: a quiet link beside the tabs, like the panel's other links. */
function FullKanbanLink() {
  return (
    <Tip label={PANEL.fullKanbanHint}>
      <button
        className="kanban-chip h-7 cursor-pointer gap-1.5 px-2.5 font-medium transition-colors hover:border-(--ui-stroke-secondary) hover:bg-(--chrome-action-hover) hover:text-foreground"
        onClick={openFullBoard}
        type="button"
      >
        <Codicon name="layout" size="0.75rem" />
        {PANEL.fullKanban}
        <Codicon className="text-(--ui-text-quaternary)" name="arrow-right" size="0.6875rem" />
      </button>
    </Tip>
  )
}

/** Overview's last line: what was decided and reported. The rest of the project's pages are in Setup. */
function ProjectMenu() {
  const open = (view: BoardView) => () => $boardView.set(view)

  return (
    <div data-kanban-project-menu="">
      <FoldId.Provider value="work">
        <Block title={m.heading}>
          <ul className="flex flex-col">
            <MenuRow icon="book" label={m.journal} onClick={open('journal')} />
          </ul>
        </Block>
      </FoldId.Provider>
    </div>
  )
}

/** A page's way back to Home and its name; Home itself needs neither (the project's name stands over the chat). */
function Header({ onBack, title }: { onBack: () => void; title: string }) {
  return (
    <header
      className="flex h-11 shrink-0 items-center gap-1.5 border-b border-(--ui-stroke-tertiary) px-2.5"
      data-kanban-panel-header=""
    >
      <Button
        aria-label={PANEL.back}
        className="gap-1 px-1.5 text-(--ui-text-tertiary) hover:text-foreground"
        onClick={onBack}
        size="xs"
        variant="ghost"
      >
        <Codicon name="chevron-left" size="0.8rem" />
        {PANEL.back}
      </Button>
      <span aria-hidden className="text-(--ui-text-quaternary)">
        /
      </span>
      <span className="min-w-0 truncate text-[0.8125rem] font-semibold text-foreground">{title}</span>
    </header>
  )
}

export function ProjectPanel() {
  const scope = useKanbanScope()
  const slug = useValue($boardSlug)
  const page = pageOf(useValue($boardView))
  const [openId, setOpenId] = useState<null | string>(null)
  const tab = useValue($panelTab)
  const portal = usePortalShell()
  // Brain's window: its menu leads to Setup and Full Kanban. The classic one keeps the tabs that do.
  const brain = useProMode() && portal
  const brainPage = brain && page === 'overview'
  const setup = page === 'overview' && tab === 'setup'

  // No slug yet: the project was just opened and its board is being found, or made.
  const { data } = useQuery({
    enabled: Boolean(slug),
    queryFn: () => fetchBoard(false),
    queryKey: boardKey(scope, slug, false),
    refetchInterval: 60_000
  })

  const board = slug ? data : undefined
  const { data: controls } = useControls()
  const extras = useInboxExtras()
  const snoozed = useValue($inboxSnoozed)
  const items = board ? buildInbox(board, controls, snoozed, Date.now(), extras) : []
  const Face = page === 'overview' ? null : page === 'agents' ? PanelTeam : FACES[page]

  return (
    <PanelMode.Provider value>
      <div
        className={cn('kanban-panel flex h-full min-h-0 flex-col bg-(--ui-bg-sidebar)')}
        data-kanban-project-panel=""
      >
        {brain && setup ? (
          <Header onBack={() => $panelTab.set('overview')} title={PANEL.setupTitle} />
        ) : brainPage ? null : page === 'overview' ? (
          <ProjectPanelTabs onChange={next => $panelTab.set(next)} trailing={<FullKanbanLink />} value={tab} />
        ) : (
          <Header onBack={() => $boardView.set('overview')} title={TITLES[page]} />
        )}
        {!board ? (
          <div className="grid flex-1 place-items-center">
            <Loader type="lemniscate-bloom" />
          </div>
        ) : setup ? (
          <PanelSetup board={board} />
        ) : brainPage ? (
          <BrainProjectPage board={board} items={items} onOpen={setOpenId} />
        ) : page === 'overview' ? (
          <PanelHome
            agents={controls?.agents ?? []}
            board={board}
            footer={<ProjectMenu />}
            items={items}
            onOpen={setOpenId}
          />
        ) : (
          Face && (
            <FaceBoundary view={page}>
              <Face board={board} onOpen={setOpenId} />
            </FaceBoundary>
          )
        )}
        {board && <AgentFileDialog board={board} onOpen={setOpenId} />}
        <TaskDrawer
          columns={board?.columns.map(col => col.name) ?? []}
          id={openId}
          onClose={() => setOpenId(null)}
          onOpen={setOpenId}
        />
      </div>
    </PanelMode.Provider>
  )
}
