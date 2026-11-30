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

import { type StudioCopy, useStudioCopy } from './copy'
import { StudioHome } from './home'
import { $studioTab, openPluginSettings, openTab } from './navigation'
import { type StudioTab, type StudioTabId, TABS } from './tabs'

function StudioTabs({ active, copy }: { active: StudioTabId; copy: StudioCopy }) {
  return (
    <WorkspacePageHeaderControl bare id="studio:tabs">
      <PaneTabStrip role="tablist" titlebar>
        {TABS.map(tab => (
          <PaneTab
            active={tab.id === active}
            aria-label={copy.tabs[tab.id]}
            aria-selected={tab.id === active}
            // Six tabs share the header: on a narrow window every label gives way a little, rather than
            // the last tab being cut off at the edge.
            className="shrink"
            key={tab.id}
            onClick={() => openTab(tab.id)}
            role="tab"
            title={copy.tabs[tab.id]}
          >
            <PaneTabLabel>
              <span className="flex min-w-0 items-center gap-1.5">
                <Codicon className="shrink-0" name={tab.icon} size="0.75rem" />
                {!tab.compact && <span className="truncate">{copy.tabs[tab.id]}</span>}
              </span>
            </PaneTabLabel>
          </PaneTab>
        ))}
      </PaneTabStrip>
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
  if (!tab.route) {
    return <StudioHome />
  }

  return <EmbeddedRoute fallback={<PluginOff copy={copy} tab={tab} />} path={tab.route} />
}

export function StudioPage() {
  const copy = useStudioCopy()
  const active = useValue($studioTab)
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
            <div className="relative min-h-0 flex-1">
              <TabBody copy={copy} tab={tab} />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
