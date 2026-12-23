/**
 * For you's parts: on the left a short to-do list (what kind of thing, the title, the question in a line; the first
 * says "Start here"), in the middle the chosen one in full with the box that settles it under it — a "What to do"
 * line and the buttons — and the conversation with the agent beside it.
 */

import { atom, Button, cn, Codicon } from '@hermes/plugin-sdk'
import type { CSSProperties, ReactNode } from 'react'

import { INBOX } from './inbox-copy'
import type { InboxItem } from './inbox-model'
import type { InboxKind } from './inbox-model'
import { tint, TONE } from './tones'
import { AgentName, ago, Avatar, type KanbanText } from './ui'

/** A task the Inbox should open on next (set by the Chat's "Answer in Inbox"); cleared once the Inbox reads it. */
export const $inboxFocus = atom<null | string>(null)

export const KIND_META: Record<InboxKind, { icon: string; tone: string }> = {
  blocked: { icon: 'error', tone: TONE.red },
  budget: { icon: 'credit-card', tone: TONE.orange },
  problem: { icon: 'warning', tone: TONE.red },
  question: { icon: 'comment-discussion', tone: TONE.blue },
  review: { icon: 'eye', tone: TONE.amber },
  watch: { icon: 'pulse', tone: TONE.violet }
}

/** One line of the Inbox's to-do list: the title with how long ago, then the kind and who asks, then the question. */
export function ListRow({
  active,
  ask,
  first,
  item,
  k,
  onSelect,
  title
}: {
  active: boolean
  ask: string
  first: boolean
  item: InboxItem
  k: KanbanText
  onSelect: () => void
  title: string
}) {
  const meta = KIND_META[item.kind]

  return (
    <li data-inbox-item={item.id}>
      <button
        aria-current={active ? 'true' : undefined}
        className={cn(
          'relative flex w-full cursor-pointer items-start gap-3 rounded-[0.625rem] border px-3 py-2.5 text-left transition-colors',
          active ? 'kanban-surface' : 'border-transparent hover:bg-(--chrome-action-hover)'
        )}
        onClick={onSelect}
        type="button"
      >
        {active && (
          <span
            aria-hidden
            className="kanban-side-line absolute inset-y-2.5 left-0 w-[3px] rounded-full"
            style={{ backgroundColor: meta.tone }}
          />
        )}
        <span className="mt-0.5 size-7 rounded-lg kanban-disc" style={{ '--kanban-tone': meta.tone } as CSSProperties}>
          <Codicon name={meta.icon} size="0.85rem" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="flex items-baseline gap-2">
            <span className="min-w-0 truncate text-[0.8125rem] font-semibold text-foreground">{title}</span>
            {item.since > 0 && (
              <span className="ml-auto shrink-0 text-[0.6875rem] text-(--ui-text-quaternary) tabular-nums">
                {ago(item.since)}
              </span>
            )}
          </span>
          <span className="flex min-w-0 items-center gap-1.5 text-[0.6875rem]">
            <span className="shrink-0 font-semibold" style={{ color: meta.tone }}>
              {k.inbox.badge[item.kind]}
            </span>
            {item.agent && (
              <span className="truncate text-(--ui-text-tertiary)">
                · <AgentName profile={item.agent} />
              </span>
            )}
            {first && (
              <span className="kanban-start ml-auto shrink-0 rounded-md bg-(--kanban-gold) px-1.5 text-[0.625rem] font-semibold text-(--kanban-on-gold)">
                {INBOX.startHere}
              </span>
            )}
          </span>
          {ask && <span className="line-clamp-1 text-[0.75rem] text-(--ui-text-tertiary)">{ask}</span>}
        </span>
      </button>
    </li>
  )
}

/** The chosen thing in full, in the middle: what kind it is and who asks, its title, its details, then the
 *  decision that settles it and the item's place in the queue. */
export function DetailPanel({
  children,
  decision,
  item,
  k,
  later,
  position,
  title
}: {
  children: ReactNode
  /** The box that settles it, under the details. */
  decision?: ReactNode
  item: InboxItem
  k: KanbanText
  later: () => void
  /** Where this item stands in the queue, drawn as the slide's step bar. */
  position: { index: number; total: number }
  title: string
}) {
  const meta = KIND_META[item.kind]

  return (
    <article className="flex min-h-full flex-col gap-6 rounded-xl kanban-surface p-6" data-inbox-detail={item.id}>
      <header className="flex flex-col gap-3">
        <span className="kanban-step text-[0.6875rem] font-semibold tracking-[0.08em] text-(--kanban-gold-ink) uppercase tabular-nums">
          {INBOX.step(position.index + 1, position.total)}
        </span>
        <div className="flex flex-wrap items-center gap-2 text-[0.75rem]">
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 font-semibold"
            style={{ backgroundColor: tint(meta.tone), color: meta.tone }}
          >
            <Codicon name={meta.icon} size="0.8rem" />
            {k.inbox.badge[item.kind]}
          </span>
          {item.agent && (
            <span className="kanban-chip">
              <Avatar name={item.agent} size="0.875rem" />
              <AgentName profile={item.agent} />
            </span>
          )}
          {item.since > 0 && (
            <span className="kanban-chip text-(--ui-text-tertiary)">
              <Codicon name="history" size="0.7rem" />
              {ago(item.since)}
            </span>
          )}
          <Button className="ml-auto" onClick={later} size="xs" variant="ghost">
            <Codicon name="watch" size="0.75rem" />
            {k.inbox.later}
          </Button>
        </div>
        <h2 className="kanban-title text-[1.875rem] leading-[1.15] font-semibold tracking-[-0.03em] text-foreground">
          {title}
        </h2>
        {item.heldBy && (
          <span className="flex items-center gap-1.5 text-[0.75rem] text-(--ui-text-tertiary)">
            <Codicon name="law" size="0.8rem" />
            {k.rules.heldBy(item.heldBy)}
          </span>
        )}
      </header>
      {children}
      {decision}
      {position.total > 1 && (
        <footer className="mt-auto flex items-center gap-3 pt-2" data-inbox-steps="">
          <span className="flex flex-1 gap-1">
            {Array.from({ length: position.total }, (_, step) => (
              <span
                className={cn(
                  'h-1 flex-1 rounded-full',
                  step === position.index
                    ? 'bg-(--kanban-progress)'
                    : step < position.index
                      ? 'bg-(--ui-text-quaternary)'
                      : 'bg-(--ui-bg-quaternary)'
                )}
                key={step}
              />
            ))}
          </span>
          <span className="text-[0.6875rem] text-(--ui-text-tertiary) tabular-nums">
            {position.index + 1} / {position.total}
          </span>
        </footer>
      )}
    </article>
  )
}

/** Under the details: what to do, then the buttons that settle it, set apart in the page's accent. */
export function DecisionBox({ children, item }: { children: ReactNode; item: InboxItem }) {
  const meta = KIND_META[item.kind]

  return (
    <section
      className="kanban-surface relative flex flex-col gap-3 overflow-hidden rounded-xl py-4 pr-5 pl-6"
      data-foryou-decision={item.kind}
    >
      <span
        aria-hidden
        className="kanban-side-line absolute inset-y-3 left-0 w-[3px] rounded-r-full bg-(--kanban-gold)"
      />
      <div className="flex flex-col gap-1">
        <span className="kanban-eyebrow flex items-center gap-1.5">
          <span className="size-1.5 rounded-full" style={{ backgroundColor: meta.tone }} />
          {INBOX.whatToDo}
        </span>
        <p className="text-[0.8125rem] leading-snug text-(--ui-text-secondary)">{INBOX.hint[item.kind]}</p>
      </div>
      {children}
    </section>
  )
}
