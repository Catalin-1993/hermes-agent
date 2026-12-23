/** Home's building blocks: a panel with its header and link, a segmented bar whose parts explain themselves on
 *  hover, the rows of a rich tooltip, and a sparkline. Tokens only; tones come from the board's status colours. */

import { Button, cn, Codicon, Tip } from '@hermes/plugin-sdk'
import type { ReactNode } from 'react'

import { type Fold, useFold } from './panel-fold'

export const PANEL = 'flex min-w-0 flex-col rounded-xl kanban-surface'

/** The small square that names a panel at a glance, ahead of its title. */
export function PanelIcon({ name }: { name: string }) {
  return (
    <span className="kanban-panel-icon grid size-5 shrink-0 place-items-center rounded-md bg-(--ui-bg-quaternary) text-(--ui-text-secondary)">
      <Codicon name={name} size="0.75rem" />
    </span>
  )
}

/** The chevron that folds a block to its title bar and opens it again. */
export function FoldButton({ fold, title }: { fold: Fold; title: string }) {
  return (
    <button
      aria-expanded={!fold.folded}
      aria-label={title}
      className="-ml-1 grid size-5 shrink-0 cursor-pointer place-items-center rounded text-(--ui-text-tertiary) transition-colors hover:bg-(--chrome-action-hover) hover:text-foreground"
      onClick={fold.toggle}
      type="button"
    >
      <Codicon name={fold.folded ? 'chevron-right' : 'chevron-down'} size="0.75rem" />
    </button>
  )
}

export function Panel({
  action,
  children,
  className,
  count,
  icon,
  title,
  ...rest
}: {
  action?: ReactNode
  children: ReactNode
  className?: string
  count?: number
  icon?: string
  title: string
  [data: `data-${string}`]: string
}) {
  // Inside the project panel a block can fold to this header alone.
  const fold = useFold()
  const folded = fold?.folded ?? false

  return (
    <section className={cn(PANEL, folded ? 'px-4 py-2' : 'gap-3 px-4 py-3.5', className)} {...rest}>
      <header className="flex min-h-6 items-center gap-2.5">
        {fold && <FoldButton fold={fold} title={title} />}
        {icon && <PanelIcon name={icon} />}
        <h3 className="text-[0.8125rem] font-semibold text-foreground">{title}</h3>
        {typeof count === 'number' && count > 0 && (
          <span className="rounded-md bg-(--kanban-gold)/15 px-1.5 text-[0.6875rem] font-semibold tabular-nums text-(--kanban-gold-ink)">
            {count}
          </span>
        )}
        {!folded && <div className="ml-auto flex items-center gap-1">{action}</div>}
      </header>
      {!folded && children}
    </section>
  )
}

/** "All goals →" and the like: a way into a deeper page, in the accent so it reads as a link. */
export function MoreLink({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <Button
      className="kanban-more text-(--kanban-gold-ink) hover:text-(--kanban-gold-ink)"
      onClick={onClick}
      size="xs"
      variant="ghost"
    >
      {label}
      <Codicon name="arrow-right" size="0.75rem" />
    </Button>
  )
}

export interface Segment {
  key: string
  tip?: ReactNode
  tone: string
  value: number
}

/** A thin bar split in parts sized by value; each part tells what it is on hover. Empty = a quiet track. */
export function Segments({ className, parts }: { className?: string; parts: Segment[] }) {
  const shown = parts.filter(part => part.value > 0)

  return (
    <div className={cn('flex h-1.5 gap-0.5 overflow-hidden rounded-full', className)}>
      {shown.length ? (
        shown.map(part => {
          const bar = (
            <span
              className={cn('flex h-full min-w-1', part.tip && 'cursor-help')}
              key={part.key}
              style={{ flexGrow: part.value }}
            >
              <span className="h-full w-full rounded-full" style={{ backgroundColor: part.tone }} />
            </span>
          )

          return part.tip ? (
            <Tip key={part.key} label={part.tip}>
              {bar}
            </Tip>
          ) : (
            bar
          )
        })
      ) : (
        <span className="h-full flex-1 rounded-full bg-(--ui-bg-quaternary)" />
      )}
    </div>
  )
}

/** A rich tooltip: a heading, then label · value rows, each with an optional dot or avatar in front. */
/** A tooltip's card: its text takes the bubble's own ink, which is the page's background colour inverted. */
export function TipCard({ children, title }: { children: ReactNode; title: ReactNode }) {
  return (
    <div className="flex min-w-44 flex-col gap-1 py-0.5 text-[0.75rem]">
      <div className="pb-0.5 font-semibold">{title}</div>
      {children}
    </div>
  )
}

export function TipRow({ label, lead, value }: { label: string; lead?: ReactNode; value: ReactNode }) {
  return (
    <div className="flex items-center gap-2">
      {lead}
      <span className="min-w-0 truncate opacity-75">{label}</span>
      <span className="ml-auto pl-3 font-semibold tabular-nums">{value}</span>
    </div>
  )
}

export const Dot = ({ tone }: { tone: string }) => (
  <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ backgroundColor: tone }} />
)

/** A small trend line, the last point marked. */
export function Sparkline({ tone, values }: { tone: string; values: number[] }) {
  const width = 88
  const height = 28
  const peak = Math.max(1, ...values)
  const step = values.length > 1 ? width / (values.length - 1) : width

  const points = values.map((value, index) => [index * step, height - 3 - (value / peak) * (height - 6)] as const)
  const last = points.at(-1)

  return (
    <svg
      aria-hidden
      className="shrink-0 overflow-visible"
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      width={width}
    >
      <polyline
        fill="none"
        points={points.map(([x, y]) => `${x},${y}`).join(' ')}
        stroke={tone}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.75"
      />
      {last && <circle cx={last[0]} cy={last[1]} fill={tone} r="2.5" />}
    </svg>
  )
}
