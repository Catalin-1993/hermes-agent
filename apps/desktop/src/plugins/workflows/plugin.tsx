/**
 * Workflows — a canvas of steps that start from a trigger: Agent, LLM, Condition, Approval, Answer
 * and Output, plus text, notes and shapes on the board. A full page with a palette entry and the
 * sidebar's Automations row, which takes the place of Scheduled jobs (a simple scheduled job is a
 * workflow too: a schedule and one agent step); its data and its runs come from the plugin's own router
 * (`plugins/workflows/dashboard/plugin_api.py`), and every run goes on in its own process.
 *
 * Ships OFF by default: it waits in Capabilities ▸ Plugins and registers nothing until the owner
 * turns it on. While on, it announces what a run needs or did — an approval waiting, an answer to
 * give, a run that ended, an Output step's notification — wherever the owner is in the app.
 */

import {
  type HermesPlugin,
  host,
  KANBAN_CARD_AREAS,
  type KanbanCardActionContribution,
  PALETTE_AREA,
  type PaletteContribution,
  type RouteContribution,
  ROUTES_AREA,
  SIDEBAR_NAV_AREA,
  type SidebarNavContribution
} from '@hermes/plugin-sdk'

import { bindWorkflowsApi, fetchEvents, type WorkflowEvent } from './api'
import { automateCard, AUTOMATIONS_ROUTE, WORKFLOWS_ROUTE } from './automate-card'
import { COPY, LANGUAGE_KEYS, selectLanguage } from './copy'
import { WorkflowsPage } from './page'

const POLL_MS = 15_000

function announce(event: WorkflowEvent, seen: Set<string>) {
  const key = `${event.run_id}:${event.type}:${event.status ?? event.node_id ?? ''}`

  if (seen.has(key)) {
    return
  }

  seen.add(key)

  const told = {
    action: { label: COPY.notify.open, onClick: () => host.navigate(WORKFLOWS_ROUTE) },
    key,
    path: WORKFLOWS_ROUTE
  }

  if (event.type === 'notification') {
    host.announce({ ...told, kind: 'info', message: event.message ?? '', title: event.workflow })

    return
  }

  const messages: Partial<Record<string, () => void>> = {
    failed: () =>
      host.announce({
        ...told,
        detail: event.error ?? undefined,
        kind: 'error',
        message: COPY.notify.failed(event.workflow)
      }),
    succeeded: () => host.announce({ ...told, kind: 'success', message: COPY.notify.succeeded(event.workflow) }),
    waiting: () =>
      host.announce({ ...told, kind: 'warning', message: COPY.notify.waiting(event.workflow), waits: true })
  }

  messages[event.status ?? '']?.()
}

function startAnnouncer(): () => void {
  let since = Date.now() / 1000
  const seen = new Set<string>()
  let stopped = false

  const tick = async () => {
    try {
      const events = await fetchEvents(since)

      for (const event of events) {
        announce(event, seen)
        since = Math.max(since, event.at ?? since)
      }
    } catch {
      // The backend may be restarting; the next tick tries again.
    }
  }

  const timer = setInterval(() => !stopped && void tick(), POLL_MS)

  return () => {
    stopped = true
    clearInterval(timer)
  }
}

const plugin: HermesPlugin = {
  id: 'workflows',
  name: 'Workflows',
  description:
    'A canvas of steps that start from a trigger: agents, LLM prompts, conditions, approvals, answers and notifications, run by your own agents and schedules.',
  defaultEnabled: false,
  register(ctx) {
    // The page follows the app's language; the announcer and the labels below read COPY outside React,
    // and the labels are registered again when the language changes (they are read once, at registration).
    ctx.i18n.register(LANGUAGE_KEYS)
    ctx.onDispose(bindWorkflowsApi(ctx.rest))
    ctx.onDispose(startAnnouncer())

    ctx.registerMany([
      {
        id: 'page',
        area: ROUTES_AREA,
        data: { path: WORKFLOWS_ROUTE } satisfies RouteContribution,
        render: () => <WorkflowsPage />
      },
      {
        id: 'automations-page',
        area: ROUTES_AREA,
        data: { path: AUTOMATIONS_ROUTE } satisfies RouteContribution,
        render: () => <WorkflowsPage />
      }
    ])

    const registerLabels = () =>
      ctx.registerMany([
        {
          // The plugin's one sidebar row: workflows and simple scheduled jobs in one place, where Scheduled jobs
          // was. Its id is not `nav`, the row Studio hides while it gathers Workflows, so it stays either way.
          id: 'automations',
          area: SIDEBAR_NAV_AREA,
          data: {
            codicon: 'zap',
            label: COPY.automationsNav,
            path: AUTOMATIONS_ROUTE,
            replaces: 'cron'
          } satisfies SidebarNavContribution
        },
        {
          id: 'open',
          area: PALETTE_AREA,
          data: {
            id: 'workflows.open',
            label: COPY.openPage,
            keywords: ['workflow', 'workflows', COPY.nav, COPY.page.title, 'canvas', 'automation'],
            run: () => host.navigate(WORKFLOWS_ROUTE)
          } satisfies PaletteContribution
        },
        {
          // On every Kanban card, while Kanban is on too: the card's work, made into a workflow.
          id: 'automate-card',
          area: KANBAN_CARD_AREAS.actions,
          data: {
            icon: 'type-hierarchy-sub',
            label: COPY.automateCard,
            run: automateCard
          } satisfies KanbanCardActionContribution
        }
      ])

    selectLanguage(ctx.i18n.t('language'))
    let disposeLabels = registerLabels()
    ctx.i18n.onLocaleChange(() => {
      selectLanguage(ctx.i18n.t('language'))
      disposeLabels()
      disposeLabels = registerLabels()
    })
  }
}

export default plugin
