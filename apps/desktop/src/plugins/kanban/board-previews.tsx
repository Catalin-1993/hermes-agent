/**
 * What a card on the Board shows beyond its title. In "Needs you": the agent's ask in a line or two and the
 * decision right there — approve, answer or unblock with the same writes For you uses, or open it there in full.
 * In "In progress": how far along the checklist the agent is.
 */

import { Button, Codicon } from '@hermes/plugin-sdk'
import { type MouseEvent, useState } from 'react'

import { $boardView } from './api'
import { CHAT } from './chat-copy'
import { approvalKind } from './chat-room-model'
import { parseDecision } from './decision-model'
import { $inboxFocus } from './inbox-card'
import { useDecide } from './inbox-writes'
import { BOARD_COPY } from './stage-copy'
import { columnMeta, type KanbanTask } from './types'

const openForYou = (taskId: string) => {
  $inboxFocus.set(taskId)
  $boardView.set('inbox')
}

/** Buttons on a draggable card: a press acts, it neither opens the card nor starts a drag. */
const stop = (event: MouseEvent) => event.stopPropagation()

export function NeedsPreview({ task }: { task: KanbanTask }) {
  const decide = useDecide()
  const [busy, setBusy] = useState(false)
  const kind = approvalKind(task)

  if (!kind) {
    return null
  }

  const said = parseDecision(task.latest_summary || task.body)
  const ask = said.ask || said.report || task.latest_summary || ''
  const tone = columnMeta(task.status).tone

  const run = async (write: () => Promise<boolean>) => {
    setBusy(true)
    await write()
    setBusy(false)
  }

  return (
    <div className="flex flex-col gap-2" data-board-preview={kind} onClick={stop} onMouseDown={stop}>
      {ask && (
        <p
          className="line-clamp-3 rounded-md border-l-2 bg-(--ui-bg-quinary) px-2.5 py-1.5 text-[0.75rem] leading-snug text-(--ui-text-secondary)"
          style={{ borderLeftColor: tone }}
        >
          {ask}
        </p>
      )}
      {kind === 'blocked' && task.block_kind && !ask && (
        <p className="text-[0.75rem] text-(--ui-text-tertiary)">{BOARD_COPY.blockedBy(task.block_kind)}</p>
      )}
      <div className="flex flex-wrap items-center gap-1.5">
        {kind === 'review' && (
          <Button disabled={busy} onClick={() => void run(() => decide.approve(task.id, ''))} size="xs">
            <Codicon name="check" size="0.75rem" />
            {CHAT.approval.approve}
          </Button>
        )}
        {kind === 'question' && (
          <Button onClick={() => openForYou(task.id)} size="xs">
            <Codicon name="reply" size="0.75rem" />
            {BOARD_COPY.answer}
          </Button>
        )}
        {kind === 'blocked' && (
          <Button
            disabled={busy}
            onClick={() => void run(() => decide.unblock(task.id, ''))}
            size="xs"
            variant="outline"
          >
            <Codicon name="debug-continue" size="0.75rem" />
            {CHAT.approval.unblock}
          </Button>
        )}
        <Button onClick={() => openForYou(task.id)} size="xs" variant="ghost">
          {BOARD_COPY.details}
        </Button>
      </div>
    </div>
  )
}

/** The checklist's progress as a thin bar with the count, for a card an agent is working on. */
export function RunProgress({ task }: { task: KanbanTask }) {
  const progress = task.progress

  if (!progress || progress.total <= 0) {
    return null
  }

  const share = Math.min(100, Math.round((progress.done / progress.total) * 100))

  return (
    <div className="flex items-center gap-2 text-[0.625rem] text-(--ui-text-tertiary) tabular-nums">
      <span className="h-1 flex-1 overflow-hidden rounded-full bg-(--ui-bg-quaternary)">
        <span
          className="block h-full rounded-full"
          style={{ backgroundColor: columnMeta('running').tone, width: `${share}%` }}
        />
      </span>
      {progress.done}/{progress.total}
    </div>
  )
}
