/**
 * Brain (Pro Mode): what a page of the side panel is made of. Activity is drawn with it, and a project's own page through
 * the plugin SDK, so the two share one column, one kind of title and one kind of row (pane-page.css has the measures).
 */

import './pane-page.css'

import { useStore } from '@nanostores/react'
import type { ComponentProps, ReactNode } from 'react'

import { Codicon } from '@/components/ui/codicon'
import { cn } from '@/lib/utils'
import { $showsAdvancedChrome } from '@/store/interface-mode'

export function PanePage({ children, className, ...rest }: ComponentProps<'section'>) {
  // Simple mode draws no tab row over the panel, so the page's own top edge moves the window.
  const tabRow = useStore($showsAdvancedChrome)

  return (
    <section className={cn('pane-page', className)} data-top-drag={tabRow ? undefined : ''} {...rest}>
      {children}
    </section>
  )
}

export interface PaneOpen {
  open: boolean
  toggle: () => void
}

interface PaneBlockProps extends Omit<ComponentProps<'section'>, 'title'> {
  /** What closes the title's line: a count, a link, a choice. */
  aside?: ReactNode
  /** Its title opens and folds it. */
  fold?: PaneOpen
  title: string
}

/** A title and what stands under it. */
export function PaneBlock({ aside, children, fold, title, ...rest }: PaneBlockProps) {
  return (
    <section className="pane-block" {...rest}>
      <header className="pane-block-head">
        <h3 className="pane-block-title">
          {fold ? (
            <button aria-expanded={fold.open} onClick={fold.toggle} type="button">
              {title}
              <Codicon name="chevron-down" />
            </button>
          ) : (
            title
          )}
        </h3>
        {aside ? <div className="pane-block-aside">{aside}</div> : null}
      </header>
      {(fold?.open ?? true) && children}
    </section>
  )
}

/** Words that act, at the end of a title or under a list. */
export function PaneLink({ children, className, ...rest }: ComponentProps<'button'>) {
  return (
    <button className={cn('pane-link', className)} type="button" {...rest}>
      {children}
    </button>
  )
}

/** What a page asks you to press: `lead` for the one step it is all about. */
export function PaneAct({ children, className, lead, ...rest }: ComponentProps<'button'> & { lead?: boolean }) {
  return (
    <button className={cn('pane-act', className)} data-lead={lead || undefined} type="button" {...rest}>
      {children}
    </button>
  )
}

/** How much of something is done: the bar, and the same in words. */
export function PaneMeter({ done, label, total }: { done: number; label: string; total: number }) {
  return (
    <div className="pane-meter">
      <span
        aria-label={label}
        aria-valuemax={total}
        aria-valuemin={0}
        aria-valuenow={done}
        className="pane-meter-bar"
        role="progressbar"
      >
        <span style={{ inlineSize: `${(done / total) * 100}%` }} />
      </span>
      <span aria-hidden>{label}</span>
    </div>
  )
}

/** A block's own list, one thing a line. */
export function PaneLines({ className, ...rest }: ComponentProps<'ul'>) {
  return <ul className={cn('pane-lines', className)} {...rest} />
}

interface PaneLineProps {
  children: ReactNode
  /** What is set right on the line (a switch), beside what the line opens. */
  control?: ReactNode
  /** What it is, in the marks' column. */
  mark?: ReactNode
  /** What closes the line. */
  meta?: ReactNode
  /** The one that counts right now: in full ink. */
  now?: boolean
  onClick?: () => void
}

export function PaneLine({ children, control, mark, meta, now, onClick }: PaneLineProps) {
  const line = (
    <>
      {mark && (
        <span aria-hidden className="pane-line-mark">
          {mark}
        </span>
      )}
      <span className="pane-line-text">{children}</span>
      {meta && <span className="pane-line-meta">{meta}</span>}
    </>
  )

  return (
    <li>
      {onClick ? (
        <button className="pane-line" data-now={now || undefined} onClick={onClick} type="button">
          {line}
        </button>
      ) : (
        <div className="pane-line" data-now={now || undefined}>
          {line}
        </div>
      )}
      {control}
    </li>
  )
}

/** Everything else a page has to say, one row each with a hairline between two. */
export function PaneRows({ className, ...rest }: ComponentProps<'ul'>) {
  return <ul className={cn('pane-rows', className)} {...rest} />
}

interface PaneRowProps {
  /** What it opens, right under it. */
  children?: ReactNode
  /** It opens and folds; without it the row leads where `onClick` does. */
  fold?: PaneOpen
  label: string
  /** Its own glyph where it leads out of the panel. */
  leads?: 'here' | 'out'
  onClick?: () => void
  value?: ReactNode
}

export function PaneRow({ children, fold, label, leads = 'here', onClick, value }: PaneRowProps) {
  const press = fold?.toggle ?? onClick

  const row = (
    <>
      <span className="pane-row-label">{label}</span>
      {value !== undefined && <span className="pane-row-value">{value}</span>}
      {press && <Codicon name={leads === 'out' ? 'link-external' : 'chevron-right'} />}
    </>
  )

  return (
    <li>
      {press ? (
        <button aria-expanded={fold?.open} className="pane-row" onClick={press} type="button">
          {row}
        </button>
      ) : (
        <div className="pane-row">{row}</div>
      )}
      {fold?.open && <div className="pane-row-body">{children}</div>}
    </li>
  )
}
