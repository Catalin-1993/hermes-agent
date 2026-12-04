/**
 * A simple scheduled job, made as a workflow: a Schedule trigger (every day at 09:00) and one Agent step after
 * it — what a cron routine does, in the place where it can later grow more steps. The schedule becomes a cron
 * job in the backend exactly as a schedule drawn on the canvas does (`plugin_api._sync_triggers`).
 */

import { createWorkflowFrom, type WorkflowDetail, type WorkflowDoc, type WorkflowNode } from './api'
import { newNodeId } from './doc'
import { CARD_W, DEFAULT_CONFIG } from './kinds'

/** Room between the trigger card and the step after it, as the server's starter leaves it. */
const GAP = 76

export function scheduledJobDoc(name: string): WorkflowDoc {
  const trigger: WorkflowNode<'trigger'> = {
    config: { ...DEFAULT_CONFIG.trigger(), type: 'schedule' },
    id: newNodeId(),
    kind: 'trigger',
    title: '',
    x: 0,
    y: 0
  }

  const agent: WorkflowNode<'agent'> = {
    config: DEFAULT_CONFIG.agent(),
    id: newNodeId(),
    kind: 'agent',
    title: '',
    x: CARD_W + GAP,
    y: 0
  }

  return {
    description: '',
    edges: [{ branch: null, id: newNodeId(), source: trigger.id, target: agent.id }],
    name,
    nodes: [trigger, agent] as WorkflowNode[],
    viewport: { x: 0, y: 0, zoom: 1 }
  }
}

export const createScheduledJob = (name: string): Promise<WorkflowDetail> => createWorkflowFrom(scheduledJobDoc(name))
