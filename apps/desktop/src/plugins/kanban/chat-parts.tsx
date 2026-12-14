/**
 * The pieces For you's conversation shares with the way Hermes' own chat draws one: the waiting row under it, which
 * lines read as one message, and how tall the docked chat bar is.
 */

import { useLayoutEffect, useRef, useState } from 'react'

import type { ChatLine } from './chat-model'
import { Avatar } from './ui'

/** The row under the conversation while an answer is on its way: who it is waiting for, three pulsing dots and
 *  what state the work is in. */
export function Waiting({ agent, text }: { agent: string; text: string }) {
  return (
    <div className="mt-2 flex items-center gap-2.5" data-chat-waiting={agent} role="status">
      <span className="w-6 shrink-0">
        <Avatar name={agent} size="1.5rem" />
      </span>
      <span aria-hidden className="inline-flex gap-1">
        {[0, 1, 2].map(dot => (
          <span
            className="size-1.5 animate-pulse rounded-full bg-(--ui-text-tertiary)"
            key={dot}
            style={{ animationDelay: `${dot * 0.25}s` }}
          />
        ))}
      </span>
      <span className="text-[0.8125rem] text-(--ui-text-tertiary)">{text}</span>
    </div>
  )
}

/** Lines of one author on one task, close together, read as one message: only the first carries the name. */
export function startsGroup(line: ChatLine, prev: ChatLine | undefined) {
  if (!prev || prev.kind !== 'message' || line.kind !== 'message') {
    return true
  }

  return prev.author !== line.author || prev.taskId !== line.taskId || line.at - prev.at > 300
}

/** How tall the docked bar is, so its box (or the thread above it) keeps clear of it whatever the bar's size. */
export function useDockHeight() {
  const box = useRef<HTMLDivElement>(null)
  const [height, setHeight] = useState(0)

  useLayoutEffect(() => {
    const dock = box.current?.querySelector<HTMLElement>('[data-slot="composer-dock"]')

    if (!dock) {
      return
    }

    const observer = new ResizeObserver(() => setHeight(dock.offsetHeight))

    observer.observe(dock)

    return () => observer.disconnect()
  }, [])

  return { box, height }
}
