/**
 * The panel on the right of an open automation: its tabs (Settings, Runs, …), the open tab's content and
 * the edge that resizes it. Workflows and routines are both set up here.
 */

import { cn, Codicon } from '@hermes/plugin-sdk'
import { type ReactNode, useRef } from 'react'

import { AsideHandle, useAsideStyle } from './aside-resize'

export interface AsideTab<Id extends string> {
  disabled?: boolean
  icon: string
  id: Id
  label: string
}

export function Aside<Id extends string>({
  children,
  footer,
  onTab,
  tab,
  tabs
}: {
  children: ReactNode
  /** Stays in view under the scrolling content. */
  footer?: ReactNode
  onTab: (id: Id) => void
  tab: Id
  tabs: readonly AsideTab<Id>[]
}) {
  const ref = useRef<HTMLElement>(null)

  return (
    <aside
      className="wf-aside relative flex shrink-0 flex-col border-l border-(--card-well-stroke) bg-(--wf-panel)"
      ref={ref}
      style={useAsideStyle()}
    >
      <AsideHandle aside={ref} />
      <div className="wf-aside-tabs shrink-0 border-b border-(--card-well-stroke) px-3 py-2.5">
        <div
          className="flex min-h-8 gap-px rounded-[9px] bg-(--card-well) p-[3px] shadow-[inset_0_0_0_1px_var(--card-well-stroke)]"
          data-dot-tabs=""
          role="tablist"
        >
          {tabs.map(t => (
            <button
              aria-selected={tab === t.id}
              className={cn(
                'flex h-[26px] min-w-0 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[7px] px-2 text-[0.71875rem] font-medium tracking-[0.005em] transition-colors disabled:cursor-not-allowed disabled:opacity-50',
                tab === t.id
                  ? 'bg-(--card-surface) text-(--ui-text-primary) shadow-[0_1px_2px_rgba(0,0,0,.18),inset_0_0_0_1px_var(--card-stroke)]'
                  : 'text-(--ui-text-tertiary) enabled:hover:text-(--ui-text-primary)'
              )}
              disabled={t.disabled}
              key={t.id}
              onClick={() => onTab(t.id)}
              role="tab"
              type="button"
            >
              <Codicon
                className={cn('shrink-0', tab === t.id ? 'opacity-100' : 'opacity-70')}
                name={t.icon}
                size="0.6875rem"
              />
              <span className="truncate">{t.label}</span>
            </button>
          ))}
        </div>
      </div>
      <div className={cn('relative min-h-0 flex-1 overflow-y-auto', !footer && 'wf-aside-end')}>{children}</div>
      {footer}
    </aside>
  )
}
