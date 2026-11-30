/**
 * The Studio page, in three levels. The header holds the open project, its places — Home (the project's
 * dashboard) and the four steps — and the tools. Home and a step with a zone of its own are drawn by Studio
 * (dashboard.tsx, work-zone.tsx); a step without one yet draws its plugin's page. A tool is a plugin's whole page,
 * opened over the place the owner is on and closed back to it. A place or tool once opened stays alive behind
 * the others, so a board or a canvas keeps its place while the owner looks elsewhere.
 */

import {
  Button,
  cn,
  Codicon,
  EmbeddedRoute,
  EmptyState,
  Input,
  isSubmitEnter,
  PaneTab,
  PaneTabLabel,
  PaneTabStrip,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Tip,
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
import { ProjectBar } from './project-bar'
import { ProjectSwitcher } from './switcher'
import { type StudioTab, type StudioTabId, type StudioTool, TABS, type ToolId, toolOf, TOOLS } from './tabs'
import { WorkZone } from './work-zone'
import { useAddCard } from './zone-state'

const isStep = (id: StudioTabId): id is ProjectStep => (PROJECT_STEPS as readonly string[]).includes(id)

/** "+ Idea": a thought written down becomes a card to sort on the open project's board. */
function NewIdea({ copy, project }: { copy: ZonesCopy; project: StudioProject }) {
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const add = useAddCard(project.id, copy.idea.added, copy.failed)

  const submit = () => {
    const title = text.trim()

    if (title && !add.isPending) {
      add.mutate(
        { title, triage: true },
        {
          onSuccess: () => {
            setText('')
            setOpen(false)
          }
        }
      )
    }
  }

  return (
    <Popover onOpenChange={setOpen} open={open}>
      <PopoverTrigger asChild>
        <Button className="shrink-0 [-webkit-app-region:no-drag]" size="sm">
          <Codicon name="add" size="0.75rem" />
          {copy.header.newIdea}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="flex w-80 flex-col gap-2 p-3">
        <span className="text-[0.75rem] text-(--ui-text-tertiary)">{copy.idea.hint}</span>
        <Input
          autoFocus
          disabled={add.isPending}
          maxLength={200}
          onChange={event => setText(event.target.value)}
          onKeyDown={event => isSubmitEnter(event) && submit()}
          placeholder={copy.idea.placeholder}
          value={text}
        />
      </PopoverContent>
    </Popover>
  )
}

function ToolButtons({ active, copy }: { active: null | ToolId; copy: ZonesCopy }) {
  return (
    <nav aria-label={copy.header.tools} className="flex shrink-0 items-center gap-0.5 [-webkit-app-region:no-drag]">
      {TOOLS.map(tool => (
        <Tip key={tool.id} label={copy.tool.names[tool.id]}>
          <Button
            aria-label={copy.tool.names[tool.id]}
            aria-pressed={tool.id === active}
            className={cn(tool.id === active && 'bg-(--ui-bg-quaternary) text-(--ui-text-primary)')}
            onClick={() => openTool(tool.id)}
            size="icon-sm"
            variant="ghost"
          >
            <Codicon name={tool.icon} size="0.875rem" />
          </Button>
        </Tip>
      ))}
    </nav>
  )
}

function StudioHeader({ active, copy, tool }: { active: StudioTabId; copy: StudioCopy; tool: null | ToolId }) {
  const zones = useZonesCopy()
  const { current } = useProjects()

  return (
    <WorkspacePageHeaderControl bare id="studio:tabs">
      {/* Narrower than the five names need (a side panel open beside a small window), the places not open keep
          their icon alone and the open one keeps its name — instead of every name cut to a letter. */}
      <div className="@container/studio-tabs flex h-full w-full min-w-0 items-center gap-1 pr-2">
        <ProjectSwitcher />
        <PaneTabStrip role="tablist" titlebar>
          {TABS.map(tab => (
            <PaneTab
              active={tab.id === active}
              aria-label={copy.tabs[tab.id]}
              aria-selected={tab.id === active}
              className="shrink"
              key={tab.id}
              onClick={() => openTab(tab.id)}
              role="tab"
              title={copy.tabs[tab.id]}
            >
              <PaneTabLabel>
                <span className="flex min-w-0 items-center gap-1.5">
                  <Codicon className="shrink-0" name={tab.icon} size="0.75rem" />
                  {!tab.compact && (
                    <span className={cn('truncate', tab.id !== active && 'hidden @[40rem]/studio-tabs:inline')}>
                      {copy.tabs[tab.id]}
                    </span>
                  )}
                </span>
              </PaneTabLabel>
            </PaneTab>
          ))}
        </PaneTabStrip>
        <span className="min-w-2 flex-1" />
        <ToolButtons active={tool} copy={zones} />
        {current && <NewIdea copy={zones} project={current} />}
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
      {current && isStep(tab.id) && <ProjectBar project={current} tab={tab.id} />}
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
