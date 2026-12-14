/** A task's conversation in For you: its comments as messages and its work events as short system lines, in time
 *  order, and whether an answer the owner waits on has come. Pure, so it is tested. */

import type { KanbanComment, KanbanEvent } from './types'

/** Comment authors that are the owner writing from the app. */
const OWNER = new Set(['dashboard', 'desktop', 'owner', 'user', 'you'])

/** Work events worth a line in a conversation (comments are messages already). */
export const EVENT_KINDS = [
  'assigned',
  'blocked',
  'claimed',
  'completed',
  'crashed',
  'created',
  'gave_up',
  'review_requested',
  'timed_out',
  'unblocked'
] as const

export type EventKind = (typeof EVENT_KINDS)[number]

export type ChatLine =
  | { at: number; author: string; body: string; id: string; kind: 'message'; mine: boolean; taskId: string }
  | { at: number; event: EventKind; id: string; kind: 'event'; taskId: string }

export const isOwner = (author: string) => OWNER.has(author.trim().toLowerCase())

export function threadLines(
  taskId: string,
  comments: readonly KanbanComment[],
  events: readonly KanbanEvent[]
): ChatLine[] {
  const known = new Set<string>(EVENT_KINDS)

  const messages: ChatLine[] = comments.map(comment => ({
    at: comment.created_at,
    author: comment.author,
    body: comment.body,
    id: `c${comment.id}`,
    kind: 'message',
    mine: isOwner(comment.author),
    taskId
  }))

  const lines: ChatLine[] = events
    .filter(event => known.has(event.kind))
    .map(event => ({ at: event.created_at, event: event.kind as EventKind, id: `e${event.id}`, kind: 'event', taskId }))

  return [...messages, ...lines].sort((a, b) => a.at - b.at || a.id.localeCompare(b.id))
}

/** A finished task's result is the agent's last word: shown as its message, so a question reads as question → answer. */
export function answerLine(
  taskId: string,
  task: { assignee?: null | string; completed_at?: null | number; result?: null | string; status: string }
): ChatLine | null {
  const body = task.result?.trim()

  if (task.status !== 'done' || !body || !task.assignee) {
    return null
  }

  return { at: task.completed_at ?? 0, author: task.assignee, body, id: 'result', kind: 'message', mine: false, taskId }
}

/** A message the owner has just sent, and whose answer has not come back yet. Kept by the page, not the server:
 *  it paints the message and the "is working on it" row at once, and goes when the answer arrives. */
export interface Pending {
  agent: string
  /** When it was sent (ms). */
  at: number
  /** How many answers (messages from anyone but the owner) the thread already had, so only a new one counts. */
  seen: number
  taskId: string
  text: string
}

/** Automatic notes the board files itself (the decomposer, the dispatcher) are not an agent's answer. */
const isAnswer = (line: ChatLine) => line.kind === 'message' && !line.mine && !/^auto-|^dispatcher$/i.test(line.author)

export const answerCount = (lines: readonly ChatLine[]) => lines.filter(isAnswer).length

/** Whether the thread has an answer newer than the one `pending` was sent after. */
export const isAnswered = (pending: Pending, lines: readonly ChatLine[]) => answerCount(lines) > pending.seen

/** Whether the owner's message is already in the thread (so the painted copy can go). */
export const isEchoed = (pending: Pending, lines: readonly ChatLine[]) =>
  lines.some(line => line.kind === 'message' && line.mine && line.body.trim() === pending.text.trim())

/** After this long a waiting row stops promising and says what to check. */
export const SLOW_MS = 90_000
/** After this long it is dropped: whatever is wrong, the thread and the task have the details. */
export const STALE_MS = 20 * 60_000

export type Phase = 'queued' | 'slow' | 'working' | 'you'

/** What the waiting row says, from the task's state: not picked up yet, being worked on, or waiting on the owner. */
export function waitingPhase(status: string | undefined, waitedMs: number): Phase {
  if (status === 'running') {
    return 'working'
  }

  if (status === 'blocked' || status === 'review') {
    return 'you'
  }

  return waitedMs > SLOW_MS ? 'slow' : 'queued'
}
