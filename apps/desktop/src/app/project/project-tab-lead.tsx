/**
 * The project a chat works in, first in its column's tab row: the window always says which project is open. Shows
 * nothing for a chat outside a named project.
 */

import { useStore } from '@nanostores/react'

import { Codicon } from '@/components/ui/codicon'
import { $projectTree, projectIdForCwd } from '@/store/projects'
import { $focusedWorkspaceCwd } from '@/store/session-states'

export function ProjectTabLead() {
  const tree = useStore($projectTree)
  const cwd = useStore($focusedWorkspaceCwd)
  const id = projectIdForCwd(cwd || '')
  const project = tree.find(node => node.id === id)

  if (!project || project.isAuto || project.isNoProject) {
    return null
  }

  const color = project.color || 'var(--ui-text-secondary)'

  return (
    <div
      className="flex max-w-56 min-w-0 shrink-0 items-center gap-2 self-center border-r border-(--ui-stroke-tertiary) pr-3 pl-3 [-webkit-app-region:no-drag]"
      data-project-tab-lead={project.id}
      title={project.label}
    >
      <span
        className="grid size-5 shrink-0 place-items-center rounded-md"
        style={{ backgroundColor: `color-mix(in srgb, ${color} 18%, transparent)`, color }}
      >
        <Codicon name={project.icon || 'folder-library'} size="0.75rem" />
      </span>
      <span className="min-w-0 truncate text-[0.8125rem] font-semibold text-foreground">{project.label}</span>
    </div>
  )
}
