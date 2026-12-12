/**
 * The open project, first in the top bar: its mark and name, opening the project menu (new, switch, rename,
 * settings, export, import). It is where "which project am I in" is answered on every page.
 */

import { Codicon } from '@hermes/plugin-sdk'
import { type ComponentPropsWithoutRef, forwardRef } from 'react'

import { BoardSwitcher } from './board-switcher'
import { PROJECT } from './project-copy'
import { ProjectMark } from './project-mark'
import { useProjectMeta } from './project-meta'

/** The trigger itself; forwards its ref and props so the menu can open from it (pointer and keyboard). */
const PillButton = forwardRef<HTMLButtonElement, ComponentPropsWithoutRef<'button'> & { name: string }>(
  function PillButton({ name, ...props }, ref) {
    return (
      <button
        {...props}
        aria-label={PROJECT.switch}
        className="kanban-tab inline-flex h-7 max-w-[14rem] min-w-0 cursor-pointer items-center gap-2 rounded-lg pr-1.5 pl-1 text-[0.8125rem] font-semibold text-foreground transition-colors hover:bg-(--chrome-action-hover) data-[state=open]:bg-(--ui-control-active-background)"
        data-kanban-project-pill=""
        ref={ref}
        type="button"
      >
        <ProjectMark name={name} />
        <span className="min-w-0 truncate">{name}</span>
        <Codicon className="shrink-0 text-(--ui-text-tertiary)" name="chevron-down" size="0.75rem" />
      </button>
    )
  }
)

export function ProjectPill() {
  const meta = useProjectMeta()
  const name = meta?.name || meta?.slug || PROJECT.untitled

  return (
    <BoardSwitcher>
      <PillButton name={name} />
    </BoardSwitcher>
  )
}
