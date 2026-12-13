// @vitest-environment jsdom
/**
 * The Kanban card-action contract: plugins add entries to a card's "…" menu through
 * `KANBAN_CARD_AREAS.actions`; the host orders them, leaves out the ones that do not apply, and hands the chosen
 * one the card it runs on. Drives the real plugin context and registry.
 */
import { KANBAN_CARD_AREAS, type KanbanCardActionContribution, type KanbanCardActionTarget } from '@hermes/plugin-sdk'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { resolveKanbanCardActions } from './kanban-card-actions'
import { createPluginContext } from './plugin'
import { registry } from './registry'

const card: KanbanCardActionTarget = {
  assignee: null,
  body: 'Every Monday, collect the week’s orders.',
  board: 'shop',
  id: 't_1',
  status: 'todo',
  title: 'Weekly orders report'
}

const disposers: Array<() => void> = []

function load(plugin: string, id: string, data: Partial<KanbanCardActionContribution>) {
  createPluginContext(plugin, dispose => disposers.push(dispose)).register({
    area: KANBAN_CARD_AREAS.actions,
    data,
    id
  })
}

const actionsFor = (target: KanbanCardActionTarget = card) =>
  resolveKanbanCardActions(registry.getArea(KANBAN_CARD_AREAS.actions), target)

afterEach(() => {
  disposers.splice(0).forEach(dispose => dispose())
  vi.restoreAllMocks()
})

describe('kanban card actions', () => {
  it('runs the chosen entry on the card, with its words and its board', () => {
    const run = vi.fn()
    load('workflows', 'automate', { label: 'Automate this', run })

    actionsFor()[0].run()

    expect(run).toHaveBeenCalledWith(expect.objectContaining({ board: 'shop', body: card.body, title: card.title }))
  })

  it('orders entries by plugin, and leaves out the ones that do not apply or cannot run', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    load('zeta', 'z', { label: 'Z', run: () => undefined })
    load('alpha', 'a', { label: 'A', run: () => undefined })
    load('alpha', 'done-only', { label: 'Only when done', run: () => undefined, when: c => c.status === 'done' })
    load('alpha', 'no-run', { label: 'No run' })
    load('broken', 'when', {
      label: 'Broken',
      run: () => undefined,
      when: () => {
        throw new Error('boom')
      }
    })

    expect(actionsFor().map(action => action.label)).toEqual(['A', 'Z'])
    expect(actionsFor({ ...card, status: 'done' }).map(action => action.label)).toEqual(['A', 'Only when done', 'Z'])
  })

  it('an entry is gone once its plugin is off', () => {
    load('workflows', 'automate', { label: 'Automate this', run: () => undefined })
    disposers.splice(0).forEach(dispose => dispose())

    expect(actionsFor()).toEqual([])
  })
})
