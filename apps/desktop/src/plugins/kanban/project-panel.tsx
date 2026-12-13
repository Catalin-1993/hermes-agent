/**
 * The project panel: the side panel beside the project's Lead chat. It opens on Home, whole (the numbers, the
 * objective, what waits on you, the team, the rhythm, the journal), with the project's menu under it; every page
 * opens in the panel itself and "‹ Project" leads back. The page shown is the same `$boardView` the full project
 * view uses, so Home's links (all goals, the team, the rules, For you…) land in the panel as they do there.
 */

import { Button, cn, Codicon, Loader, useQuery, useValue } from '@hermes/plugin-sdk'
import { type ReactNode, useState } from 'react'

import { AgentFileDialog } from './agent-file'
import {
  $boardSlug,
  $boardView,
  attachmentsKey,
  boardKey,
  type BoardView,
  fetchBoard,
  fetchBoardAttachments,
  useKanbanScope
} from './api'
import { TaskDrawer } from './drawer'
import { FaceBoundary } from './face-boundary'
import { BoardOverview } from './overview'
import { PANEL } from './panel-copy'
import { PanelTasks } from './panel-tasks'
import { ProjectPill } from './project-pill'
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

function MenuRow({ icon, label, onClick, value }: { icon: string; label: string; onClick: () => void; value?: ReactNode }) {
  return (
    <li>
      <button
        className="flex w-full cursor-pointer items-center gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-(--chrome-action-hover)"
        onClick={onClick}
        type="button"
      >
        <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-(--ui-bg-quaternary) text-(--ui-text-secondary)">
          <Codicon name={icon} size="0.85rem" />
        </span>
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
    <section className="flex flex-col gap-2" data-kanban-project-menu="">
      <h3 className="px-0.5 text-[0.6875rem] font-semibold tracking-[0.08em] text-(--ui-text-tertiary) uppercase">
        {m.heading}
      </h3>
      <ul className="flex flex-col divide-y divide-(--ui-stroke-tertiary) overflow-hidden rounded-xl border border-(--ui-stroke-tertiary) bg-(--ui-bg-elevated)">
        <MenuRow icon="files" label={m.context} onClick={open('context')} value={v.files(files?.attachments.length ?? 0)} />
        <MenuRow icon="project" label={m.tasks} onClick={open('board')} value={v.tasks(tasks)} />
        <MenuRow icon="organization" label={m.agents} onClick={open('agents')} value={v.agents(board.assignees.length)} />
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

function Header({ page }: { page: PanelPage }) {
  return (
    <header className="flex h-11 shrink-0 items-center gap-2 border-b border-(--ui-stroke-tertiary) px-3" data-kanban-panel-header="">
      {page === 'overview' ? (
        <ProjectPill />
      ) : (
        <>
          <Button onClick={() => $boardView.set('overview')} size="xs" variant="ghost">
            <Codicon name="chevron-left" size="0.8rem" />
            {PANEL.back}
          </Button>
          <span className="min-w-0 truncate text-[0.8125rem] font-semibold text-foreground">{TITLES[page]}</span>
        </>
      )}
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

  const Face = page === 'board' || page === 'overview' ? null : FACES[page]

  return (
    <div className={cn('kanban-panel flex h-full min-h-0 flex-col bg-(--ui-bg-sidebar)')} data-kanban-project-panel="">
      <Header page={page} />
      {!board ? (
        <div className="grid flex-1 place-items-center">
          <Loader type="lemniscate-bloom" />
        </div>
      ) : page === 'overview' ? (
        <BoardOverview board={board} footer={<ProjectMenu board={board} />} onOpen={setOpenId} />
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
  )
}
