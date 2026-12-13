/**
 * The project panel: the side panel beside the project's Lead chat. It opens on Home in its compact panel form (the
 * numbers, the objective, what waits on you, the team, the week, the latest work), with the project's menu under it;
 * every page opens in the panel itself and "‹" leads back. The page shown is the same `$boardView` the full project
 * view uses, so Home's links (all goals, the team, the rules, For you…) land in the panel as they do there.
 */

import { Button, cn, Codicon, Loader, useQuery, useValue } from '@hermes/plugin-sdk'
import { type ReactNode, useState } from 'react'

import { AgentFileDialog } from './agent-file'
import {
  $boardSlug,
  $boardView,
  $inboxSnoozed,
  attachmentsKey,
  boardKey,
  type BoardView,
  fetchBoard,
  fetchBoardAttachments,
  useKanbanScope
} from './api'
import { TaskDrawer } from './drawer'
import { FaceBoundary } from './face-boundary'
import { useControls, useInboxExtras } from './inbox'
import { buildInbox } from './inbox-model'
import { teamRows } from './overview-model'
import { PANEL } from './panel-copy'
import { PanelHome } from './panel-home'
import { PanelMode } from './panel-mode'
import { PanelTasks } from './panel-tasks'
import { PanelTeam } from './panel-team'
import { useRules } from './team-queries'
import { FACES } from './team-views'
import type { KanbanBoard } from './types'

type PanelPage = Exclude<BoardView, 'chat' | 'org'>

const m = PANEL.menu

const TITLES: Record<PanelPage, string> = {
  agents: m.agents,
  automations: m.automations,
  board: m.tasks,
  context: m.context,
  goals: m.goals,
  inbox: 'For you',
  journal: m.journal,
  overview: PANEL.title,
  rules: m.rules,
  settings: m.settings
}

/** The page to show: the Lead chat IS the chat, so the Chat face (and the org chart, a wide canvas) fold into Home
 *  and the team. */
const pageOf = (view: BoardView): PanelPage => (view === 'chat' ? 'overview' : view === 'org' ? 'agents' : view)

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
        className="flex w-full cursor-pointer items-center gap-2.5 px-2.5 py-1.5 text-left transition-colors hover:bg-(--chrome-action-hover)"
        onClick={onClick}
        type="button"
      >
        <Codicon className="shrink-0 text-(--ui-text-tertiary)" name={icon} size="0.85rem" />
        <span className="min-w-0 flex-1 truncate text-[0.8125rem] text-foreground">{label}</span>
        {value !== undefined && <span className="shrink-0 text-xs text-(--ui-text-tertiary)">{value}</span>}
        <Codicon className="shrink-0 text-(--ui-text-quaternary)" name="chevron-right" size="0.75rem" />
      </button>
    </li>
  )
}

/** The project's pages, under Home: everything the full project view reaches, one row each with its count. */
function ProjectMenu({ board }: { board: KanbanBoard }) {
  const scope = useKanbanScope()
  const slug = useValue($boardSlug)
  const rules = useRules()
  const v = PANEL.menuValue

  const { data: files } = useQuery({
    queryFn: fetchBoardAttachments,
    queryKey: attachmentsKey(scope, slug),
    staleTime: 60_000
  })

  const tasks = board.columns.reduce((sum, col) => sum + col.tasks.length, 0)
  const open = (view: BoardView) => () => $boardView.set(view)
  const activeRules = rules.data?.rules?.filter(rule => rule.enabled !== false).length

  return (
    <section className="flex flex-col gap-1.5" data-kanban-project-menu="">
      <h3 className="flex h-5 items-center px-0.5 text-[0.6875rem] font-semibold tracking-[0.06em] text-(--ui-text-tertiary) uppercase">
        {m.heading}
      </h3>
      <ul className="flex flex-col overflow-hidden rounded-lg border border-(--ui-stroke-tertiary) bg-(--ui-bg-elevated) py-0.5">
        <MenuRow
          icon="files"
          label={m.context}
          onClick={open('context')}
          value={v.files(files?.attachments.length ?? 0)}
        />
        <MenuRow icon="project" label={m.tasks} onClick={open('board')} value={v.tasks(tasks)} />
        <MenuRow
          icon="organization"
          label={m.agents}
          onClick={open('agents')}
          value={v.agents(teamRows(board).length)}
        />
        <MenuRow icon="clock" label={m.automations} onClick={open('automations')} />
        <MenuRow
          icon="law"
          label={m.rules}
          onClick={open('rules')}
          value={activeRules === undefined ? undefined : v.rules(activeRules)}
        />
        <MenuRow icon="target" label={m.goals} onClick={open('goals')} />
        <MenuRow icon="book" label={m.journal} onClick={open('journal')} />
        <MenuRow icon="settings-gear" label={m.settings} onClick={open('settings')} />
      </ul>
    </section>
  )
}

/** A page's way back to Home and its name; Home itself needs neither (the project's name stands over the chat). */
function Header({ page }: { page: PanelPage }) {
  return (
    <header
      className="flex h-9 shrink-0 items-center gap-1 border-b border-(--ui-stroke-tertiary) px-2"
      data-kanban-panel-header=""
    >
      <Button aria-label={PANEL.back} onClick={() => $boardView.set('overview')} size="icon-xs" variant="ghost">
        <Codicon name="chevron-left" size="0.85rem" />
      </Button>
      <span className="min-w-0 truncate text-[0.8125rem] font-semibold text-foreground">{TITLES[page]}</span>
    </header>
  )
}

export function ProjectPanel() {
  const scope = useKanbanScope()
  const slug = useValue($boardSlug)
  const page = pageOf(useValue($boardView))
  const [openId, setOpenId] = useState<null | string>(null)

  const { data: board } = useQuery({
    queryFn: () => fetchBoard(false),
    queryKey: boardKey(scope, slug, false),
    refetchInterval: 60_000
  })

  const { data: controls } = useControls()
  const extras = useInboxExtras()
  const snoozed = useValue($inboxSnoozed)
  const items = board ? buildInbox(board, controls, snoozed, Date.now(), extras) : []
  const Face = page === 'board' || page === 'overview' ? null : page === 'agents' ? PanelTeam : FACES[page]

  return (
    <PanelMode.Provider value>
      <div
        className={cn('kanban-panel flex h-full min-h-0 flex-col bg-(--ui-bg-sidebar)')}
        data-kanban-project-panel=""
      >
        {page !== 'overview' && <Header page={page} />}
        {!board ? (
          <div className="grid flex-1 place-items-center">
            <Loader type="lemniscate-bloom" />
          </div>
        ) : page === 'overview' ? (
          <PanelHome
            agents={controls?.agents ?? []}
            board={board}
            footer={<ProjectMenu board={board} />}
            items={items}
            onOpen={setOpenId}
          />
        ) : page === 'board' ? (
          <PanelTasks board={board} onOpen={setOpenId} />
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
