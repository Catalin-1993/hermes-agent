/**
 * What a card on the Board shows beyond its title. On top, its state as a chip (what it waits for, or how long the
 * agent has been at it). In "Needs you": the agent's words under a small heading and the decision right there —
 * approve, answer or unblock with the same writes For you uses, or open it there in full. In "Working": how far
 * along the checklist the agent is.
 */

import { Button, Codicon } from '@hermes/plugin-sdk'
import type { ReactNode } from 'react'
import { type MouseEvent, useState } from 'react'

import { $boardView } from './api'
import { CHAT } from './chat-copy'
import { parseDecision } from './decision-model'
import { $inboxFocus, KIND_META } from './inbox-card'
import { approvalKind } from './inbox-model'
import { useDecide } from './inbox-writes'
import { BOARD_COPY } from './stage-copy'
import { columnMeta, type KanbanTask } from './types'
import { type ArcState, columnLabel, RunClock, useKanban } from './ui'

export const openForYou = (taskId: null | string) => {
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

  const run = async (write: () => Promise<boolean>) => {
    setBusy(true)
    await write()
    setBusy(false)
  }

  return (
    <div className="flex flex-col gap-2.5" data-board-preview={kind} onClick={stop} onMouseDown={stop}>
      {ask ? (
        <div className="flex flex-col gap-1 rounded-lg bg-(--ui-bg-quinary) px-3 py-2.5">
          <span className="flex items-center gap-1.5 text-[0.625rem] font-semibold tracking-[0.06em] text-(--ui-text-tertiary) uppercase">
            <Codicon name={KIND_META[kind].icon} size="0.7rem" style={{ color: KIND_META[kind].tone }} />
            {BOARD_COPY.askLabel[kind]}
          </span>
          <p className="line-clamp-3 text-[0.75rem] leading-relaxed text-(--ui-text-secondary)">{ask}</p>
        </div>
      ) : (
        kind === 'blocked' &&
        task.block_kind && (
          <p className="text-[0.75rem] text-(--ui-text-tertiary)">{BOARD_COPY.blockedBy(task.block_kind)}</p>
        )
      )}
      <div className="flex flex-wrap items-center gap-1.5">
        {kind === 'review' && (
          <Button
            className="kanban-gold-button"
            disabled={busy}
            onClick={() => void run(() => decide.approve(task.id, ''))}
            size="xs"
          >
            <Codicon name="check" size="0.75rem" />
            {CHAT.approval.approve}
          </Button>
        )}
        {kind === 'question' && (
          <Button className="kanban-gold-button" onClick={() => openForYou(task.id)} size="xs">
            <Codicon name="reply" size="0.75rem" />
            {BOARD_COPY.answer}
          </Button>
        )}
        {kind === 'blocked' && (
          <Button
            disabled={busy}
            onClick={() => void run(() => decide.unblock(task.id, ''))}
            size="xs"
            variant="secondary"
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
        <span className="block h-full rounded-full bg-(--ui-green)" style={{ width: `${share}%` }} />
      </span>
      {progress.done}/{progress.total}
    </div>
  )
}

function Chip({ children, icon, tone }: { children: ReactNode; icon: string; tone: string }) {
  return (
    <span
      className="inline-flex h-5 max-w-full min-w-0 items-center gap-1 rounded-md px-1.5 text-[0.6875rem] font-medium"
      style={{ backgroundColor: `color-mix(in srgb, ${tone} 13%, transparent)`, color: tone }}
    >
      <Codicon className="shrink-0" name={icon} size="0.7rem" />
      <span className="truncate">{children}</span>
    </span>
  )
}

/** The card's state at a glance: what it waits on you for, how long an agent has been on it, or its lane. */
export function CardStatus({ arc, task }: { arc: ArcState | null; task: KanbanTask }) {
  const k = useKanban()
  const kind = approvalKind(task)

  if (kind) {
    return (
      <Chip icon={KIND_META[kind].icon} tone={KIND_META[kind].tone}>
        {k.inbox.badge[kind]}
      </Chip>
    )
  }

  const tone = columnMeta(task.status).tone

  return (
    <Chip icon={arc === 'running' ? 'play-circle' : 'circle-filled'} tone={tone}>
      {arc === 'running' ? <RunClock task={task} /> : columnLabel(k, task.status)}
    </Chip>
  )
}
