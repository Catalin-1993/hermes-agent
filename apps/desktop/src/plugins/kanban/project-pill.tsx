/**
 * The open project, first in the top bar: its mark and name, opening the project menu (switch, all projects,
 * new, rename, settings, export, import). It is where "which project am I in" is answered on every page.
 */

import { Codicon, profileColor, profileColorSoft } from '@hermes/plugin-sdk'
import { type ComponentPropsWithoutRef, forwardRef } from 'react'

import { $projectsHome } from './api'
import { BoardSwitcher } from './board-switcher'
import { PROJECT } from './project-copy'
import { useProjectMeta } from './project-meta'

const initials = (name: string) =>
  name
    .trim()
    .split(/[\s_\-./]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part[0])
    .join('')
    .toUpperCase() || '?'

/** The project's square mark: its initials in the identity hue the app gives the same name elsewhere. */
export function ProjectMark({ name, size = '1.25rem' }: { name: string; size?: string }) {
  const color = profileColor(name)

  return (
    <span
      aria-hidden
      className="grid shrink-0 place-items-center rounded-[0.3125rem] text-[0.5625rem] font-bold tracking-tight"
      style={{
        backgroundColor: color ? profileColorSoft(color, 24) : 'var(--ui-bg-quaternary)',
        color: color ?? 'var(--ui-text-secondary)',
        height: size,
        width: size
      }}
    >
      {initials(name)}
    </span>
  )
}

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
    <BoardSwitcher onAllProjects={() => $projectsHome.set(true)}>
      <PillButton name={name} />
    </BoardSwitcher>
  )
}
