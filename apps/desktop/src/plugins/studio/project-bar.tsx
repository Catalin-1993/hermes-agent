/**
 * What sits above a step's page while a project is open: the project, the four steps with the one reached
 * marked, and — on the step the project has reached — the one action that moves it on. A beginner always sees
 * where they are and what comes next; any step can still be opened from here.
 */

import { Button, cn, Codicon, useMutation, useQueryClient } from '@hermes/plugin-sdk'

import { PROJECT_STEPS, projectsKey, type ProjectStep, type StudioProject, updateProject } from './api'
import { type StudioCopy, useStudioCopy } from './copy'
import { openTab } from './navigation'
import { openBoard } from './project'
import { TABS } from './tabs'

const ICON = Object.fromEntries(TABS.map(tab => [tab.id, tab.icon]))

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

function StepChip({
  copy,
  here,
  reached,
  step
}: {
  copy: StudioCopy
  here: boolean
  reached: 'after' | 'at' | 'before'
  step: ProjectStep
}) {
  return (
    <button
      aria-current={here ? 'step' : undefined}
      className={cn(
        'flex cursor-pointer items-center gap-1 rounded-md px-1.5 py-0.5 text-[0.75rem] transition-colors hover:bg-(--chrome-action-hover)',
        here
          ? 'text-(--ui-text-primary)'
          : reached === 'after'
            ? 'text-(--ui-text-tertiary)'
            : 'text-(--ui-text-secondary)'
      )}
      onClick={() => openTab(step)}
      type="button"
    >
      <Codicon
        className={cn('shrink-0', reached === 'before' && 'text-(--ui-green)')}
        name={reached === 'before' ? 'check' : ICON[step]}
        size="0.75rem"
      />
      {copy.tabs[step]}
    </button>
  )
}

export function ProjectBar({ project, tab }: { project: StudioProject; tab: ProjectStep }) {
  const copy = useStudioCopy()
  const queryClient = useQueryClient()
  const at = PROJECT_STEPS.indexOf(project.step)
  const next = PROJECT_STEPS[at + 1]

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

  return (
    <div
      className="flex h-10 shrink-0 items-center gap-3 border-b border-(--ui-stroke-tertiary) px-4"
      data-studio-project-bar=""
    >
      <span className="flex min-w-0 items-center gap-2 text-[0.8125rem] font-medium text-(--ui-text-primary)">
        <ProjectDot color={project.color} />
        <span className="truncate">{project.name}</span>
      </span>
      <span className="shrink-0 text-[0.75rem] text-(--ui-text-tertiary)">
        {copy.bar.step(at + 1, PROJECT_STEPS.length)}
      </span>
      <nav aria-label={copy.home.stepsLabel} className="flex min-w-0 items-center gap-0.5">
        {PROJECT_STEPS.map((step, index) => (
          <StepChip
            copy={copy}
            here={step === tab}
            key={step}
            reached={index < at ? 'before' : index === at ? 'at' : 'after'}
            step={step}
          />
        ))}
      </nav>
      <span className="flex-1" />
      {tab === project.step && next && (
        <Button disabled={advance.isPending} onClick={() => advance.mutate(next)} size="sm" variant="secondary">
          {copy.bar.next(copy.tabs[next])}
          <Codicon name="arrow-right" size="0.75rem" />
        </Button>
      )}
    </div>
  )
}
