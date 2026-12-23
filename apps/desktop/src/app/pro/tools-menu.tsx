/**
 * Brain (Pro Mode): the side panel's menu, in the middle of the panel and on the left menu's own ground, with
 * everything that opens beside the chat: the tools, a side conversation, the project's own doors, and the window's
 * layout. The panel's button opens it (brain-panel.ts).
 */

import './tools-menu.css'

import { useStore } from '@nanostores/react'
import type { ReactNode } from 'react'

import { $overviewPaneVisible, prepareDeveloperToolPanel, windowToolsPanes } from '@/app/redesign/developer-tool-panel'
import { usePanelTools, useWindowActions } from '@/app/redesign/portal-tab-overflow'
import { TitlebarIcon } from '@/app/shell/titlebar-icon'
import { findGroupOfPane } from '@/components/pane-shell/tree/model'
import { $layoutTree, revealTreePane } from '@/components/pane-shell/tree/store'
import { Button } from '@/components/ui/button'
import { Codicon } from '@/components/ui/codicon'
import { Tip } from '@/components/ui/tooltip'
import { $focusedProject, PROJECT_PANEL_AREA, type ProjectPanelMenu } from '@/contrib/project-panel'
import { useContributions } from '@/contrib/react/use-contributions'
import { useI18n } from '@/i18n'
import { OVERVIEW_PANE_ID } from '@/store/overview-pane'
import { $sideConversationOpener } from '@/store/side-chat'

import { $brainPanelView, type BrainPanelView, toggleBrainPanel } from './brain-panel'

/** One of the corner's two doors to the panel: Activity (three lines) or this menu. */
export function BrainPanelButton({ view }: { view: BrainPanelView }) {
  const { t } = useI18n()
  const showing = useStore($overviewPaneVisible)
  const current = useStore($brainPanelView)
  const open = showing && current === view
  const label = view === 'tools' ? t.pro.menu : t.pro.tabs.activity

  return (
    <Tip label={label} placement="toolbar">
      <Button
        aria-label={label}
        aria-pressed={open}
        className="portal-chrome-button [-webkit-app-region:no-drag]"
        data-slot={view === 'tools' ? 'portal-side-panel-toggle' : 'brain-activity-toggle'}
        onClick={() => toggleBrainPanel(view)}
        onPointerDown={event => event.stopPropagation()}
        size="icon-titlebar"
        type="button"
        variant="ghost"
      >
        <TitlebarIcon name={view === 'tools' ? 'layout-sidebar-right' : 'menu'} />
      </Button>
    </Tip>
  )
}

interface MenuRowProps {
  icon: string
  label: string
  /** One more of it, from the row's own end. */
  onAnother?: () => void
  onClick: () => void
  /** Already open: the row says so with the tabs' own dot. */
  open?: boolean
}

function MenuRow({ icon, label, onAnother, onClick, open }: MenuRowProps) {
  const { t } = useI18n()

  const row = (
    <button className="portal-nav-row" data-open={open || undefined} onClick={onClick} type="button">
      <span aria-hidden className="portal-nav-row-icon">
        <Codicon name={icon} size="1.125rem" />
      </span>
      <span className="portal-nav-row-label">{label}</span>
    </button>
  )

  return onAnother ? (
    <div className="brain-tools-row">
      {row}
      <Tip label={t.pro.tools.another}>
        <Button aria-label={t.pro.tools.another} onClick={onAnother} size="icon-xs" type="button" variant="ghost">
          <Codicon name="add" size="0.875rem" />
        </Button>
      </Tip>
    </div>
  ) : (
    row
  )
}

function MenuGroup({ children, label }: { children: ReactNode; label: string }) {
  return (
    <section aria-label={label}>
      <h3 className="brain-tools-caption">{label}</h3>
      <div className="brain-tools-card">{children}</div>
    </section>
  )
}

/** The project's own doors (Setup, the full board), while the chat works in one. */
function ProjectGroup() {
  const { t } = useI18n()
  const project = useStore($focusedProject)
  const panel = useContributions(PROJECT_PANEL_AREA)[0]?.data as ProjectPanelMenu | undefined

  if (!project || !panel?.menu) {
    return null
  }

  return (
    <MenuGroup label={t.pro.project}>
      {panel.menu.map(({ icon, id, inPanel, label, run }) => (
        <MenuRow
          icon={icon}
          key={id}
          label={label}
          onClick={() => {
            run()

            if (inPanel) {
              prepareDeveloperToolPanel(panel.paneId)
              revealTreePane(panel.paneId)
            }
          }}
        />
      ))}
    </MenuGroup>
  )
}

export function BrainToolsMenu() {
  const { t } = useI18n()
  const copy = t.pro.tools
  const tree = useStore($layoutTree)
  const zone = tree && findGroupOfPane(tree, OVERVIEW_PANE_ID)
  const place = { groupId: zone?.id, shownPanes: zone?.panes }
  const tools = usePanelTools(place)
  const { closeTabs, hud, layoutEditor } = useWindowActions(windowToolsPanes())
  const openSideConversation = useStore($sideConversationOpener)

  // The new chat takes the panel's room, so the two conversations share the window. It closes as its own button closes
  // it: shut for both chats, and back with everything it held at the next press.
  const startSideConversation = () => {
    toggleBrainPanel('tools')
    openSideConversation?.()
  }

  return (
    <nav aria-label={t.pro.menu} className="brain-tools" data-slot="brain-tools">
      <div className="brain-tools-list">
        <MenuGroup label={copy.open}>
          {tools.map(({ icon, id, label, onAnother, onSelect, open }) => (
            <MenuRow icon={icon} key={id} label={label} onAnother={onAnother} onClick={onSelect} open={open} />
          ))}
          {openSideConversation && (
            <MenuRow icon="comment-discussion" label={copy.sideConversation} onClick={startSideConversation} />
          )}
        </MenuGroup>
        <ProjectGroup />
        {(layoutEditor || hud || closeTabs) && (
          <MenuGroup label={copy.window}>
            {layoutEditor && <MenuRow icon="layout" label={t.titlebar.layoutEditor} onClick={layoutEditor} />}
            {hud && <MenuRow icon="hubot" label={t.titlebar.enterHud} onClick={hud} />}
            {closeTabs && <MenuRow icon="close-all" label={copy.closeTabs} onClick={closeTabs} />}
          </MenuGroup>
        )}
      </div>
    </nav>
  )
}
