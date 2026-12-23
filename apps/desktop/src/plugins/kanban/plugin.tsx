/**
 * Kanban — the founding plugin use case, now pure SDK-consumer work: a
 * first-class `/kanban` board page, the project panel beside every chat of a
 * project (each project tied to a board of its own: project-link.ts), a Team
 * card on every agent's page and a live statusbar count, all
 * reusing the existing `plugins/kanban/dashboard/plugin_api.py` REST router
 * through `ctx.rest` (namespace-scoped to `/api/plugins/kanban`). No new
 * backend, no core edits.
 *
 * Ships ON by default and leaves the sidebar as it is: its Projects list is
 * the way into a project, the panel beside its chats the way to run it.
 */

import './kanban.css'

import {
  $askedProject,
  $focusedProject,
  $namedProjects,
  AGENT_PAGE_SECTIONS_AREA,
  cn,
  Codicon,
  type HermesPlugin,
  host,
  type KeybindContribution,
  KEYBINDS_AREA,
  PALETTE_AREA,
  type PaletteContribution,
  PROJECT_PANEL_AREA,
  type ProjectPanelMenu,
  type RouteContribution,
  ROUTES_AREA,
  type SessionTitleContribution,
  STATUSBAR_AREAS,
  Tip,
  useQuery,
  useValue,
  WORKSPACE_SESSION_TITLE_AREA
} from '@hermes/plugin-sdk'

import { AgentTeamCard } from './agent-team-card'
import { $boardSlug, $boardView, bindApi, boardKey, fetchBoard, useKanbanScope } from './api'
import { KanbanBoardPage } from './board'
import { KANBAN_LOCALES } from './i18n'
import { $leadSessions, bindLeadSessions, leadBoardOf, openLeadFor, PROJECT_PANE_ID } from './lead-session'
import { PANEL } from './panel-copy'
import { openFullBoard } from './panel-home'
import { $panelTab } from './panel-setup'
import { ProjectLauncher } from './project-launcher'
import { $projectBoards, boardForProject, linkProjects } from './project-link'
import { ProjectPanel } from './project-panel'
import { ProjectPill } from './project-pill'
import { TEAM } from './team-copy'
import { $newTaskLane, useKanban } from './ui'

// Live "N running / ready" pill — one glance at fleet activity from anywhere,
// clicks through to the board. Shares the board query (one cache, one poll with
// the page); hidden when nothing is in flight (or unloaded).
function KanbanCount() {
  const k = useKanban()
  const scope = useKanbanScope()
  const slug = useValue($boardSlug)

  // Socket-invalidated like the page (same cache); slow socketless heartbeat.
  const { data: board } = useQuery({
    queryFn: () => fetchBoard(false),
    queryKey: boardKey(scope, slug, false),
    refetchInterval: 60_000
  })

  if (!board) {
    return null
  }

  const count = (name: string) => board.columns.find(col => col.name === name)?.tasks.length ?? 0
  const active = count('running') + count('ready')

  if (active === 0) {
    return null
  }

  return (
    <Tip label={k.countTip(count('running'), count('ready'))}>
      <button
        className={cn(
          'inline-flex h-full items-center gap-1 rounded-none px-1.5 text-[0.6875rem] tabular-nums transition-colors',
          'text-(--ui-text-tertiary) hover:bg-(--chrome-action-hover) hover:text-foreground'
        )}
        onClick={() => host.navigate('/kanban')}
        type="button"
      >
        <Codicon name="project" size="0.7rem" />
        <span className="kanban-count-name">{k.title}</span>
        <span>{active}</span>
      </button>
    </Tip>
  )
}

const plugin: HermesPlugin = {
  id: 'kanban',
  name: 'Kanban',
  description: 'Multi-agent task board — board page, sidebar entry, and a live in-flight count in the status bar.',
  defaultEnabled: true,
  register(ctx) {
    ctx.i18n.register(KANBAN_LOCALES)
    ctx.onDispose(bindApi(ctx.rest, ctx.storage, ctx.socket, { os: ctx.os, t: ctx.i18n.t }))
    ctx.onDispose(bindLeadSessions(ctx.storage))

    // Another page that holds this board in a tab (Studio, for a project's work) asks for one board by
    // dispatching `hermes:kanban:open-board` with `{ slug }` on window: that board opens.
    ctx.addEventListener(window, 'hermes:kanban:open-board', event => {
      const slug = (event as CustomEvent<{ slug?: unknown }>).detail?.slug

      if (typeof slug === 'string' && slug) {
        $boardSlug.set(slug)
      }
    })

    // The plugin command pattern: ONE action id (`kanban.newTask`) wired into
    // two areas — a keybind (dispatch + rebindable panel row) and a palette row
    // whose `action` field points back at it, so ⌘K shows the live combo. The
    // handler is route-independent: it navigates to the page and parks the
    // request in `$newTaskLane`, so the hotkey works from anywhere, not just
    // while the board happens to be mounted.
    //
    // ⌘⌥N / Ctrl+Alt+N: `mod+n` is `session.new` and `mod+shift+n` is
    // `session.newWindow`, both core built-ins a plugin can't shadow. Adding
    // Alt keeps the "N for new" mnemonic on a chord core leaves free — it uses
    // `alt` only for the `mod+alt+1…9` profile slots, never with a letter. That
    // makes ⌘⌥<letter> the natural namespace for plugin commands.
    const newTask = () => {
      $newTaskLane.set('triage')
      $boardView.set('board')
      host.navigate('/kanban-board')
    }

    ctx.registerMany([
      {
        // Projects opens the project's Lead chat, with the project panel beside it.
        id: 'page',
        area: ROUTES_AREA,
        data: { path: '/kanban' } satisfies RouteContribution,
        render: () => <ProjectLauncher />
      },
      {
        // The full project view: the four-column Board and every page in the main window.
        id: 'board-page',
        area: ROUTES_AREA,
        data: { path: '/kanban-board' } satisfies RouteContribution,
        render: () => <KanbanBoardPage />
      },
      {
        // The project's panel is this plugin's: core's Project hub steps aside, and the tools menu (Pro Mode)
        // opens the full project and its Setup.
        id: 'project-panel',
        area: PROJECT_PANEL_AREA,
        data: {
          menu: [
            { icon: 'layout', id: 'full-kanban', label: PANEL.fullKanban, run: openFullBoard },
            {
              icon: 'settings',
              id: 'setup',
              inPanel: true,
              label: PANEL.setupTitle,
              run: () => {
                $boardView.set('overview')
                $panelTab.set('setup')
              }
            }
          ],
          paneId: PROJECT_PANE_ID
        } satisfies ProjectPanelMenu
      },
      {
        id: 'agent-team',
        area: AGENT_PAGE_SECTIONS_AREA,
        title: TEAM.card.title,
        render: () => <AgentTeamCard />
      },
      {
        id: 'count',
        area: STATUSBAR_AREAS.right,
        order: 80,
        render: () => <KanbanCount />
      }
    ])

    const registerLabels = () =>
      ctx.registerMany([
        {
          id: 'open',
          area: PALETTE_AREA,
          data: {
            id: 'kanban.open',
            label: ctx.i18n.t('openBoard'),
            keywords: ['kanban', 'board', 'tasks', 'agents'],
            run: () => host.navigate('/kanban')
          } satisfies PaletteContribution
        },
        {
          id: 'new-task',
          area: PALETTE_AREA,
          data: {
            id: 'kanban.newTask',
            action: 'kanban.newTask',
            label: ctx.i18n.t('newTaskCommand'),
            keywords: ['kanban', 'task', 'new', 'create', 'triage'],
            run: newTask
          } satisfies PaletteContribution
        },
        {
          id: 'new-task',
          area: KEYBINDS_AREA,
          data: {
            id: 'kanban.newTask',
            category: 'view',
            defaults: ['mod+alt+n'],
            label: ctx.i18n.t('newTaskCommand'),
            run: newTask
          } satisfies KeybindContribution
        }
      ])

    const report = (err: unknown) => host.notify({ kind: 'error', message: String((err as Error)?.message ?? err) })

    // One way to run projects: every project has its board and every board a project. Re-checked whenever the
    // list of projects or their boards changes.
    let linked = ''

    const syncProjects = () => {
      const projects = $namedProjects.get()
      const key = projects.map(project => `${project.id}:${project.boardSlug ?? ''}`).join('|')

      if (key !== linked) {
        linked = key
        void linkProjects(projects).catch(report)
      }
    }

    syncProjects()
    ctx.onDispose($namedProjects.listen(syncProjects))

    // The project panel: the side panel's pane, there while the chat in front works in a project (or is a
    // project's Lead). The open board follows that chat, so the panel and every query read its project; a project
    // opened for the first time gets its board here.
    let disposePane: (() => void) | null = null

    /** The board of the chat in front: the Lead's, or its project's; '' while the project's board is being made. */
    const focusedBoard = (): null | string => {
      const lead = leadBoardOf(host.state.focusedStoredSessionId.get())
      const project = $focusedProject.get()

      return lead ?? (project ? (project.boardSlug ?? $projectBoards.get()[project.id] ?? '') : null)
    }

    // Entering a project brings its page to the front of the side panel, once the chat's own panel is back (the wait).
    // A click on the project's name opens a closed panel; a chat where it was closed keeps it closed.
    const frontPage = () =>
      queueMicrotask(() => {
        const asked = $askedProject.get() !== null && $askedProject.get() === $focusedProject.get()?.id

        if (asked) {
          $askedProject.set(null)
        }

        if (disposePane) {
          host.undismissPane(PROJECT_PANE_ID)
          host.revealPane(PROJECT_PANE_ID, { open: asked })
        }
      })

    const syncPane = () => {
      const board = focusedBoard()

      if (board === null) {
        disposePane?.()
        disposePane = null

        return
      }

      const project = $focusedProject.get()

      if (!board && project) {
        void boardForProject(project).catch(report)
      }

      if ($boardSlug.get() !== board) {
        $boardSlug.set(board)
      }

      if (disposePane) {
        if ($askedProject.get() === project?.id) {
          frontPage()
        }

        return
      }

      disposePane = ctx.registerMany([
        {
          id: 'project',
          area: 'panes',
          title: PANEL.title,
          // Close only hides the page; entering a project brings it back (frontPage).
          data: {
            closeDismisses: true,
            minWidth: '17.5rem',
            placement: 'right',
            tabLead: () => <Codicon name="project" size="0.8125rem" />,
            tabTitleText: () => PANEL.title
          },
          render: () => <ProjectPanel />
        },
        {
          // The project switcher stands where the Lead chat's title pill sits.
          id: 'lead-title',
          area: WORKSPACE_SESSION_TITLE_AREA,
          data: {
            claims: storedId => leadBoardOf(storedId) !== null
          } satisfies SessionTitleContribution,
          render: () => <ProjectPill />
        }
      ])
      frontPage()
    }

    syncPane()
    ctx.onDispose(host.state.focusedStoredSessionId.listen(syncPane))
    ctx.onDispose($focusedProject.listen(syncPane))
    ctx.onDispose($askedProject.listen(syncPane))
    ctx.onDispose($projectBoards.listen(syncPane))
    ctx.onDispose($leadSessions.listen(syncPane))
    ctx.onDispose(() => disposePane?.())

    // A project picked (or made) from the panel's project menu opens that project's Lead.
    ctx.onDispose(
      $boardSlug.listen(slug => {
        const current = focusedBoard()

        if (current && slug && slug !== current) {
          void openLeadFor(slug).catch(report)
        }
      })
    )

    let disposeLabels = registerLabels()
    ctx.i18n.onLocaleChange(() => {
      disposeLabels()
      disposeLabels = registerLabels()
    })
  }
}

export default plugin
