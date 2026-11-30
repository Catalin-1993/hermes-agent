/**
 * The pieces every part of the dashboard is drawn with: a section whose title leads into its zone, a quiet link
 * at its right, a list row, and a number tile — so each part reads the same and the page stays flat (whitespace and
 * one hairline, never a box in a box).
 */

import { Button, cn, Codicon } from '@hermes/plugin-sdk'
import type { ReactNode } from 'react'

/** The display face plugin pages set their titles in (Workflows, Portfolio). */
export const DISPLAY = 'font-[family-name:var(--dt-font-display)] font-normal'

export function Section({
  action,
  children,
  count,
  onOpen,
  title
}: {
  /** A quiet link or button at the right of the title. */
  action?: ReactNode
  children: ReactNode
  count?: number
  /** The title leads into the section's zone. */
  onOpen?: () => void
  title: string
}) {
  return (
    <section className="flex min-w-0 flex-col gap-2.5">
      <div className="flex min-h-7 items-center gap-2">
        <h2 className="m-0 text-[0.8125rem] font-medium text-(--ui-text-secondary)">
          {onOpen ? (
            <button
              className="-ml-1.5 inline-flex cursor-pointer items-center gap-1 rounded-md px-1.5 py-1 text-(--ui-text-primary) transition-colors hover:bg-(--chrome-action-hover)"
              onClick={onOpen}
              type="button"
            >
              {title}
              <Codicon className="text-(--ui-text-tertiary)" name="chevron-right" size="0.75rem" />
            </button>
          ) : (
            title
          )}
        </h2>
        {count ? (
          <span className="rounded-full bg-[color-mix(in_srgb,var(--ui-yellow)_18%,transparent)] px-1.5 text-[0.6875rem] font-semibold text-(--ui-yellow) tabular-nums">
            {count}
          </span>
        ) : null}
        <span className="flex-1" />
        {action}
      </div>
      {children}
    </section>
  )
}

/** A quiet link at the right of a section title. */
export function SectionLink({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <Button className="text-(--ui-text-tertiary)" onClick={onClick} size="sm" variant="ghost">
      {children}
    </Button>
  )
}

/** One row of a list: a lead, a title over a quiet line, and what it offers at the right. */
export function Row({
  end,
  lead,
  line,
  title
}: {
  end?: ReactNode
  lead?: ReactNode
  line?: ReactNode
  title: ReactNode
}) {
  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 border-t border-(--ui-stroke-tertiary) py-2.5 first:border-t-0">
      {lead ?? <span />}
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="truncate text-[0.8125rem] font-medium text-(--ui-text-primary)">{title}</span>
        {line ? <span className="truncate text-[0.75rem] text-(--ui-text-tertiary)">{line}</span> : null}
      </span>
      {end ?? <span />}
    </li>
  )
}

/** A small square mark before a row: an icon in a tone. */
export function Mark({ icon, tone }: { icon: string; tone?: string }) {
  return (
    <span
      className={cn(
        'grid size-8 place-items-center rounded-lg bg-(--ui-bg-quaternary)',
        tone ?? 'text-(--ui-text-secondary)'
      )}
    >
      <Codicon name={icon} size="0.9375rem" />
    </span>
  )
}

/** One of the project's numbers. */
export function NumberTile({ label, of, tone, value }: { label: string; of?: string; tone?: string; value: number }) {
  return (
    <div className="flex flex-col gap-1.5 rounded-xl bg-(--ui-bg-elevated) px-4 py-3.5">
      <span className={cn('truncate text-[0.75rem]', tone ?? 'text-(--ui-text-tertiary)')}>{label}</span>
      <span className="text-[1.75rem] leading-none font-medium text-(--ui-text-primary) tabular-nums">
        {value}
        {of ? <span className="ml-1.5 text-[0.8125rem] font-normal text-(--ui-text-tertiary)">{of}</span> : null}
      </span>
    </div>
  )
}

/** The quiet line a section shows when it has nothing to list. */
export function Quiet({ children }: { children: ReactNode }) {
  return <p className="m-0 text-[0.75rem] text-(--ui-text-tertiary)">{children}</p>
}
