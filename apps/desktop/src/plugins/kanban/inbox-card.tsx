/**
 * For you's parts: on the left a short to-do list (what kind of thing, the title, the question in a line; the first
 * says "Start here"), in the middle the chosen one in full, and beside the conversation the box that settles it —
 * a "What to do" line and the buttons.
 */

import { atom, Button, cn, Codicon } from '@hermes/plugin-sdk'
import type { ReactNode } from 'react'

import { INBOX } from './inbox-copy'
import type { InboxItem } from './inbox-model'
import type { InboxKind } from './inbox-model'
import { ago, Avatar, type KanbanText } from './ui'

/** A task the Inbox should open on next (set by the Chat's "Answer in Inbox"); cleared once the Inbox reads it. */
export const $inboxFocus = atom<null | string>(null)

export const KIND_META: Record<InboxKind, { icon: string; tone: string }> = {
  blocked: { icon: 'error', tone: '#f87171' },
  budget: { icon: 'credit-card', tone: '#fb923c' },
  problem: { icon: 'warning', tone: '#f87171' },
  question: { icon: 'comment-discussion', tone: '#60a5fa' },
  review: { icon: 'eye', tone: '#fbbf24' },
  watch: { icon: 'pulse', tone: '#a78bfa' }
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
          'relative flex w-full cursor-pointer items-start gap-3 rounded-lg px-3 py-2.5 text-left transition-colors',
          active
            ? 'bg-(--ui-bg-elevated) shadow-[inset_0_0_0_1px_var(--ui-stroke-secondary)]'
            : 'hover:bg-(--chrome-action-hover)'
        )}
        onClick={onSelect}
        type="button"
      >
        {active && (
          <span
            aria-hidden
            className="absolute top-2.5 bottom-2.5 left-0 w-[3px] rounded-full"
            style={{ backgroundColor: meta.tone }}
          />
        )}
        <span
          className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg"
          style={{ backgroundColor: `color-mix(in srgb, ${meta.tone} 14%, transparent)`, color: meta.tone }}
        >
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
            {item.agent && <span className="truncate text-(--ui-text-tertiary)">· {item.agent}</span>}
            {first && (
              <span className="ml-auto shrink-0 rounded bg-(--ui-control-active-background) px-1.5 text-[0.625rem] font-medium text-foreground">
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

/** The chosen thing in full, in the middle: what kind it is and who asks, its title, then its details. Flat on the
 *  page; the decision itself stands beside it, under the conversation with the agent. */
export function DetailPanel({
  children,
  item,
  k,
  later,
  title
}: {
  children: ReactNode
  item: InboxItem
  k: KanbanText
  later: () => void
  title: string
}) {
  const meta = KIND_META[item.kind]

  return (
    <article className="flex flex-col gap-6" data-inbox-detail={item.id}>
      <header className="flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center gap-2 text-[0.75rem]">
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 font-semibold"
            style={{ backgroundColor: `color-mix(in srgb, ${meta.tone} 15%, transparent)`, color: meta.tone }}
          >
            <Codicon name={meta.icon} size="0.8rem" />
            {k.inbox.badge[item.kind]}
          </span>
          {item.agent && (
            <span className="inline-flex items-center gap-1.5 text-(--ui-text-secondary)">
              <Avatar name={item.agent} size="1rem" />
              {item.agent}
            </span>
          )}
          {item.since > 0 && <span className="text-(--ui-text-quaternary)">· {ago(item.since)}</span>}
          <Button className="ml-auto" onClick={later} size="xs" variant="ghost">
            <Codicon name="watch" size="0.75rem" />
            {k.inbox.later}
          </Button>
        </div>
        <h2 className="text-[1.5rem] leading-tight font-semibold tracking-[-0.02em] text-foreground">{title}</h2>
        {item.heldBy && (
          <span className="flex items-center gap-1.5 text-[0.75rem] text-(--ui-text-tertiary)">
            <Codicon name="law" size="0.8rem" />
            {k.rules.heldBy(item.heldBy)}
          </span>
        )}
      </header>
      {children}
    </article>
  )
}

/** Under the conversation: what to do, then the buttons that settle it. */
export function DecisionBox({ children, item }: { children: ReactNode; item: InboxItem }) {
  const meta = KIND_META[item.kind]

  return (
    <div className="flex flex-col gap-2.5" data-foryou-decision={item.kind}>
      <p className="flex items-start gap-2 text-[0.8125rem] leading-snug text-(--ui-text-secondary)">
        <Codicon className="mt-0.5 shrink-0" name="arrow-right" size="0.8rem" style={{ color: meta.tone }} />
        <span>
          <span className="font-semibold text-foreground">{INBOX.whatToDo}: </span>
          {INBOX.hint[item.kind]}
        </span>
      </p>
      {children}
    </div>
  )
}
