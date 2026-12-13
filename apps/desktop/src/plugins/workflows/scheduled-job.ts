/**
 * A simple scheduled job: a workflow that is a Schedule trigger and one Agent step, which the page shows as a
 * short form. New ones are made as routines; a workflow of this shape keeps its form, and can grow more steps.
 */

import type { WorkflowDoc, WorkflowNode } from './api'
import { isVisual } from './kinds'

/** A schedule and exactly one agent step: the page shows it as a short form, not as a set of steps. */
export function isSimpleJob(doc: Pick<WorkflowDoc, 'nodes'>): boolean {
  const steps = doc.nodes.filter(node => !isVisual(node.kind))
  const trigger = steps.find(node => node.kind === 'trigger') as undefined | WorkflowNode<'trigger'>

  return steps.length === 2 && trigger?.config.type === 'schedule' && steps.some(node => node.kind === 'agent')
}
