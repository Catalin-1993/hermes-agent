/**
 * "Automate this" on a Kanban card: a new workflow named after the card, started by hand, with one agent step
 * whose task is the card's words — then the Workflows page, open on it. Studio, when it is on, keeps the owner
 * in its Automations tab (it opens a Workflows address there).
 *
 * Which workflow the page shows lives here, in `$openWorkflowId`, so a workflow made away from the page (from a
 * card, before the page ever mounted) is the one it opens on.
 */

import { atom, host, type KanbanCardActionTarget, queryClient } from '@hermes/plugin-sdk'

import { createWorkflow, keys } from './api'

export const WORKFLOWS_ROUTE = '/workflows'

/** The same page behind the sidebar's Automations row, which stands in for Scheduled jobs. Its own address, so
 *  Studio (which opens `/workflows` inside its Work zone) leaves it a page of its own. */
export const AUTOMATIONS_ROUTE = '/automations'

/** The workflow the page shows; null leaves the choice to the page (the most recent). */
export const $openWorkflowId = atom<null | string>(null)

/** What the card asks for, as the agent step's task: its title, then its description. */
export function cardTask(card: Pick<KanbanCardActionTarget, 'body' | 'title'>): string {
  return [card.title.trim(), card.body.trim()].filter(Boolean).join('\n\n')
}

export async function automateCard(card: KanbanCardActionTarget): Promise<void> {
  try {
    const detail = await createWorkflow(card.title.trim(), cardTask(card))

    queryClient.setQueryData(keys.workflow(detail.id), detail)
    await queryClient.invalidateQueries({ queryKey: keys.list })
    $openWorkflowId.set(detail.id)
    host.navigate(WORKFLOWS_ROUTE)
  } catch (error) {
    host.notify({ kind: 'error', message: error instanceof Error ? error.message : String(error) })
  }
}
