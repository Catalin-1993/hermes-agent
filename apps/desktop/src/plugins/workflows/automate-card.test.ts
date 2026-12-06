// @vitest-environment jsdom
import { host, KANBAN_CARD_AREAS, type KanbanCardActionTarget, type PluginRestOptions } from '@hermes/plugin-sdk'
import { afterEach, describe, expect, it, vi } from 'vitest'

// The real plugin context and registry, so the entry is the one the loader wires (and removes).
// eslint-disable-next-line no-restricted-imports
import { resolveKanbanCardActions } from '@/contrib/kanban-card-actions'
// eslint-disable-next-line no-restricted-imports
import { createPluginContext } from '@/contrib/plugin'
// eslint-disable-next-line no-restricted-imports
import { registry } from '@/contrib/registry'

import { bindWorkflowsApi } from './api'
import { $openWorkflowId } from './automate-card'
import workflows from './plugin'

const card: KanbanCardActionTarget = {
  assignee: null,
  body: 'Every Monday, collect last week’s orders and post the total.',
  board: 'shop',
  id: 't_1',
  status: 'todo',
  title: 'Weekly orders report'
}

let disposers: (() => void)[] = []

afterEach(() => {
  disposers.splice(0).forEach(dispose => dispose())
  $openWorkflowId.set(null)
  vi.restoreAllMocks()
})

function loadWorkflows(rest: (path: string, opts?: PluginRestOptions) => Promise<unknown>) {
  workflows.register(createPluginContext('workflows', dispose => disposers.push(dispose)))
  disposers.push(bindWorkflowsApi(rest as <T>(path: string, opts?: PluginRestOptions) => Promise<T>))
}

const automateThis = () =>
  resolveKanbanCardActions(registry.getArea(KANBAN_CARD_AREAS.actions), card).find(
    action => action.key === 'workflows:automate-card'
  )

describe('Automate this, on a Kanban card', () => {
  it('makes a workflow from the card and opens the Workflows page on it', async () => {
    const navigate = vi.spyOn(host, 'navigate').mockImplementation(() => undefined)

    const rest = vi.fn(async (path: string) =>
      path === '/workflows' ? { id: 'wf_new', name: card.title, nodes: [], edges: [] } : { workflows: [] }
    )

    loadWorkflows(rest)
    automateThis()?.run()

    await vi.waitFor(() => expect(navigate).toHaveBeenCalledWith('/workflows'))
    expect(rest).toHaveBeenCalledWith('/workflows', {
      body: { name: card.title, task: `${card.title}\n\n${card.body}` },
      method: 'POST'
    })
    expect($openWorkflowId.get()).toBe('wf_new')
  })

  it('is gone from the card once Workflows is off', () => {
    loadWorkflows(vi.fn())
    disposers.splice(0).forEach(dispose => dispose())

    expect(automateThis()).toBeUndefined()
  })
})
