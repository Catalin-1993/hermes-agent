import { useStore } from '@nanostores/react'
import { useCallback } from 'react'
import { useLocation } from 'react-router'

import { BrainPanelButton } from '@/app/pro/tools-menu'
import { ProjectTabName } from '@/app/project/project-tab-name'
import { $workspaceIsPage, appViewForPath, isOverlayView } from '@/app/routes'
import { CompactNavButton, CompactNavRow } from '@/app/shell/compact-nav'
import { ProNotificationsBell, useSidebarEdges } from '@/app/shell/titlebar-controls'
import { TitlebarIcon } from '@/app/shell/titlebar-icon'
import { $narrowOverlayPaneIds } from '@/components/pane-shell/narrow-overlay-state'
import type { GroupNode } from '@/components/pane-shell/tree/model'
import { tabStripVisibleForZone } from '@/components/pane-shell/tree/renderer/strip-visibility'
import { paneChrome } from '@/components/pane-shell/tree/renderer/track-model'
import type {
  SheetHead,
  ZoneHeaderChrome,
  ZoneHeaderHook
} from '@/components/pane-shell/tree/renderer/zone-header-provider'
import {
  $layoutTree,
  $narrowViewport,
  activateTreePane,
  closeTabPane,
  displayedPaneInGroup,
  moveTreePanes,
  noteActiveTreeGroup
} from '@/components/pane-shell/tree/store'
import { Button } from '@/components/ui/button'
import { Codicon } from '@/components/ui/codicon'
import { PaneStripGlyph } from '@/components/ui/pane-tab'
import { Tip } from '@/components/ui/tooltip'
import { useI18n } from '@/i18n'
import {
  publishSimpleChatChipHost,
  SIMPLE_CHAT_CHIP_HOST_SLOT,
  simpleChatChipHostId
} from '@/lib/simple-chat-chip-host'
import { $showsAdvancedChrome } from '@/store/interface-mode'
import { $sidebarOpen, CHAT_SIDEBAR_PANE_ID, toggleSidebarOpen } from '@/store/layout'
import { OVERVIEW_PANE_ID } from '@/store/overview-pane'
import { $proMode, useProMode } from '@/store/pro-mode'
import { rememberSessionTileStack } from '@/store/session-states/chat-splits'
import { usePortalShell } from '@/store/shell-variant'
import { $tabStripDefault } from '@/store/tabstrip-prefs'

import { $widthClass } from './breakpoints'
import { $windowToolsZone, windowToolsPanes } from './developer-tool-panel'
import {
  type OverflowTabEntry,
  PortalPanelAddToolMenu,
  PortalPanelMoreContextMenu,
  PortalPanelNewTabButton,
  PortalTabOverflowChip,
  usePortalPanelMoreItems
} from './portal-tab-overflow'
import {
  $portalConversationZones,
  classifyPortalZone,
  isConversationPane,
  isPageTabPane,
  type PortalConversationZones,
  visibleConversationGroups
} from './portal-zone-stripless'

export function usePortalConversation(paneId: string) {
  const portal = usePortalShell()
  const page = useStore($workspaceIsPage)

  return portal && isConversationPane(paneId) && (paneId !== 'workspace' || !page)
}

/** Close the split, not its conversations. Resolve both groups at click time: a stale
 *  button must never close the last chat or move a tab out of a newly focused page. */
function closeConversationPane(groupId: string) {
  const groups = visibleConversationGroups($layoutTree.get())
  const source = groups.find(group => group.id === groupId)
  const target =
    groups.find(group => group.id !== groupId && group.panes.includes('workspace')) ??
    groups.find(group => group.id !== groupId)

  if (!source || !target) {
    return
  }

  const active = displayedPaneInGroup(target)
  const before = source.panes.includes('workspace') ? target.panes[0] : null

  moveTreePanes(source.panes, { before, groupId: target.id, pos: 'center' }, active)
  noteActiveTreeGroup(target.id)
  rememberSessionTileStack(active)
}

function CloseConversationPane({ groupId }: { groupId: string }) {
  const { t } = useI18n()

  return (
    <PaneStripGlyph
      icon={<Codicon name="close" size="0.875rem" />}
      label={t.zones.closePane}
      onSelect={() => closeConversationPane(groupId)}
    />
  )
}

/** Conversation-zone chrome for one panel of the (possibly split) chat canvas.
 *
 *  A split puts several conversations on the same canvas: each needs its own tab chrome —
 *  title, ✕, tab menu — but the window-level controls belong to ONE panel only. `leadingId`
 *  is the top-left zone (compact nav), `trailingId` the top-right zone (the chats toggle and the
 *  window's buttons); an unsplit zone is both. A column split's TOP child owns both corners, so a
 *  stacked right column never buries the controls halfway down the window. */
function conversationZoneChrome(opts: {
  active: string
  compact: boolean
  isAdvanced: boolean
  node: GroupNode
  overflowTabs: () => OverflowTabEntry[]
  shown: readonly string[]
  zones: PortalConversationZones
}): ZoneHeaderChrome {
  const { active, compact, isAdvanced, node, overflowTabs, shown, zones } = opts
  const isSplit = zones.count > 1
  const isLeading = !isSplit || zones.leadingId === node.id
  const isTrailing = !isSplit || zones.trailingId === node.id
  // Outside the scroller: a single tab, overflow and the compact picker all keep the same exit.
  const conversationHeader = (
    <>
      {isSplit && <CloseConversationPane groupId={node.id} />}
      {isTrailing &&
        (isAdvanced ? <PortalConversationHeader paneId={active} /> : <PortalSimpleStackedTools paneId={active} />)}
    </>
  )

  if (!isAdvanced) {
    // One chat keeps the lone floating toggle: no top bar, no tabs — but only the workspace
    // itself is the "one chat". A lone session/bot pane beside a full page (`/settings`,
    // `/kanban`) is a secondary conversation and keeps its 48px bar, title, ✕ and tab menu.
    // Stacked chats (session tabs and Group Chat tabs share this column) use one unified 48px
    // bar with the tab strip and Simple's two toggles (no double-stacked headers, no Engineer
    // View menu). Split panes get the same bar so every chat panel keeps its title, its ✕ and
    // its tab menu.
    if (shown.length > 1 || isSplit || active !== 'workspace') {
      return {
        conversationBar: true,
        conversationHeader,
        headerLeading: compact && isLeading ? <PortalCompactNavToggle paneId={active} /> : null,
        hideNewTab: true,
        stripless: true,
        stripVisible: true
      }
    }

    return {
      conversationBar: false,
      conversationHeader: <PortalSimpleFloatingToggle groupId={node.id} paneId={active} />,
      hideNewTab: true,
      stripless: true,
      stripVisible: false
    }
  }

  const overflowCount = Math.max(0, shown.length - 5)
  const closeAllExtra = () => {
    for (const id of shown) {
      if (id !== 'workspace') {
        closeTabPane(id)
      }
    }
  }

  return {
    conversationBar: true,
    conversationHeader,
    headerLeading: (
      <>
        {compact && isLeading && <PortalCompactNavToggle paneId={active} />}
        <ProjectName paneId={active} />
      </>
    ),
    stripless: true,
    stripTrailing:
      overflowCount > 0 ? (
        <PortalTabOverflowChip
          hiddenCount={overflowCount}
          onCloseAll={closeAllExtra}
          searchable
          tabs={overflowTabs()}
        />
      ) : null,
    stripVisible: true
  }
}

/** Zone header resolver for Portal (Figma 00 · Global / J / M):
 *  - Simple (Default) mode chat column: NO top chat bar — only the floating 32px right-sidebar toggle;
 *    a stacked column keeps its tab strip so every chat is reachable.
 *  - Simple (Default) mode side panel: NO tab row when Overview is alone; tab row appears once a second tab opens.
 *  - Engineer (Advanced) mode chat column: 48px chat bar with tabs, +N overflow and the window's three buttons.
 *  - Engineer (Advanced) mode side panel: tab row with pinned Overview leftmost + `+` ("Open in this panel"). */
export const usePortalZoneHeader: ZoneHeaderHook = (node, options) => {
  // The side panel's own rows, shared by a right-click on its buttons and one on the header's
  // empty areas (gapMenu): one items function for both.
  const panelMenuItems = usePortalPanelMoreItems(options.shown)
  const portal = usePortalShell()
  const advanced = useStore($showsAdvancedChrome)
  const compact = useStore($widthClass) === 'compact'
  const { pathname } = useLocation()
  const page = useStore($workspaceIsPage)
  const conversationZones = useStore($portalConversationZones)
  useStore($tabStripDefault)
  const strip = tabStripVisibleForZone({ ...options, mode: node.tabStrip })
  const tree = $layoutTree.get()
  const zoneKind = portal
    ? classifyPortalZone(node, {
        active: options.active,
        headerVeto: paneChrome(options.paneFor(options.active)).headerVeto,
        tree,
        workspaceIsPage: page
      })
    : 'standard'
  const holdsWindowTools = useStore($windowToolsZone) === node.id
  const pro = useProMode()

  const toOverflowEntries = (): OverflowTabEntry[] =>
    options.shown.map(id => {
      const pane = options.paneFor(id)
      const chrome = paneChrome(pane)
      const label = chrome.tabTitleText?.() ?? pane?.title ?? id
      const closeable = id !== OVERVIEW_PANE_ID && !chrome.uncloseable

      return {
        active: id === options.active,
        closeable,
        icon: chrome.tabLead?.(pro),
        id,
        label,
        onClose: closeable ? () => closeTabPane(id) : undefined,
        onSelect: () => activateTreePane(node.id, id)
      }
    })

  if (zoneKind === 'sessions') {
    return {
      conversationBar: false,
      conversationHeader: null,
      hideNewTab: true,
      stripless: true,
      stripVisible: false
    }
  }

  if (zoneKind === 'side-panel') {
    const onlyOverview = options.shown.length <= 1 && options.shown[0] === OVERVIEW_PANE_ID
    const overflowCount = Math.max(0, options.shown.length - 3)
    const stripVisible = advanced || !onlyOverview

    return {
      conversationBar: false,
      // Simple hides the strip while Overview is alone, and the strip carries
      // the "+": float it over the pane instead, or the first page is unreachable.
      conversationHeader: stripVisible ? null : (
        <div className="portal-panel-floating-tools" data-slot="portal-panel-floating-tools">
          <PortalPanelNewTabButton floating />
        </div>
      ),
      // Right-click on the header's empty areas (gap, padding, spacer) opens them at the
      // cursor: the same items the strip's zone menu serves for a gap press.
      gapMenu: panelMenuItems,
      hideNewTab: true,
      pinFirstPaneId: OVERVIEW_PANE_ID,
      stripless: true,
      stripTrailing: (
        <>
          {!pro && overflowCount > 0 && (
            <PortalTabOverflowChip hiddenCount={overflowCount} tabs={toOverflowEntries()} />
          )}
          <SidePanelRowEnd corner={holdsWindowTools} groupId={node.id} shownPanes={options.shown} />
        </>
      ),
      stripVisible,
      // Brain counts what its panel has no room for, instead of every tab past the third.
      tabsLeftOut: pro ? count => <PortalTabOverflowChip hiddenCount={count} tabs={toOverflowEntries()} /> : undefined
    }
  }

  if (zoneKind === 'conversation') {
    return conversationZoneChrome({
      compact,
      isAdvanced: advanced,
      node,
      overflowTabs: toOverflowEntries,
      shown: options.shown,
      active: options.active,
      zones: conversationZones
    })
  }

  if (zoneKind === 'page') {
    // The compact page's one navigation row: a 48px row above the page's own header, opening the
    // global navigation sheet. Every workspace page gets it, whether or not the page scrolls its
    // own title (HADESK-999).
    const compactPage = portal && compact && !node.minimized && !isOverlayView(appViewForPath(pathname))

    return {
      conversationBar: false,
      conversationHeader: null,
      headerLeading: compactPage ? <CompactNavRow /> : null,
      stripless: true,
      stripVisible: strip
    }
  }

  const pageTab = simplePageTabChrome({ active: options.active, advanced, minimized: node.minimized, portal, strip })

  if (pageTab) {
    return pageTab
  }

  return {
    conversationBar: false,
    conversationHeader: null,
    // Brain's chat column names its project first in the tab row (nothing outside a project).
    headerLeading:
      !portal && strip && options.shown.some(isConversationPane) ? <ProjectTabName paneId={options.active} /> : null,
    stripVisible: strip
  }
}

/** Simple mode's one on-screen door to the right sidebar is the chat column's toggle; a page or a
 *  plugin workspace standing in a chat's place (its own zone, or a tab in the chat's) carries it
 *  too, at the end of its strip or, stripless, on the same floating band. */
function simplePageTabChrome(zone: {
  active: string
  advanced: boolean
  minimized?: boolean
  portal: boolean
  strip: boolean
}): ReturnType<ZoneHeaderHook> | null {
  if (!zone.portal || zone.advanced || zone.minimized || !isPageTabPane(zone.active)) {
    return null
  }

  // The chat bar's slot, not the strip's trailing end: a narrow touch window swaps the strip for
  // the compact tab picker, which draws no trailing chrome.
  return zone.strip
    ? {
        conversationBar: true,
        conversationHeader: (
          <div className="portal-chat-bar-tools" data-slot="portal-chat-bar-tools">
            <PortalSidePanelToggle />
          </div>
        ),
        stripVisible: true
      }
    : {
        conversationBar: false,
        conversationHeader: (
          <div className="portal-simple-panel-toggle-wrap" data-slot="portal-simple-panel-toggle" data-window-drag="">
            <PortalSimplePanelToggle />
          </div>
        ),
        stripVisible: false
      }
}

/** The project the chat works in, first in the community's tab row (nothing outside a project). Brain says it in the
 *  open tab itself (`ProjectBeforeChatName`). */
function ProjectName({ paneId }: { paneId: string }) {
  return useProMode() ? null : <ProjectTabName paneId={paneId} />
}

/** Simple mode's floating header strip: the chat list's own show/hide control (always present, so
 *  the list can be folded and restored without the rail), the agent chip host, and the 32px
 *  right-sidebar toggle at the trailing edge (Figma M0/J1/N1). Below wide the chat list is a sheet;
 *  the same control is that sheet's one button (HADESK-318, HADESK-602). */
function PortalSimpleFloatingToggle({ groupId, paneId }: { groupId: string; paneId: string }) {
  const { pathname } = useLocation()
  const page = useStore($workspaceIsPage)
  const hostId = simpleChatChipHostId(groupId)
  const compact = useStore($widthClass) === 'compact'
  // Stable, so React attaches it once per mount: the chip docks here for as long as the band is up.
  const publishHost = useCallback(
    (host: HTMLDivElement | null) => (host ? publishSimpleChatChipHost(hostId, host) : undefined),
    [hostId]
  )

  if (isOverlayView(appViewForPath(pathname)) || (paneId === 'workspace' && page)) {
    return null
  }

  return (
    <div className="portal-simple-panel-toggle-wrap" data-slot="portal-simple-panel-toggle" data-window-drag="">
      {/* Compact leads with the one navigation button, before the chat identity chip
          (HADESK-999); wider windows keep the chats-only control after the chip. */}
      {compact && <PortalCompactChatsButton />}
      <div
        className="portal-simple-chip-host [-webkit-app-region:no-drag]"
        data-slot={SIMPLE_CHAT_CHIP_HOST_SLOT}
        id={hostId}
        ref={publishHost}
      />
      {!compact && <PortalChatsToggle variant="simple" />}
      <ProNotificationsBell floating />
      <PortalSimplePanelToggle />
    </div>
  )
}

/** Simple mode's 32px right-sidebar toggle, at the trailing edge of its floating band. */
function PortalSimplePanelToggle() {
  const { t } = useI18n()
  const { right } = useSidebarEdges()
  const label = right.open ? t.titlebar.hideRightSidebar : t.titlebar.showRightSidebar

  return (
    <Tip label={label} placement="toolbar">
      <button
        aria-expanded={right.expanded}
        aria-label={label}
        aria-pressed={right.open}
        className="portal-simple-panel-toggle [-webkit-app-region:no-drag]"
        data-active={right.open || undefined}
        onClick={() => right.toggle()}
        onPointerDown={event => event.stopPropagation()}
        type="button"
      >
        <TitlebarIcon name="layout-sidebar-right" />
      </button>
    </Tip>
  )
}

/** Trailing controls for stacked Simple chat tabs inside the single 48px header bar: chats toggle
 *  and right side-panel toggle (no Engineer View menu). */
function PortalSimpleStackedTools({ paneId }: { paneId: string }) {
  const { pathname } = useLocation()
  const page = useStore($workspaceIsPage)

  if (isOverlayView(appViewForPath(pathname)) || (paneId === 'workspace' && page)) {
    return null
  }

  return (
    <div className="portal-chat-bar-tools" data-slot="portal-simple-stacked-tools">
      <PortalChatsToggle />
      <PortalSidePanelToggle />
    </div>
  )
}

/** The window's three buttons, always in this order and in its top-right corner: open a tool,
 *  notifications, the right side panel. In Brain (Pro Mode): the bell, Activity (three lines), the panel's menu. */
function PortalWindowTools({ groupId, shownPanes }: { groupId?: string; shownPanes?: readonly string[] }) {
  return useProMode() ? (
    <>
      <ProNotificationsBell />
      <BrainPanelButton view="activity" />
      <BrainPanelButton view="tools" />
    </>
  ) : (
    <>
      <PortalPanelAddToolMenu groupId={groupId} shownPanes={shownPanes} />
      <ProNotificationsBell />
      <PortalSidePanelToggle />
    </>
  )
}

interface SidePanelRowEndProps {
  /** The panel stands in the window's corner. */
  corner: boolean
  groupId: string
  shownPanes: readonly string[]
}

/** What closes a side panel's tab row: in the window's corner, the window's buttons. Elsewhere (a terminal under the
 *  chat) they stand over the zone that is there, so Brain adds nothing and the community keeps its "+". Simple mode
 *  has no window buttons: its panel carries its own door. The community's answer a right-click with the panel's own
 *  rows, as the empty part of the row does. */
function SidePanelRowEnd({ corner, groupId, shownPanes }: SidePanelRowEndProps) {
  const advanced = useStore($showsAdvancedChrome)
  const pro = useProMode()

  if (!advanced) {
    return pro ? <BrainPanelButton view="tools" /> : <PortalPanelNewTabButton />
  }

  const tools = corner ? (
    <div className="portal-chat-bar-tools" data-slot="portal-chat-bar-tools" data-window-tools="">
      <PortalWindowTools groupId={groupId} shownPanes={shownPanes} />
    </div>
  ) : pro ? null : (
    <div className="flex items-center [-webkit-app-region:no-drag]" data-slot="portal-panel-tools">
      <PortalPanelAddToolMenu groupId={groupId} shownPanes={shownPanes} />
    </div>
  )

  return pro ? tools : <PortalPanelMoreContextMenu shownPanes={shownPanes}>{tools}</PortalPanelMoreContextMenu>
}

/** The same buttons at the head of a narrow window's tool sheet, which covers the chat bar they stand in. */
function PortalSheetTools() {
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

export const portalSheetHead: SheetHead = {
  tabsLeftOut: (count, tabs) => <PortalTabOverflowChip hiddenCount={count} tabs={tabs} />,
  Tools: PortalSheetTools
}

/** Chrome stays outside the chat host, so mode/theme changes cannot discard its draft.
 *  Engineer mode 48px chat bar trailing controls (Figma J1–J3 / M3): the chats toggle and, while
 *  no side panel is docked, the window's buttons (docked, they stand in the panel's own tab row). */
export function PortalConversationHeader({ paneId }: { paneId: string }) {
  const { pathname } = useLocation()
  const page = useStore($workspaceIsPage)
  const toolsZone = useStore($windowToolsZone)
  const advanced = useStore($showsAdvancedChrome)
  const toolsInPanel = advanced && toolsZone !== null

  if (isOverlayView(appViewForPath(pathname)) || (paneId === 'workspace' && page)) {
    return null
  }

  return (
    <div className="portal-chat-bar-tools" data-slot="portal-chat-bar-tools">
      <PortalChatsToggle />
      {!toolsInPanel && <PortalWindowTools />}
    </div>
  )
}

/** The chat's compact navigation button, wired to the combined navigation + chats drawer. */
function PortalCompactChatsButton() {
  const { t } = useI18n()
  const { left } = useSidebarEdges()

  return (
    <CompactNavButton
      label={left.open ? t.simplifiedAgents.hideChats : t.simplifiedAgents.showChats}
      onToggle={left.toggle}
      open={left.open}
    />
  )
}

/** The chat's compact navigation trigger: the same button every surface uses, wired to the chat's
 *  combined navigation + chats drawer (HADESK-367, HADESK-999). */
function PortalCompactNavToggle({ paneId }: { paneId: string }) {
  const { pathname } = useLocation()
  const page = useStore($workspaceIsPage)

  if (isOverlayView(appViewForPath(pathname)) || (paneId === 'workspace' && page)) {
    return null
  }

  return (
    <div className="portal-chat-bar-leading" data-slot="portal-chat-bar-leading">
      <PortalCompactChatsButton />
    </div>
  )
}

/** The conversation header's own chats control (HADESK-602): Hide chats while the list is on
 *  screen, Show chats while it is folded, so the active Chats destination is a shortcut instead of
 *  the only entry point. Wide windows dock the list; below wide it is the layout's sessions sheet,
 *  which this button drives as that sheet's one control. Compact keeps its leading menu button
 *  instead of a second header control. */
export function PortalChatsToggle({ variant = 'chrome' }: { variant?: 'chrome' | 'simple' }) {
  const { t } = useI18n()
  const sidebarOpen = useStore($sidebarOpen)
  const narrow = useStore($narrowViewport)
  const overlayPanes = useStore($narrowOverlayPaneIds)
  const compact = useStore($widthClass) === 'compact'
  // Brain keeps this button in the window's top-left corner at every width; a second one would repeat it.
  const brain = useStore($proMode)
  const { left } = useSidebarEdges()
  const open = narrow ? overlayPanes.has(CHAT_SIDEBAR_PANE_ID) : sidebarOpen
  const label = open ? t.simplifiedAgents.hideChats : t.simplifiedAgents.showChats

  if (brain || compact) {
    return null
  }

  const toggle = () => {
    if (narrow) {
      left.toggle()
    } else {
      toggleSidebarOpen()
    }
  }

  const icon = <TitlebarIcon name={open ? 'layout-sidebar-left' : 'layout-sidebar-left-off'} />

  if (variant === 'simple') {
    return (
      <Tip label={label} placement="toolbar">
        <button
          aria-expanded={open}
          aria-label={label}
          className="portal-simple-panel-toggle portal-simple-panel-toggle-left [-webkit-app-region:no-drag]"
          data-active={open || undefined}
          data-slot="portal-simple-chats-toggle"
          onClick={toggle}
          onPointerDown={event => event.stopPropagation()}
          type="button"
        >
          {icon}
        </button>
      </Tip>
    )
  }

  return (
    <Tip label={label} placement="toolbar">
      <Button
        aria-expanded={open}
        aria-label={label}
        className="portal-chrome-button"
        data-slot="portal-chats-toggle"
        onClick={toggle}
        onPointerDown={event => event.stopPropagation()}
        size="icon-titlebar"
        type="button"
        variant="ghost"
      >
        {icon}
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
