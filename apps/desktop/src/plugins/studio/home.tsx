/**
 * Studio's Home tab, one calm column: what Studio is for and the one action that starts a project; what
 * waits on the owner across their projects (a card that stopped for them, a run at their approval), each
 * opening the tab where they act on it; their projects, each opening at the step it reached; and, until the
 * first project exists, how the four steps go — each step's row says so when its plugin is off. Once a project is
 * open, Home is that project's dashboard (dashboard.tsx); this page is what Studio shows while none is.
 */

import { Badge, Button, cn, Codicon, RowButton, useQuery, useRoutePageAvailable } from '@hermes/plugin-sdk'
import type { ReactNode } from 'react'

import { fetchWaiting, PROJECT_STEPS, type StudioProject, type WaitingItem, waitingKey } from './api'
import { type StudioCopy, useStudioCopy } from './copy'
import { useZonesCopy } from './copy-zones'
import { openAutomations, openPluginSettings, openTab, openTool } from './navigation'
import { $newProjectOpen, $projectId, openBoard, selectProject, useProjects } from './project'
import { ProjectDot } from './project-actions'
import { STEPS, type StudioTab, toolOf } from './tabs'
import { openCard } from './zone-state'

// The display face plugin pages set their page title in (Workflows, Portfolio).
const DISPLAY = 'font-[family-name:var(--dt-font-display)] font-normal'
const WAITING_POLL_MS = 30_000

type StepId = keyof StudioCopy['steps']

/** One row of a Home list: a lead mark, a title over a quiet line, and what a click does, at the right. */
function HomeRow({
  action,
  lead,
  line,
  onClick,
  title
}: {
  action: ReactNode
  lead: ReactNode
  line: ReactNode
  onClick: () => void
  title: ReactNode
}) {
  return (
    <li>
      <RowButton
        className="group -mx-3 grid w-[calc(100%+1.5rem)] cursor-pointer grid-cols-[2.25rem_minmax(0,1fr)_auto] items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors duration-100 hover:bg-(--chrome-action-hover) focus-visible:outline-hidden focus-visible:ring-[0.1875rem] focus-visible:ring-ring/50"
        onClick={onClick}
      >
        {lead}
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="flex min-w-0 items-center gap-2 text-[0.875rem] font-medium text-(--ui-text-primary)">
            {title}
          </span>
          <span className="truncate text-[0.75rem] text-(--ui-text-tertiary)">{line}</span>
        </span>
        <span className="flex items-center gap-1 text-[0.75rem] text-(--ui-text-tertiary) transition-colors group-hover:text-(--ui-text-secondary)">
          {action}
          <Codicon name="chevron-right" size="0.75rem" />
        </span>
      </RowButton>
    </li>
  )
}

function Tile({ children, tone }: { children: ReactNode; tone?: string }) {
  return (
    <span
      className={cn(
        'grid size-9 place-items-center rounded-lg bg-(--ui-bg-quaternary)',
        tone ?? 'text-(--ui-text-primary)'
      )}
    >
      {children}
    </span>
  )
}

function Section({ children, count, title }: { children: ReactNode; count?: number; title: string }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="m-0 flex items-center gap-2 text-[0.8125rem] font-medium text-(--ui-text-secondary)">
        {title}
        {count ? <Badge variant="warn">{count}</Badge> : null}
      </h2>
      {children}
    </section>
  )
}

function StepRow({ copy, index, tab }: { copy: StudioCopy; index: number; tab: StudioTab }) {
  const tool = toolOf(tab.tool!)
  const available = useRoutePageAvailable(tool.route)
  const id = tab.id as StepId

  return (
    <HomeRow
      action={available ? copy.tabs[tab.id] : copy.off.turnOn}
      lead={
        <Tile tone={available ? undefined : 'text-(--ui-text-tertiary)'}>
          <Codicon name={tab.icon} size="1rem" />
        </Tile>
      }
      line={available ? copy.steps[id].help : copy.off.title(copy.tools[id])}
      onClick={() => (available ? openTab(tab.id) : openPluginSettings(tool.plugin ?? ''))}
      title={
        <>
          <span className="text-(--ui-text-tertiary) tabular-nums">{index + 1}</span>
          <span className="truncate">{copy.steps[id].title}</span>
          {!available && <Badge variant="muted">{copy.off.badge}</Badge>}
        </>
      }
    />
  )
}

const WAIT_ICON: Record<'blocked' | 'review' | 'run', string> = {
  blocked: 'question',
  review: 'eye',
  run: 'type-hierarchy-sub'
}

function WaitingRow({ copy, item, projects }: { copy: StudioCopy; item: WaitingItem; projects: StudioProject[] }) {
  const zones = useZonesCopy()
  const project = item.kind === 'card' ? projects.find(entry => entry.id === item.project) : undefined
  const reason = item.kind === 'card' ? copy.waits[item.status] : copy.waits.run

  const open = () => {
    if (item.kind === 'run') {
      openAutomations()

      return
    }

    if (project) {
      $projectId.set(project.id)
    }

    // The board too, so the full Kanban opens on it from the Work zone.
    openBoard(item.board)
    openCard(item.id)
  }

  return (
    <HomeRow
      action={copy.waits.open}
      lead={
        <Tile tone="text-(--ui-yellow)">
          <Codicon name={WAIT_ICON[item.kind === 'card' ? item.status : 'run']} size="1rem" />
        </Tile>
      }
      line={project ? `${project.name} · ${reason}` : reason}
      onClick={open}
      title={<span className="truncate">{item.title || zones.automations.title}</span>}
    />
  )
}

function ProjectRow({ copy, project }: { copy: StudioCopy; project: StudioProject }) {
  const at = PROJECT_STEPS.indexOf(project.step)

  return (
    <HomeRow
      action={`${copy.bar.step(at + 1, PROJECT_STEPS.length)} · ${copy.tabs[project.step]}`}
      lead={
        <Tile>
          <ProjectDot color={project.color} />
        </Tile>
      }
      line={project.goal || copy.steps[project.step].help}
      onClick={() => {
        selectProject(project)
        openTab(project.step)
      }}
      title={<span className="truncate">{project.name}</span>}
    />
  )
}

export function StudioHome() {
  const copy = useStudioCopy()
  const { loading, projects } = useProjects()

  const waiting = useQuery({
    enabled: projects.length > 0,
    queryFn: fetchWaiting,
    queryKey: waitingKey,
    refetchInterval: WAITING_POLL_MS
  })

  const items = waiting.data ?? []
  const beginner = !loading && projects.length === 0

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-10 px-8 pt-16 pb-14">
        <header className="flex flex-col items-start gap-3">
          <h1 className={cn(DISPLAY, 'm-0 text-[2.125rem] leading-[1.05] text-(--ui-text-primary)')}>
            {copy.home.title}
          </h1>
          <p className="m-0 max-w-md text-[0.875rem] leading-relaxed text-(--ui-text-secondary)">{copy.home.lead}</p>
          <Button className="mt-2" onClick={() => $newProjectOpen.set(true)} size="lg">
            <Codicon name="add" size="0.875rem" />
            {copy.home.newProject}
          </Button>
        </header>

        {projects.length > 0 && (
          <Section count={items.length} title={copy.home.waiting}>
            {items.length ? (
              <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
                {items.map(item => (
                  <WaitingRow copy={copy} item={item} key={`${item.kind}:${item.id}`} projects={projects} />
                ))}
              </ul>
            ) : (
              <p className="m-0 text-[0.75rem] text-(--ui-text-tertiary)">{copy.home.nothingWaits}</p>
            )}
          </Section>
        )}

        {projects.length > 0 && (
          <Section title={copy.home.projects}>
            <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
              {projects.map(project => (
                <ProjectRow copy={copy} key={project.id} project={project} />
              ))}
            </ul>
          </Section>
        )}

        {beginner && (
          <Section title={copy.home.howItWorks}>
            <ol aria-label={copy.home.stepsLabel} className="m-0 flex list-none flex-col gap-0.5 p-0">
              {STEPS.map((tab, index) => (
                <StepRow copy={copy} index={index} key={tab.id} tab={tab} />
              ))}
            </ol>
          </Section>
        )}

        <p className="m-0 flex items-center gap-2 text-[0.75rem] text-(--ui-text-tertiary)">
          <Codicon className="shrink-0" name="library" size="0.75rem" />
          {copy.home.libraryHint}
          <Button onClick={() => openTool('library')} size="inline" variant="link">
            {copy.home.openLibrary}
          </Button>
        </p>
      </div>
    </div>
  )
}
