/**
 * What sits above a step's page while a project is open: the project, the four steps with the one reached
 * marked, and — on the step the project has reached — the one action that moves it on. A beginner always sees
 * where they are and what comes next; any step can still be opened from here. On Results, the last step, the
 * bar carries instead what a result becomes: a Data report of the finished work, and the project in the Library.
 */

import { Button, cn, Codicon, host, useMutation, useQueryClient, useRoutePageAvailable } from '@hermes/plugin-sdk'

import { PROJECT_STEPS, projectsKey, type ProjectStep, type StudioProject, updateProject } from './api'
import { type StudioCopy, useStudioCopy } from './copy'
import { openTab } from './navigation'
import { openBoard } from './project'
import { makeReport, saveToLibrary } from './save'
import { TABS } from './tabs'

const ROUTE = Object.fromEntries(TABS.map(tab => [tab.id, tab.route ?? '']))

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
      aria-label={copy.tabs[step]}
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
      {/* On a narrow bar only the open step keeps its name; the others keep their mark. */}
      <span className={cn(!here && 'hidden @[36rem]/project-bar:inline')}>{copy.tabs[step]}</span>
    </button>
  )
}

const errorText = (error: unknown, fallback: string) =>
  error instanceof Error && error.message ? error.message : fallback

/** Results' actions: "Make a report" while Data is on, and "Save to Library". */
function ResultActions({ copy, project }: { copy: StudioCopy; project: StudioProject }) {
  const queryClient = useQueryClient()
  const report = useRoutePageAvailable(ROUTE.results)
  const board = useRoutePageAvailable(ROUTE.idea)

  const ask = useMutation({
    mutationFn: () => makeReport(project, copy),
    onError: error => host.notify({ kind: 'error', message: errorText(error, copy.results.reportFailed) }),
    onSuccess: asked => {
      if (!asked) {
        host.notify({ kind: 'info', message: copy.results.needTwo })
      }
    }
  })

  const save = useMutation({
    mutationFn: () => saveToLibrary(project, copy, { board, report }),
    onError: error => host.notify({ kind: 'error', message: errorText(error, copy.results.saveFailed) }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: projectsKey })
      host.notify({
        action: { label: copy.results.openLibrary, onClick: () => openTab('library') },
        kind: 'success',
        message: copy.results.saved(project.name)
      })
    }
  })

  return (
    <span className="flex shrink-0 items-center gap-1.5">
      {report && (
        <Button
          aria-label={copy.results.makeReport}
          disabled={ask.isPending}
          onClick={() => ask.mutate()}
          size="sm"
          variant="ghost"
        >
          <Codicon name="graph" size="0.75rem" />
          <span className="hidden @[44rem]/project-bar:inline">{copy.results.makeReport}</span>
        </Button>
      )}
      <Button
        aria-label={copy.results.save}
        disabled={save.isPending}
        onClick={() => save.mutate()}
        size="sm"
        variant="secondary"
      >
        <Codicon name="library" size="0.75rem" />
        <span className="hidden @[44rem]/project-bar:inline">
          {save.isPending ? copy.results.saving : copy.results.save}
        </span>
      </Button>
    </span>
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
      className="@container/project-bar flex h-10 shrink-0 items-center gap-3 border-b border-(--ui-stroke-tertiary) px-4"
      data-studio-project-bar=""
    >
      <span className="flex max-w-56 min-w-0 shrink items-center gap-2 text-[0.8125rem] font-medium text-(--ui-text-primary)">
        <ProjectDot color={project.color} />
        <span className="truncate">{project.name}</span>
      </span>
      <span className="hidden shrink-0 text-[0.75rem] text-(--ui-text-tertiary) @[44rem]/project-bar:inline">
        {copy.bar.step(at + 1, PROJECT_STEPS.length)}
      </span>
      <nav aria-label={copy.home.stepsLabel} className="flex shrink-0 items-center gap-0.5">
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
        <Button
          aria-label={copy.bar.next(copy.tabs[next])}
          className="shrink-0"
          disabled={advance.isPending}
          onClick={() => advance.mutate(next)}
          size="sm"
          variant="secondary"
        >
          <span className="hidden @[44rem]/project-bar:inline">{copy.bar.next(copy.tabs[next])}</span>
          <span className="@[44rem]/project-bar:hidden">{copy.tabs[next]}</span>
          <Codicon name="arrow-right" size="0.75rem" />
        </Button>
      )}
      {tab === 'results' && <ResultActions copy={copy} project={project} />}
    </div>
  )
}
