import type { StageId } from './stage-model'
/** The Board's four stages: their names, what each holds, and their colour (English, like the Kanban views). */
import { columnMeta } from './types'

export const STAGE_COPY: Record<StageId, { help: string; label: string }> = {
  todo: {
    label: 'Up next',
    help: 'Being prepared, or ready and queued. Drop a card here and an agent picks it up when it is free.'
  },
  progress: { label: 'Working', help: 'An agent is working on it now. The dispatcher moves cards here.' },
  needs: {
    label: 'Needs you',
    help: 'Stuck, a question for you, or waiting for your approval. Settle them here or in For you.'
  },
  done: { label: 'Done', help: 'Finished. Cards that depended on it can start.' }
}

export const STAGE_TONE: Record<StageId, string> = {
  todo: columnMeta('ready').tone,
  progress: columnMeta('running').tone,
  needs: 'var(--kanban-gold)',
  done: columnMeta('done').tone
}

/** The words inside the stages: their sub-groups' actions and the cards' inline decisions. */
export const BOARD_COPY = {
  answer: 'Answer',
  /** The small heading over the agent's words on a waiting card. */
  askLabel: { blocked: 'Why it stopped', question: 'The agent asks', review: 'Ready for your review' },
  details: 'Details',
  blockedBy: (kind: string) => `Blocked: ${kind.replace(/_/g, ' ')}`,
  showArchived: 'Show archived',
  hideArchived: 'Hide archived'
}
