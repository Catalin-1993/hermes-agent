/**
 * The Studio page, in three levels. One header row holds the open project, its places — Home (the project's
 * dashboard) and the four steps, a check on each the project has passed — the action the open place offers, and
 * the tools behind one "…". Home and a step with a zone of its own are drawn by Studio
 * (dashboard.tsx, work-zone.tsx); a step without one yet draws its plugin's page. A tool is a plugin's whole page,
 * opened over the place the owner is on and closed back to it. A place or tool once opened stays alive behind
 * the others, so a board or a canvas keeps its place while the owner looks elsewhere.
 */

import {
  Button,
  cn,
  Codicon,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  EmbeddedRoute,
  EmptyState,
  PaneTab,
  PaneTabLabel,
  PaneTabStrip,
  useValue,
  WorkspacePageHeaderControl
} from '@hermes/plugin-sdk'
import { type ReactNode, useState } from 'react'

import { PROJECT_STEPS, type ProjectStep, type StudioProject } from './api'
import { type StudioCopy, useStudioCopy } from './copy'
import { useZonesCopy, type ZonesCopy } from './copy-zones'
import { Dashboard } from './dashboard'
import { StudioHome } from './home'
import { $studioTab, $studioTool, closeTool, openPluginSettings, openTab, openTool } from './navigation'
import { NewProjectDialog } from './new-project'
import { $newProjectOpen, useProjects } from './project'
import { ProjectActions } from './project-actions'
import { ProjectSwitcher } from './switcher'
import { type StudioTab, type StudioTabId, type StudioTool, TABS, type ToolId, toolOf, TOOLS } from './tabs'
import { WorkZone } from './work-zone'

const isStep = (id: StudioTabId): id is ProjectStep => (PROJECT_STEPS as readonly string[]).includes(id)

/** The tools — each plugin's whole page — behind one "…" in the header, opened over the place the owner is on. */
function ToolsMenu({ active, copy }: { active: null | ToolId; copy: ZonesCopy }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          aria-label={copy.header.tools}
          className="shrink-0 [-webkit-app-region:no-drag]"
          size="icon-sm"
          title={copy.header.tools}
          variant="ghost"
        >
          <Codicon name="ellipsis" size="0.875rem" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-52">
        {TOOLS.map(tool => (
          <DropdownMenuItem key={tool.id} onSelect={() => openTool(tool.id)}>
            <Codicon name={tool.icon} size="0.8125rem" />
            <span className="flex-1">{copy.tool.names[tool.id]}</span>
            {tool.id === active && <Codicon name="check" size="0.75rem" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** One place in the header: its icon (a check once the project has passed that step), its name when there is
 *  room for every name — never one name cut short. */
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
          {!tab.compact && <span className="hidden @[36rem]/studio-tabs:inline">{copy.tabs[tab.id]}</span>}
        </span>
      </PaneTabLabel>
    </PaneTab>
  )
}

/** Studio's one header row: the project, its places, what the open place offers, and the tools. */
function StudioHeader({ active, copy, tool }: { active: StudioTabId; copy: StudioCopy; tool: null | ToolId }) {
  const zones = useZonesCopy()
  const { current } = useProjects()
  const reached = current ? PROJECT_STEPS.indexOf(current.step) : -1

  return (
    <WorkspacePageHeaderControl bare id="studio:tabs">
      <div className="@container/studio-tabs flex h-full w-full min-w-0 items-center gap-1 pr-2">
        <ProjectSwitcher />
        <PaneTabStrip role="tablist" titlebar>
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
        {current && isStep(active) && !tool && <ProjectActions project={current} tab={active} />}
        <ToolsMenu active={tool} copy={zones} />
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

/** What each place draws, by kind: Home, a zone of Studio's own, or the plugin page of a step. */
function TabBody({ copy, tab }: { copy: StudioCopy; tab: StudioTab }) {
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
        <EmbeddedRoute fallback={<PluginOff copy={copy} tool={tool} />} path={tool.route} />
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
            <TabBody copy={copy} tab={tab} />
          </div>
        ))}
        <ToolSheet copy={copy} opened={tools} tool={tool} />
      </div>
      <NewProjectDialog onClose={() => $newProjectOpen.set(false)} open={newProjectOpen} />
    </div>
  )
}
