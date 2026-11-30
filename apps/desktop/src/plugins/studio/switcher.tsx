/**
 * The project menu at the head of Studio's tabs: which project is open, the others to switch to, and New
 * project. Choosing one opens its Kanban board in the Work tab.
 */

import {
  Button,
  Codicon,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@hermes/plugin-sdk'

import { useStudioCopy } from './copy'
import { $newProjectOpen, selectProject, useProjects } from './project'
import { ProjectDot } from './project-actions'

export function ProjectSwitcher() {
  const copy = useStudioCopy()
  const { current, projects } = useProjects()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          aria-label={copy.switcher.label}
          className="max-w-48 shrink-0 [-webkit-app-region:no-drag]"
          size="sm"
          variant="ghost"
        >
          {current && <ProjectDot color={current.color} />}
          <span className="truncate">{current ? current.name : copy.switcher.none}</span>
          <Codicon className="shrink-0" name="chevron-down" size="0.75rem" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-56">
        {projects.map(project => (
          <DropdownMenuItem key={project.id} onSelect={() => selectProject(project)}>
            <ProjectDot color={project.color} />
            <span className="min-w-0 flex-1 truncate">{project.name}</span>
            <span className="text-[0.6875rem] text-(--ui-text-tertiary)">{copy.tabs[project.step]}</span>
            {project.id === current?.id && <Codicon className="shrink-0" name="check" size="0.75rem" />}
          </DropdownMenuItem>
        ))}
        {projects.length > 0 && <DropdownMenuSeparator />}
        <DropdownMenuItem onSelect={() => $newProjectOpen.set(true)}>
          <Codicon name="add" size="0.75rem" />
          {copy.switcher.newProject}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
