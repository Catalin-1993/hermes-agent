// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'

import type { WorkflowNode } from './api'
import { isSimpleJob, scheduledJobDoc } from './scheduled-job'

// A simple scheduled job is shown as a short form; as soon as it is anything more than a schedule and one agent
// step, it is a full workflow again. Notes and text on the canvas change nothing.
describe('isSimpleJob', () => {
  it('is a schedule and one agent step, notes or not', () => {
    const job = scheduledJobDoc('Daily summary')
    const note = { config: { color: 'yellow', text: '' }, id: 'note', kind: 'note', title: '', x: 0, y: 300 }

    expect(isSimpleJob(job)).toBe(true)
    expect(isSimpleJob({ nodes: [...job.nodes, note as WorkflowNode] })).toBe(true)
  })

  it('stops being one with a second step or another trigger', () => {
    const job = scheduledJobDoc('Daily summary')
    const approval = { config: { message: '' }, id: 'ok', kind: 'approval', title: '', x: 700, y: 0 }
    const [trigger, agent] = job.nodes as [WorkflowNode<'trigger'>, WorkflowNode]

    expect(isSimpleJob({ nodes: [...job.nodes, approval as WorkflowNode] })).toBe(false)
    expect(isSimpleJob({ nodes: [{ ...trigger, config: { ...trigger.config, type: 'manual' } }, agent] })).toBe(false)
  })
})
