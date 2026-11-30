/**
 * The action the open place offers in Studio's header, beside its tabs: on the step the project has reached, the
 * one that moves it on ("Done, go to Work"); on Results, what a result becomes — a Data report of the finished
 * work, and the project in its Library folder. Nothing else: the steps themselves (and which are done) are the
 * header's tabs, and the project is the menu at their head.
 */

import { Button, Codicon, useMutation, useQueryClient } from '@hermes/plugin-sdk'

import { PROJECT_STEPS, projectsKey, type ProjectStep, type StudioProject, updateProject } from './api'
import { type StudioCopy, useStudioCopy } from './copy'
import { openTab } from './navigation'
import { openBoard } from './project'
import { useMakeReport, useReportAvailable, useSaveToLibrary } from './save-hooks'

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

/** A header action: its icon always, its words when the header has room for them. */
function Action({
  disabled,
  icon,
  label,
  onClick,
  variant = 'ghost'
}: {
  disabled?: boolean
  icon: string
  label: string
  onClick: () => void
  variant?: 'ghost' | 'secondary'
}) {
  return (
    <Button
      aria-label={label}
      className="shrink-0 [-webkit-app-region:no-drag]"
      disabled={disabled}
      onClick={onClick}
      size="sm"
      title={label}
      variant={variant}
    >
      <Codicon name={icon} size="0.75rem" />
      <span className="hidden @[52rem]/studio-tabs:inline">{label}</span>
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
      variant="secondary"
    />
  )
}

function ResultActions({ copy, project }: { copy: StudioCopy; project: StudioProject }) {
  const report = useReportAvailable()
  const ask = useMakeReport(project)
  const save = useSaveToLibrary(project)

  return (
    <>
      {report && (
        <Action disabled={ask.isPending} icon="graph" label={copy.results.makeReport} onClick={() => ask.mutate()} />
      )}
      <Action
        disabled={save.isPending}
        icon="library"
        label={save.isPending ? copy.results.saving : copy.results.save}
        onClick={() => save.mutate()}
        variant="secondary"
      />
    </>
  )
}

export function ProjectActions({ project, tab }: { project: StudioProject; tab: ProjectStep }) {
  const copy = useStudioCopy()

  return (
    <>
      {tab === 'results' && <ResultActions copy={copy} project={project} />}
      {tab === project.step && <NextStep copy={copy} project={project} />}
    </>
  )
}
