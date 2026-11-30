/**
 * The Studio page: its tabs in the page header — Home, Idea, Work, Automations, Results, Library —
 * over the tab that is open. Each step tab draws the page of the plugin it gathers, the same view
 * that page has on its own; a tab once opened stays alive behind the others, so a board or a
 * canvas keeps its place while the owner looks elsewhere.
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
  useValue,
  WorkspacePageHeaderControl
} from '@hermes/plugin-sdk'
import { useState } from 'react'

import { PROJECT_STEPS, type ProjectStep } from './api'
import { type StudioCopy, useStudioCopy } from './copy'
import { StudioHome } from './home'
import { $studioTab, openPluginSettings, openTab } from './navigation'
import { NewProjectDialog } from './new-project'
import { $newProjectOpen, useProjects } from './project'
import { ProjectBar } from './project-bar'
import { ProjectSwitcher } from './switcher'
import { type StudioTab, type StudioTabId, TABS } from './tabs'

const isStep = (id: StudioTabId): id is ProjectStep => (PROJECT_STEPS as readonly string[]).includes(id)

function StudioTabs({ active, copy }: { active: StudioTabId; copy: StudioCopy }) {
  return (
    <WorkspacePageHeaderControl bare id="studio:tabs">
      {/* Narrower than the six names need (a side panel open beside a small window), the tabs not open keep
          their icon alone and the open one keeps its name — instead of every name cut to a letter. */}
      <div className="@container/studio-tabs flex h-full w-full min-w-0 items-center gap-1">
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
                    <span className={cn('truncate', tab.id !== active && 'hidden @[38rem]/studio-tabs:inline')}>
                      {copy.tabs[tab.id]}
                    </span>
                  )}
                </span>
              </PaneTabLabel>
            </PaneTab>
          ))}
        </PaneTabStrip>
      </div>
    </WorkspacePageHeaderControl>
  )
}

/** A step whose plugin is off: what is missing, and the way to the switch. */
function PluginOff({ copy, tab }: { copy: StudioCopy; tab: StudioTab }) {
  const tool = copy.tools[tab.id as keyof StudioCopy['tools']]

  return (
    <div className="flex h-full flex-col items-center justify-center gap-1 p-8">
      <EmptyState className="min-h-0" description={copy.off.description} title={copy.off.title(tool)} />
      <Button onClick={() => openPluginSettings(tab.plugin ?? '')} variant="secondary">
        {copy.off.turnOn}
      </Button>
    </div>
  )
}

function TabBody({ copy, tab }: { copy: StudioCopy; tab: StudioTab }) {
  const { current } = useProjects()

  if (!tab.route) {
    return <StudioHome />
  }

  return (
    <>
      {current && isStep(tab.id) && <ProjectBar project={current} tab={tab.id} />}
      <div className="relative min-h-0 flex-1">
        <EmbeddedRoute fallback={<PluginOff copy={copy} tab={tab} />} path={tab.route} />
      </div>
    </>
  )
}

export function StudioPage() {
  const copy = useStudioCopy()
  const active = useValue($studioTab)
  const newProjectOpen = useValue($newProjectOpen)
  const [opened, setOpened] = useState<StudioTabId[]>([active])

  // A tab joins the kept-alive set the first time it is opened.
  if (!opened.includes(active)) {
    setOpened([...opened, active])
  }

  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-(--ui-surface-background)" data-studio="">
      <StudioTabs active={active} copy={copy} />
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
      </div>
      <NewProjectDialog onClose={() => $newProjectOpen.set(false)} open={newProjectOpen} />
    </div>
  )
}
