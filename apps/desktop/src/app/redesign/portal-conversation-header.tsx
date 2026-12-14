import { useStore } from '@nanostores/react'
import { useLocation } from 'react-router'

import { ProjectTabLead } from '@/app/project/project-tab-lead'
import { $workspaceIsPage, appViewForPath, isOverlayView } from '@/app/routes'
import { $sidebarRevealSurface } from '@/app/shell/band-tools'
import { $openSheet, toggleShellSheet } from '@/app/shell/shell-sheet'
import { ProNotificationsBell, useSidebarEdges } from '@/app/shell/titlebar-controls'
import { TitlebarIcon } from '@/app/shell/titlebar-icon'
import { tabStripVisibleForZone } from '@/components/pane-shell/tree/renderer/strip-visibility'
import { paneChrome } from '@/components/pane-shell/tree/renderer/track-model'
import type { ZoneHeaderHook } from '@/components/pane-shell/tree/renderer/zone-header-provider'
import { $narrowViewport, activateTreePane, closeTabPane, isSessionStripPane } from '@/components/pane-shell/tree/store'
import { Button } from '@/components/ui/button'
import { Tip } from '@/components/ui/tooltip'
import { useI18n } from '@/i18n'
import { $showsAdvancedChrome } from '@/store/interface-mode'
import { OVERVIEW_PANE_ID } from '@/store/overview-pane'
import { $proMode } from '@/store/pro-mode'
import { TILE_PANE_PREFIX } from '@/store/session-focus'
import { usePortalShell } from '@/store/shell-variant'
import { $companionChats } from '@/store/side-chat'

import { $widthClass } from './breakpoints'
import { $windowToolsZone, isSidePanelZone, windowToolsPanes } from './developer-tool-panel'
import { $pageHasNavToggle } from './page-header'
import { type OverflowTabEntry, PortalPanelAddToolMenu, PortalTabOverflowChip } from './portal-tab-overflow'
/** Chat panes AND group/bot chat tabs (HADESK-228) share the conversation header contract:
 *  no tab strip in Simple mode (floating toggle only), unified 48px chat bar in Engineer mode. */
function isConversationPane(paneId: string): boolean {
  return (
    isSessionStripPane(paneId) ||
    paneId.startsWith('plugin-workspace:hermes-bots:group:') ||
    paneId.startsWith('hermes-bots:')
  )
}

export function usePortalConversation(paneId: string) {
  const portal = usePortalShell()
  const page = useStore($workspaceIsPage)

  return portal && isConversationPane(paneId) && (paneId !== 'workspace' || !page)
}

function shouldShowCompactWorkspacePageNav(opts: {
  active: string
  compact: boolean
  minimized?: boolean
  page: boolean
  pageHasNavToggle: boolean
  pathname: string
  portal: boolean
}): boolean {
  return (
    opts.portal &&
    opts.compact &&
    !opts.minimized &&
    opts.active === 'workspace' &&
    opts.page &&
    !isOverlayView(appViewForPath(opts.pathname)) &&
    !opts.pageHasNavToggle
  )
}

/** Zone header resolver for Portal (Figma 00 · Global / J / M):
 *  - Simple (Default) mode chat column: NO top chat bar or tabs — only the floating 32px right-sidebar toggle.
 *  - Simple (Default) mode side panel: NO tab row when Overview is alone; tab row appears once a second tab opens.
 *  - Engineer (Advanced) mode chat column: 48px chat bar with tabs, +N overflow and the window's three buttons.
 *  - Engineer (Advanced) mode side panel: tab row with pinned Overview leftmost + `+` ("Open in this panel"). */
export const usePortalZoneHeader: ZoneHeaderHook = (node, options) => {
  const portal = usePortalShell()
  const advanced = useStore($showsAdvancedChrome)
  const compact = useStore($widthClass) === 'compact'
  const { pathname } = useLocation()
  const page = useStore($workspaceIsPage)
  const pageHasNavToggle = useStore($pageHasNavToggle)
  const conversation = usePortalConversation(options.active)
  const strip = tabStripVisibleForZone({ ...options, mode: node.tabStrip })
  const sidePanel = portal && !node.minimized && isSidePanelZone(node.panes)
  const holdsWindowTools = useStore($windowToolsZone) === node.id

  const toOverflowEntries = (): OverflowTabEntry[] =>
    options.shown.map(id => {
      const pane = options.paneFor(id)
      const chrome = paneChrome(pane)
      const label = chrome.tabTitleText?.() ?? pane?.title ?? id
      const closeable = id !== OVERVIEW_PANE_ID && !chrome.uncloseable

      return {
        active: id === options.active,
        closeable,
        icon: chrome.tabLead?.(),
        id,
        label,
        onClose: closeable ? () => closeTabPane(id) : undefined,
        onSelect: () => activateTreePane(node.id, id)
      }
    })

  if (portal && options.active === 'sessions') {
    return {
      conversationBar: false,
      conversationHeader: null,
      hideNewTab: true,
      stripless: true,
      stripVisible: false
    }
  }

  if (sidePanel) {
    const onlyOverview = options.shown.length <= 1 && options.shown[0] === OVERVIEW_PANE_ID
    const overflowCount = Math.max(0, options.shown.length - 3)
    return {
      conversationBar: false,
      conversationHeader: null,
      hideNewTab: true,
      pinFirstPaneId: OVERVIEW_PANE_ID,
      stripless: true,
      stripTrailing: (
        <>
          {overflowCount > 0 && <PortalTabOverflowChip hiddenCount={overflowCount} tabs={toOverflowEntries()} />}
          {advanced &&
            (holdsWindowTools ? (
              <div className="portal-chat-bar-tools" data-slot="portal-chat-bar-tools" data-window-tools="">
                <PortalWindowTools groupId={node.id} shownPanes={options.shown} />
              </div>
            ) : (
              <PortalPanelAddToolMenu groupId={node.id} shownPanes={options.shown} />
            ))}
        </>
      ),
      stripVisible: advanced ? true : !onlyOverview
    }
  }

  if (conversation && !node.minimized) {
    if (!advanced) {
      return {
        conversationBar: false,
        conversationHeader: <PortalSimpleFloatingToggle paneId={options.active} />,
        hideNewTab: true,
        stripless: true,
        stripVisible: false
      }
    }

    const overflowCount = Math.max(0, options.shown.length - 5)
    const closeAllExtra = () => {
      for (const id of options.shown) {
        if (id !== 'workspace') {
          closeTabPane(id)
        }
      }
    }

    return {
      conversationBar: true,
      conversationHeader: <PortalConversationHeader paneId={options.active} />,
      // The project the chat works in stands first in the tab row (nothing outside a project).
      headerLeading: (
        <>
          {compact && <PortalCompactNavToggle paneId={options.active} />}
          <ProjectTabLead />
        </>
      ),
      hideNewTab: true,
      stripless: true,
      stripTrailing:
        overflowCount > 0 ? (
          <PortalTabOverflowChip
            hiddenCount={overflowCount}
            onCloseAll={closeAllExtra}
            searchable
            tabs={toOverflowEntries()}
          />
        ) : null,
      stripVisible: true
    }
  }

  if (
    shouldShowCompactWorkspacePageNav({
      active: options.active,
      compact,
      minimized: node.minimized,
      page,
      pageHasNavToggle,
      pathname,
      portal
    })
  ) {
    return {
      conversationBar: false,
      conversationHeader: null,
      headerLeading: <PortalCompactPageNavToggle />,
      stripVisible: strip
    }
  }

  return {
    conversationBar: false,
    conversationHeader: null,
    // Brain's chat column names its project first in the tab row (nothing outside a project).
    headerLeading: !portal && strip && options.shown.some(isConversationPane) ? <ProjectTabLead /> : null,
    stripVisible: strip
  }
}

/** Default (Simple) mode floating 32px right-sidebar toggle at top-right of the chat column (Figma M0/J1/N1).
 *  Below wide the rail is already a sheet, so the top strip also carries the left/nav toggle: otherwise a
 *  narrow window loses every way back to the chat list (HADESK-318). Wide keeps the lone right toggle. */
function PortalSimpleFloatingToggle({ paneId }: { paneId: string }) {
  const { pathname } = useLocation()
  const { t } = useI18n()
  const { left, right } = useSidebarEdges()
  const narrow = useStore($narrowViewport)
  const compact = useStore($widthClass) === 'compact'
  const page = useStore($workspaceIsPage)

  if (isOverlayView(appViewForPath(pathname)) || (paneId === 'workspace' && page)) {
    return null
  }

  const label = right.open ? t.titlebar.hideRightSidebar : t.titlebar.showRightSidebar
  const navLabel = left.open ? t.titlebar.hideSidebar : t.simplifiedAgents.showChats

  return (
    <div className="portal-simple-panel-toggle-wrap" data-slot="portal-simple-panel-toggle">
      {narrow ? (
        <Tip label={navLabel} placement="toolbar">
          <button
            aria-expanded={left.expanded}
            aria-label={navLabel}
            aria-pressed={left.open}
            className="portal-simple-panel-toggle portal-simple-panel-toggle-left"
            data-active={left.open || undefined}
            data-slot="portal-simple-nav-toggle"
            onClick={() => left.toggle()}
            onPointerDown={event => event.stopPropagation()}
            type="button"
          >
            <TitlebarIcon name={compact ? 'menu' : left.open ? 'layout-sidebar-left' : 'layout-sidebar-left-off'} />
          </button>
        </Tip>
      ) : null}
      <ProNotificationsBell floating />
      <Tip label={label} placement="toolbar">
        <button
          aria-expanded={right.expanded}
          aria-label={label}
          aria-pressed={right.open}
          className="portal-simple-panel-toggle"
          data-active={right.open || undefined}
          onClick={() => right.toggle()}
          onPointerDown={event => event.stopPropagation()}
          type="button"
        >
          <TitlebarIcon name="layout-sidebar-right" />
        </button>
      </Tip>
    </div>
  )
}

/** The window's three buttons, always in this order and in its top-right corner: open a tool,
 *  notifications, the right side panel. */
function PortalWindowTools({ groupId, shownPanes }: { groupId?: string; shownPanes?: readonly string[] }) {
  return (
    <>
      <PortalPanelAddToolMenu groupId={groupId} shownPanes={shownPanes} />
      <ProNotificationsBell />
      <PortalSidePanelToggle />
    </>
  )
}

/** The same buttons at the head of a narrow window's tool sheet, which covers the chat bar they stand in. */
export function PortalSheetTools() {
  const advanced = useStore($showsAdvancedChrome)

  if (!advanced) {
    return null
  }

  return (
    <div className="portal-chat-bar-tools portal-sheet-tools" data-slot="portal-chat-bar-tools">
      <PortalWindowTools />
    </div>
  )
}

/** Chrome stays outside the chat host, so mode/theme changes cannot discard its draft.
 *  Engineer mode 48px chat bar trailing controls (Figma J1–J3 / M3): sidebar reveal (when folded) and, while
 *  no side panel is docked, the window's buttons (docked, they stand in the panel's own tab row). */
export function PortalConversationHeader({ paneId }: { paneId: string }) {
  const { pathname } = useLocation()
  const page = useStore($workspaceIsPage)
  // A chat docked beside a page carries its own few controls on its corner (companion-frame.tsx).
  const companion = useStore($companionChats).includes(paneId.slice(TILE_PANE_PREFIX.length))
  const toolsZone = useStore($windowToolsZone)
  const advanced = useStore($showsAdvancedChrome)
  const toolsInPanel = advanced && toolsZone !== null

  if (companion || isOverlayView(appViewForPath(pathname)) || (paneId === 'workspace' && page)) {
    return null
  }

  return (
    <div className="portal-chat-bar-tools" data-slot="portal-chat-bar-tools">
      <PortalSidebarToggle />
      {!toolsInPanel && <PortalWindowTools />}
    </div>
  )
}

/** Leading left menu trigger for Engineer mode at compact (<640px) widths, replacing the trailing
 *  sidebar button so mobile chat headers follow [Menu] · [Title/tabs] · [Tools] (HADESK-367). */
function PortalCompactNavToggle({ paneId }: { paneId: string }) {
  const { pathname } = useLocation()
  const { t } = useI18n()
  const { left } = useSidebarEdges()
  const page = useStore($workspaceIsPage)

  if (isOverlayView(appViewForPath(pathname)) || (paneId === 'workspace' && page)) {
    return null
  }

  const label = left.open ? t.titlebar.hideSidebar : t.simplifiedAgents.showChats

  return (
    <div className="portal-chat-bar-leading" data-slot="portal-chat-bar-leading">
      <Tip label={label} placement="toolbar">
        <Button
          aria-expanded={left.expanded}
          aria-label={label}
          className="portal-chrome-button"
          data-slot="portal-compact-nav-toggle"
          onClick={() => left.toggle()}
          onPointerDown={event => event.stopPropagation()}
          size="icon-titlebar"
          type="button"
          variant="ghost"
        >
          <TitlebarIcon name="menu" />
        </Button>
      </Tip>
    </div>
  )
}

/** Leading left menu trigger for compact (<640px) full workspace pages without PageStickyBar
 *  (e.g. /kanban, GH #163341), opening the global navigation sheet so phone users are never stranded. */
function PortalCompactPageNavToggle() {
  const { t } = useI18n()
  const navOpen = useStore($openSheet) === 'nav'
  const label = navOpen ? t.titlebar.hideSidebar : t.titlebar.showSidebar

  return (
    <div className="portal-chat-bar-leading" data-slot="portal-chat-bar-leading">
      <Tip label={label} placement="toolbar">
        <Button
          aria-expanded={navOpen}
          aria-label={label}
          className="portal-chrome-button"
          data-slot="portal-workspace-page-nav-toggle"
          onClick={() => toggleShellSheet('nav')}
          onPointerDown={event => event.stopPropagation()}
          size="icon-titlebar"
          type="button"
          variant="ghost"
        >
          <TitlebarIcon name="menu" />
        </Button>
      </Tip>
    </div>
  )
}

/** The bar's way back to a folded chat sidebar (the band's positional toggle, moved here), and the
 *  chat sidebar's sheet menu below wide. Hidden while that sidebar is open at desktop width, and
 *  replaced by the leading compact menu toggle below 640px. */
export function PortalSidebarToggle() {
  const { t } = useI18n()
  const { left } = useSidebarEdges()
  const reveal = useStore($sidebarRevealSurface)
  const narrow = useStore($narrowViewport)
  const compact = useStore($widthClass) === 'compact'
  // Brain keeps this button in the window's top-left corner at every width; a second one would repeat it.
  const brain = useStore($proMode)

  if (brain || compact || (!narrow && reveal !== 'band')) {
    return null
  }

  const label = left.open ? t.titlebar.hideSidebar : t.titlebar.showSidebar

  return (
    <Tip label={label} placement="toolbar">
      <Button
        aria-expanded={left.expanded}
        aria-label={label}
        className="portal-chrome-button"
        data-slot="portal-sidebar-toggle"
        onClick={() => left.toggle()}
        onPointerDown={event => event.stopPropagation()}
        size="icon-titlebar"
        type="button"
        variant="ghost"
      >
        <TitlebarIcon name={left.open ? 'layout-sidebar-left' : 'layout-sidebar-left-off'} />
      </Button>
    </Tip>
  )
}

/** The chat bar's side-panel toggle: the developer tool panel where it has a column, the pane
 *  sheets below wide (the same right edge the band's button drove). */
export function PortalSidePanelToggle() {
  const { t } = useI18n()
  const { right } = useSidebarEdges()
  const narrow = useStore($narrowViewport)
  const zone = useStore($windowToolsZone)
  // Below wide `right` drives the sheets; a panel still docked there (a plugin's) is what the button closes.
  const docked = narrow && zone !== null && !right.open
  const open = right.open || docked
  const label = open ? t.titlebar.hideRightSidebar : t.titlebar.showRightSidebar

  return (
    <Tip label={label} placement="toolbar">
      <Button
        aria-expanded={right.expanded}
        aria-label={label}
        aria-pressed={open}
        className="portal-chrome-button"
        data-slot="portal-side-panel-toggle"
        onClick={() => (docked ? windowToolsPanes().forEach(closeTabPane) : right.toggle())}
        onPointerDown={event => event.stopPropagation()}
        size="icon-titlebar"
        type="button"
        variant="ghost"
      >
        <TitlebarIcon name="layout-sidebar-right" />
      </Button>
    </Tip>
  )
}
