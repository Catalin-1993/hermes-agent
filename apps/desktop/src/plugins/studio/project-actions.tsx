/**
 * The one action Studio itself offers in its header, after the front page's own row: on the step the project has
 * reached, the one that moves it on ("Done, go to Work"). What is done to the project as a whole — its report, its
 * Library folder — is in the project menu at the head of the header (switcher.tsx).
 */

import { Button, Codicon, useMutation, useQueryClient } from '@hermes/plugin-sdk'

import { PROJECT_STEPS, projectsKey, type ProjectStep, type StudioProject, updateProject } from './api'
import { type StudioCopy, useStudioCopy } from './copy'
import { openTab } from './navigation'
import { openBoard } from './project'

/** A small mark in the project's colour (or the quiet text colour when it has none). */
export function ProjectDot({ color }: { color: string }) {
  return (
    <span
      aria-hidden
      className="inline-block size-2 shrink-0 rounded-full bg-(--ui-text-tertiary)"
      style={color ? { backgroundColor: color } : undefined}
    />
  )
}

/** A header action: its icon always, its words while the header row has room for them (use-fit.ts). */
function Action({
  disabled,
  icon,
  label,
  onClick
}: {
  disabled?: boolean
  icon: string
  label: string
  onClick: () => void
}) {
  return (
    <Button
      aria-label={label}
      className="shrink-0 [-webkit-app-region:no-drag]"
      disabled={disabled}
      onClick={onClick}
      size="sm"
      title={label}
      variant="secondary"
    >
      <Codicon name={icon} size="0.75rem" />
      <span className="group-data-[tight-action]/fit:hidden">{label}</span>
    </Button>
  )
}

function NextStep({ copy, project }: { copy: StudioCopy; project: StudioProject }) {
  const queryClient = useQueryClient()
  const next = PROJECT_STEPS[PROJECT_STEPS.indexOf(project.step) + 1]

  const advance = useMutation({
    mutationFn: (step: ProjectStep) => updateProject(project.id, { step }),
    onSuccess: moved => {
      void queryClient.invalidateQueries({ queryKey: projectsKey })

      if (moved.step === 'work') {
        openBoard(project.board)
      }

      openTab(moved.step)
    }
  })

  if (!next) {
    return null
  }

  return (
    <Action
      disabled={advance.isPending}
      icon="arrow-right"
      label={copy.bar.next(copy.tabs[next])}
      onClick={() => advance.mutate(next)}
    />
  )
}

export function ProjectActions({ project, tab }: { project: StudioProject; tab: ProjectStep }) {
  const copy = useStudioCopy()

  return tab === project.step ? <NextStep copy={copy} project={project} /> : null
}
