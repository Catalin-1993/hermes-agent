/**
 * What every Portfolio page is built from. The layout is a trading terminal's: panels without borders or
 * shadows, set 6px apart on a darker ground, so the gaps draw the structure; dense type, 28px controls.
 * Colours stay the app's own tokens, so the page follows the theme.
 */

import { cn } from '@hermes/plugin-sdk'
import type { ComponentProps, ReactNode } from 'react'

/** A title or the portfolio's value: the theme's display face, upright. Brain sets it in its one typeface
 *  (`./portfolio.css`). */
export const DISPLAY = 'pf-display font-[family-name:var(--dt-font-display)] font-normal'

/** A panel: the app's surface on the page's darker ground, 8px corners, no border and no shadow. */
export const CARD = 'pf-card not-prose relative flex min-w-0 flex-col gap-0 rounded-lg bg-(--card-surface) p-0'

/** The ground the panels sit on: a step darker than a panel, in both themes, so the 6px gaps read as lines. */
export const GROUND =
  'bg-[color-mix(in_srgb,var(--ui-base)_4%,var(--ui-surface-background))] dark:bg-[color-mix(in_srgb,#000_45%,var(--ui-surface-background))]'

/** The space between panels, everywhere: rows and columns alike. */
export const GAP = 'gap-1.5'

/**
 * The Portfolio's scroll area is the `pf` container: every size below follows the room the page
 * actually has — the window less whichever side panels are open — never the window's own width.
 */
export const PAGE_CONTAINER = '@container/pf'

/** A panel's side inset: 12px when the page is narrow, 16px once it has room. */
export const INSET = 'px-3 @2xl/pf:px-4'

/** A main-column card's padding: every card's content starts on the same edge. */
export const CARD_PAD = cn(INSET, 'py-3')

/** A side-column card's padding: the narrow cards beside the main column. */
export const CARD_PAD_SM = 'p-3'

/** The 1px-divided cells of a stat strip or a table head share this hairline. */
export const HAIRLINE = 'border-(--card-well-stroke)'

export const H2 = 'm-0 text-[0.8125rem] leading-snug font-semibold text-(--ui-text-primary)'
export const H2_LARGE = 'm-0 text-[0.875rem] leading-snug font-semibold text-(--ui-text-primary)'
export const MUTED = 'text-(--ui-text-tertiary)'

/**
 * A figure inside a card — label, value, a line under it — drawn flat: a hairline above it and
 * whitespace around it, never a box of its own inside the card's box.
 */
export const FIGURE = cn('flex min-w-0 flex-col gap-0.5 border-t pt-2', 'border-(--card-well-stroke)')

/** The soft fill behind a gain or a loss: the pill that carries a change. */
export const toneFill = (value: number) =>
  value > 0
    ? 'bg-[color-mix(in_srgb,var(--ui-green)_12%,transparent)]'
    : value < 0
      ? 'bg-[color-mix(in_srgb,var(--ui-red)_12%,transparent)]'
      : 'bg-(--card-well)'

/** A flat button, 28px high: a tinted fill that deepens on hover, no outline. `BTN_PRIMARY` is a card's main action. */
export const BTN =
  'inline-flex h-7 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-md bg-(--card-well) px-2.5 text-[0.78125rem] font-medium text-(--ui-text-primary) transition-colors hover:bg-[color-mix(in_srgb,var(--ui-base)_8%,transparent)] disabled:cursor-not-allowed disabled:opacity-50 aria-pressed:bg-[color-mix(in_srgb,var(--ui-accent)_18%,transparent)]'

export const BTN_PRIMARY =
  'inline-flex h-7 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-md bg-(--ui-text-primary) px-3 text-[0.78125rem] font-semibold text-(--ui-bg-editor,var(--card-surface)) transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50'

/** An input, select or textarea: 28px, a well fill, an outline only while focused. */
export const FIELD =
  'h-7 w-full min-w-0 rounded-md border border-transparent bg-(--card-well) px-2.5 text-[0.78125rem] text-(--ui-text-primary) placeholder:text-(--ui-text-tertiary) focus:outline-none focus-visible:border-(--ui-text-quaternary)'

export const LABEL = 'text-[0.71875rem] text-(--ui-text-tertiary)'

/**
 * The working pages' two columns: the main one, and a side column of a terminal's width at its right. They
 * stay side by side down to a 768px page — a half screen with a panel open — and only stack below that.
 */
export const COLUMNS = cn('grid items-start @2xl/pf:grid-cols-[minmax(0,1fr)_clamp(14.5rem,27cqi,21rem)]', GAP)

/** One column of `COLUMNS`: its panels stacked, the same gap apart. */
export const STACK = cn('flex min-w-0 flex-col', GAP)

export function Columns({ main, side }: { main: ReactNode; side: ReactNode }) {
  return (
    <div className={COLUMNS}>
      <div className={STACK}>{main}</div>
      <div className={STACK}>{side}</div>
    </div>
  )
}

/** The page's head, one compact row: the serif title, its line beside it, the page's own controls at the right. */
export function PageHeader({
  children,
  subtitle,
  title
}: {
  children?: ReactNode
  subtitle: ReactNode
  title: string
}) {
  return (
    <header className="pf-header flex min-h-8 flex-wrap items-center justify-between gap-x-4 gap-y-1.5 px-1">
      <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-0.5">
        <h1
          className={cn(
            DISPLAY,
            'pf-title m-0 text-[1.375rem] leading-none tracking-[-0.01em] text-(--ui-text-primary)'
          )}
        >
          {title}
        </h1>
        <p className={cn('m-0 text-[0.75rem]', MUTED)}>{subtitle}</p>
      </div>
      {children}
    </header>
  )
}

/** A card's title row: the title (and an optional line under it) at the left, its action at the right. */
export function CardHead({
  children,
  large = false,
  subtitle,
  title
}: {
  children?: ReactNode
  large?: boolean
  subtitle?: ReactNode
  title: ReactNode
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div className="flex min-w-0 flex-col gap-0.5">
        <h2 className={large ? H2_LARGE : H2}>{title}</h2>
        {subtitle && <p className={cn('m-0 text-[0.75rem] leading-snug', MUTED)}>{subtitle}</p>}
      </div>
      {children}
    </div>
  )
}

/** A small round number beside a title. */
export function CountPill({ children }: { children: ReactNode }) {
  return (
    <span className="rounded bg-(--card-well) px-1.5 py-px text-[0.6875rem] font-medium tabular-nums text-(--ui-text-secondary)">
      {children}
    </span>
  )
}

/** A dashed block that says there is nothing here yet. */
export function EmptyDashed({ children, className }: ComponentProps<'div'>) {
  return (
    <div
      className={cn(
        'flex items-center gap-2.5 rounded-md bg-(--card-well) px-3 py-2.5 text-[0.78125rem] leading-relaxed text-(--ui-text-secondary)',
        className
      )}
    >
      {children}
    </div>
  )
}

/** A quiet note: how something works, where a file lives — small muted text, no box around it. */
export function Note({ children, className }: ComponentProps<'div'>) {
  return <div className={cn('text-[0.71875rem] leading-relaxed', MUTED, className)}>{children}</div>
}
