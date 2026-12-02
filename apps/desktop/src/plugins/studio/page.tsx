/**
 * The Studio page, in three levels. One header row holds the open project (the one picker: the project menu), its
 * places — Home (the project's dashboard) and the three steps, a check on each the project has passed — the row of
 * the plugin page in front, and the step's "Done, go to…". Home and a step with a zone of its own are drawn by
 * Studio (dashboard.tsx, work-zone.tsx); a step without one draws its plugin's page, whose own header row joins
 * Studio's (`EmbeddedRoute` `headerArea`). A tool is a plugin's whole page, opened over the place the owner is on
 * from where it is offered (the automations' editor, the full Kanban, the Library) and closed back to it. A place or
 * tool once opened stays alive behind the others, so a board or a canvas keeps its place while the owner looks
 * elsewhere.
 */

import {
  Button,
  cn,
  Codicon,
  EmbeddedRoute,
  EmptyState,
  PaneTab,
  PaneTabLabel,
  PaneTabStrip,
  Slot,
  useValue,
  WorkspacePageHeaderControl
} from '@hermes/plugin-sdk'
import { type ReactNode, useRef, useState } from 'react'

import { PROJECT_STEPS, type ProjectStep, type StudioProject } from './api'
import { type StudioCopy, useStudioCopy } from './copy'
import { useZonesCopy } from './copy-zones'
import { Dashboard } from './dashboard'
import { StudioHome } from './home'
import { $studioTab, $studioTool, closeTool, openPluginSettings, openTab } from './navigation'
import { NewProjectDialog } from './new-project'
import { $newProjectOpen, useAnnounceProject, useProjects } from './project'
import { ProjectActions } from './project-actions'
import { ProjectSwitcher } from './switcher'
import { type StudioTab, type StudioTabId, type StudioTool, TABS, type ToolId, toolOf } from './tabs'
import { useFit } from './use-fit'
import { WorkZone } from './work-zone'

const isStep = (id: StudioTabId): id is ProjectStep => (PROJECT_STEPS as readonly string[]).includes(id)

/** Where the plugin page in front puts its own header row: in Studio's, after the places. */
const PAGE_HEADER_AREA = 'studio:page-header'

/** One place in the header: its icon (a check once the project has passed that step), its name while the row has
 *  room for every name — never one name cut short (see use-fit.ts). */
function PlaceTab({ active, copy, done, tab }: { active: boolean; copy: StudioCopy; done: boolean; tab: StudioTab }) {
  return (
    <PaneTab
      active={active}
      aria-label={copy.tabs[tab.id]}
      aria-selected={active}
      className="shrink-0"
      onClick={() => openTab(tab.id)}
      role="tab"
      title={copy.tabs[tab.id]}
    >
      <PaneTabLabel>
        <span className="flex items-center gap-1.5">
          <Codicon
            className={cn('shrink-0', done && 'text-(--ui-green)')}
            name={done ? 'check' : tab.icon}
            size="0.75rem"
          />
          {!tab.compact && <span className="group-data-[tight-tabs]/fit:hidden">{copy.tabs[tab.id]}</span>}
        </span>
      </PaneTabLabel>
    </PaneTab>
  )
}

/** Studio's one header row: the project, its places, the front page's own row, and the step's next move. */
function StudioHeader({ active, copy, tool }: { active: StudioTabId; copy: StudioCopy; tool: null | ToolId }) {
  const { current } = useProjects()
  const reached = current ? PROJECT_STEPS.indexOf(current.step) : -1
  const row = useRef<HTMLDivElement>(null)
  const fit = useFit(row)

  return (
    <WorkspacePageHeaderControl bare id="studio:tabs">
      <div
        className="group/fit flex h-full w-full min-w-0 items-center gap-1 pr-1"
        data-studio-fit={fit}
        data-tight-action={fit >= 1 ? '' : undefined}
        data-tight-dot={fit >= 5 ? '' : undefined}
        data-tight-page={fit >= 2 ? '' : undefined}
        data-tight-project={fit >= 4 ? '' : undefined}
        data-tight-tabs={fit >= 3 ? '' : undefined}
        ref={row}
      >
        <ProjectSwitcher />
        <PaneTabStrip className="shrink-0" role="tablist" titlebar>
          {TABS.map(tab => (
            <PlaceTab
              active={tab.id === active}
              copy={copy}
              done={isStep(tab.id) && PROJECT_STEPS.indexOf(tab.id) < reached}
              key={tab.id}
              tab={tab}
            />
          ))}
        </PaneTabStrip>
        <span className="min-w-2 flex-1" />
        {!tool && (
          <div className="flex h-full shrink-0 items-center" data-studio-page-row="">
            <Slot area={PAGE_HEADER_AREA} />
          </div>
        )}
        {current && isStep(active) && !tool && <ProjectActions project={current} tab={active} />}
      </div>
    </WorkspacePageHeaderControl>
  )
}

/** A tool whose plugin is off: what is missing, and the way to the switch. */
function PluginOff({ copy, tool }: { copy: StudioCopy; tool: StudioTool }) {
  const zones = useZonesCopy()

  return (
    <div className="flex h-full flex-col items-center justify-center gap-1 p-8">
      <EmptyState
        className="min-h-0"
        description={copy.off.description}
        title={copy.off.title(zones.tool.names[tool.id])}
      />
      {tool.plugin && (
        <Button onClick={() => openPluginSettings(tool.plugin ?? '')} variant="secondary">
          {copy.off.turnOn}
        </Button>
      )}
    </div>
  )
}

/** A zone that shows one project's work, while none is open. */
function PickProject() {
  const zones = useZonesCopy()
  const copy = useStudioCopy()

  return (
    <div className="flex h-full flex-col items-center justify-center gap-1 p-8">
      <EmptyState className="min-h-0" description={zones.pickProject.description} title={zones.pickProject.title} />
      <Button onClick={() => $newProjectOpen.set(true)}>{copy.home.newProject}</Button>
    </div>
  )
}

/** What each place draws, by kind: Home, a zone of Studio's own, or the plugin page of a step — whose own header
 *  row joins Studio's while the step is in front. */
function TabBody({ copy, front, tab }: { copy: StudioCopy; front: boolean; tab: StudioTab }) {
  const { current } = useProjects()

  const zones: Partial<Record<StudioTabId, (project: StudioProject) => ReactNode>> = {
    home: project => <Dashboard project={project} />,
    work: project => <WorkZone project={project} />
  }

  const zone = zones[tab.id]

  if (zone) {
    return current ? zone(current) : tab.id === 'home' ? <StudioHome /> : <PickProject />
  }

  const tool = toolOf(tab.tool!)

  return (
    <>
      <div className="relative min-h-0 flex-1">
        <EmbeddedRoute
          fallback={<PluginOff copy={copy} tool={tool} />}
          headerArea={front ? PAGE_HEADER_AREA : undefined}
          path={tool.route}
        />
      </div>
    </>
  )
}

/** The tools opened so far, over the place the owner is on: the one asked for in front, the others kept alive. */
function ToolSheet({ copy, opened, tool }: { copy: StudioCopy; opened: ToolId[]; tool: null | ToolId }) {
  const zones = useZonesCopy()

  return (
    <div
      aria-hidden={!tool}
      className={cn('absolute inset-0 z-10 flex flex-col bg-(--ui-surface-background)', !tool && 'hidden')}
      data-studio-tool={tool ?? ''}
    >
      <div className="flex h-10 shrink-0 items-center gap-2 border-b border-(--ui-stroke-tertiary) px-3">
        <Button onClick={closeTool} size="sm" variant="ghost">
          <Codicon name="arrow-left" size="0.75rem" />
          {zones.tool.back}
        </Button>
        {tool && (
          <span className="text-[0.8125rem] font-medium text-(--ui-text-primary)">{zones.tool.names[tool]}</span>
        )}
      </div>
      <div className="relative min-h-0 flex-1">
        {opened.map(id => (
          <div className={cn('absolute inset-0', id !== tool && 'hidden')} key={id}>
            <EmbeddedRoute fallback={<PluginOff copy={copy} tool={toolOf(id)} />} path={toolOf(id).route} />
          </div>
        ))}
      </div>
    </div>
  )
}

/** Add `id` to the kept-alive list the first time it is opened. */
function useKeptAlive<T>(id: null | T): T[] {
  const [kept, setKept] = useState<T[]>(id ? [id] : [])

  if (id && !kept.includes(id)) {
    setKept([...kept, id])

    return [...kept, id]
  }

  return kept
}

export function StudioPage() {
  const copy = useStudioCopy()
  const active = useValue($studioTab)
  const tool = useValue($studioTool)
  const newProjectOpen = useValue($newProjectOpen)
  const opened = useKeptAlive(active)
  const tools = useKeptAlive(tool)

  useAnnounceProject()

  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-(--ui-surface-background)" data-studio="">
      <StudioHeader active={active} copy={copy} tool={tool} />
      <div className="relative min-h-0 flex-1">
        {TABS.filter(tab => opened.includes(tab.id)).map(tab => (
          <div
            className={cn('absolute inset-0 flex flex-col', tab.id !== active && 'hidden')}
            data-studio-tab={tab.id}
            key={tab.id}
            role="tabpanel"
          >
            <TabBody copy={copy} front={tab.id === active && !tool} tab={tab} />
          </div>
        ))}
        <ToolSheet copy={copy} opened={tools} tool={tool} />
      </div>
      <NewProjectDialog onClose={() => $newProjectOpen.set(false)} open={newProjectOpen} />
    </div>
  )
}
