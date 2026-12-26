import { useStore } from '@nanostores/react'
import {
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState
} from 'react'
import { useLocation } from 'react-router'

import catalogWingRetro from '@/assets/catalog-wing-retro.svg'
import figmaRobot from '@/assets/figma-rail-robot.svg'
import { Button } from '@/components/ui/button'
import { Codicon } from '@/components/ui/codicon'
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger
} from '@/components/ui/context-menu'
import { Tip, TipKeybindLabel } from '@/components/ui/tooltip'
import { useContributions } from '@/contrib/react/use-contributions'
import { useI18n } from '@/i18n'
import { browserUiScale } from '@/lib/browser-zoom'
import { Search } from '@/lib/icons'
import { lastInputModality } from '@/lib/input-modality'
import { isEditableTarget } from '@/lib/keybinds/combo'
import { cn } from '@/lib/utils'
import { useAppsInMenu } from '@/store/brain-apps'
import { $brainNavPeek } from '@/store/brain-nav-peek'
import { openCommandPalette } from '@/store/command-palette'
import { $cronJobs } from '@/store/cron'
import {
  $globalNavCollapsed,
  $globalNavDragWidth,
  $globalNavEffectiveWidth,
  $globalNavHidden,
  $globalNavWidth,
  clampGlobalNavDragWidth,
  clampGlobalNavWidth,
  GLOBAL_NAV_COLLAPSE_SNAP_PX,
  GLOBAL_NAV_EXPAND_SNAP_PX,
  globalNavCollapsedWidth,
  globalNavMaxWidth,
  globalNavMinWidth,
  globalNavProgress,
  globalNavRestWidth,
  setGlobalNavCollapsed,
  setGlobalNavWidth
} from '@/store/global-nav'
import { recordIaAction } from '@/store/ia-metrics'
import type { IaAction } from '@/store/ia-metrics-contract'
import { $inboxAvailable, $inboxUnreadCount } from '@/store/inbox'
import { $sidebarOpen, toggleSidebarOpen } from '@/store/layout'
import { useProMode } from '@/store/pro-mode'
import { defaultRailNavOrder } from '@/store/rail-nav'
import { openRouteTile } from '@/store/route-tiles'
import { $selectedStoredSessionId } from '@/store/session'
import { $focusedSessionIsTile } from '@/store/session-focus'
import { applySidebarNavPrefs, SIDEBAR_NAV_PREFS_AREA } from '@/store/sidebar-nav'

import { useConnectionsCopy } from '../../capabilities/connectors/redesign/connections-copy'
import { $pageHasSidebar, togglePageSidebar } from '../../overlays/page-sidebar'
import { preloadRailPage } from '../../page-views'
import { railPluginPages } from '../../pro/brain-apps'
import { BrainMenuScroll } from '../../pro/brain-menu-scroll'
import { BrainNewChat } from '../../pro/brain-new-chat'
import { BrainRailList, BrainRailProjects } from '../../pro/brain-rail-list'
import { SolidGlyph } from '../../pro/solid-glyph'
import { $widthClass } from '../../redesign/breakpoints'
import { PortalSettingsMenu } from '../../redesign/portal-settings-menu'
import { PortalUpdateRow } from '../../redesign/portal-update-row'
import {
  appViewForPath,
  ARTIFACTS_ROUTE,
  CAPABILITIES_ROUTE,
  CONNECTIONS_ROUTE,
  CRON_ROUTE,
  isOverlayView,
  NEW_CHAT_ROUTE,
  PROFILES_ROUTE,
  sessionRoute,
  SETTINGS_ROUTE
} from '../../routes'
import { routineNeedsAttention } from '../../routines/routine-model'
import { useRoutinesCopy } from '../../routines/routines-copy'
import { selectRoutine } from '../../routines/routines-store'
import { $openSheet } from '../../shell/shell-sheet'
import type { SidebarNavItem } from '../../types'
import type { NewSessionSplitHandler } from '../new-session-drag'

import { INBOX_NAV_ITEM, inboxNavShown } from './inbox-nav-badge'
import { CONTEXT_SPLIT_KIT, SplitSubmenu } from './split-submenu'
import { useIaNavigationMetrics } from './use-ia-navigation-metrics'
import { useSimplifiedPluginPages } from './use-simplified-plugin-pages'

interface SimplifiedGlobalNavProps {
  onNavigate: (item: SidebarNavItem) => void
  footer?: ReactNode
  /** Brain (Pro Mode): projects, pins, group chats and agents under the navigation (app/pro). */
  brainSections?: ReactNode
  /** Brain (Pro Mode): where a New chat dragged or split out of the menu opens. */
  onNewSessionSplit?: NewSessionSplitHandler
}

/** Only Chats keeps a list panel beside the stage (HADESK-265 §6). */
const PANEL_AREAS = new Set(['chat'])
/** Picking one of these in the rail lands on its top level, even when it is already on screen:
 *  Routines shows its list, not the routine opened last. */
const RAIL_LANDINGS: Partial<Record<string, () => void>> = { cron: () => selectRoutine(null) }
interface PanelToggle {
  shown: boolean
  toggle: () => void
  label: string
}

/** The open destination's own panel, which its rail button folds and brings back (Figma 1054:20985,
 *  1054:21668), so the way to collapse never moves: Chats toggles the chat sidebar, a page with a
 *  panel toggles that panel. Docked on a wide window, a sheet below it. Null when the destination is
 *  not open or has no panel. */
function usePanelToggle(): (area: string, active: boolean) => null | PanelToggle {
  const { t } = useI18n()
  const sidebarOpen = useStore($sidebarOpen)
  const wide = useStore($widthClass) === 'wide'
  const sheet = useStore($openSheet)
  const pageHasSidebar = useStore($pageHasSidebar)
  // Brain (Pro Mode): the chat list lives in this rail (app/pro/pro-nav-sections.tsx), so Chats just opens the chat.
  const pro = useProMode()
  const copy = t.simplifiedAgents

  return (area, active) => {
    if (!active || (pro && area === 'chat')) {
      return null
    }

    if (area === 'chat') {
      const shown = wide ? sidebarOpen : sheet === 'sessions'

      return { shown, toggle: toggleSidebarOpen, label: shown ? copy.hideChats : copy.showChats }
    }

    if (!PANEL_AREAS.has(area) || !pageHasSidebar) {
      return null
    }

    const shown = wide ? sidebarOpen : sheet === 'page'

    return { shown, toggle: togglePageSidebar, label: shown ? copy.hidePanel : copy.showPanel }
  }
}

interface RailButtonProps {
  active: boolean
  area: string
  children: ReactNode
  collapsed: boolean
  /** Something here needs the user (Routines: a failed or overdue routine), as a dot or count. */
  alert?: string
  unreadCount?: number
  label: string
  metric?: IaAction
  onNavigate: () => void
  panel: null | PanelToggle
  /** Where the splash points; unset falls back to `area`, null keeps this button off the map. */
  spot?: null | string
}

/** One global nav destination. The same row tree paints at every width (HADESK-326): the icon pill
 *  and its label interpolate from CSS custom properties, so crossing a threshold never remounts or
 *  recentres the glyph. The row's tooltip stays mounted but dormant above p = 0. */
function RailButton({
  active,
  alert,
  area,
  children,
  collapsed,
  unreadCount = 0,
  label,
  metric,
  onNavigate,
  panel,
  spot
}: RailButtonProps) {
  const { t } = useI18n()
  const description = unreadCount > 0 ? t.inbox.unreadCount(unreadCount) : alert
  const tipLabel = description ? `${label} · ${description}` : label
  const handleClick = () => {
    if (metric) {
      recordIaAction(metric)
    }

    if (panel) {
      panel.toggle()

      return
    }

    // Arriving never reopens a panel the user folded away: hiding the chat list is this window's
    // choice and survives a trip through any other page; only the open destination's button folds it.
    onNavigate()
  }

  const row = (
    <button
      aria-current={active ? 'page' : undefined}
      aria-description={description}
      aria-expanded={panel ? panel.shown : undefined}
      aria-label={label}
      className="portal-nav-row"
      // Rail destinations have no right-click menu: skip the app-wide fallback
      // menu, and keep the browser's own menu off in the Webapp too.
      data-context-menu-skip=""
      data-nav-spot={spot === null ? undefined : (spot ?? area)}
      onClick={handleClick}
      onContextMenu={event => event.preventDefault()}
      onFocus={() => preloadRailPage(area)}
      onPointerEnter={() => preloadRailPage(area)}
      type="button"
    >
      <span aria-hidden className="portal-nav-row-icon">
        {children}
        {alert && <span aria-hidden className="portal-nav-row-dot" data-slot="rail-alert" />}
        {unreadCount > 0 && <span aria-hidden data-slot="rail-alert" data-tone="news" />}
      </span>
      <span className="portal-nav-row-label">{label}</span>
      {unreadCount > 0 && (
        <span aria-hidden className="portal-nav-row-count">
          {unreadCount}
        </span>
      )}
    </button>
  )

  return (
    <Tip
      disabled={!collapsed}
      label={panel ? <TipKeybindLabel actionId="view.toggleSidebar" text={panel.label} /> : tipLabel}
      placement="left-rail"
    >
      {row}
    </Tip>
  )
}

/** Blue Hermes wing badge (HADESK-265 §2: 16×28 vertical badge centred on the 16px icon column).
 *  It doubles as the rail's collapse/expand control — except in compact, where the rail is always
 *  the icon strip and the badge is decoration, not a control. */
function GlobalNavWingBadge({
  collapsed,
  compact,
  navId,
  onToggle
}: {
  collapsed: boolean
  compact: boolean
  navId: string
  onToggle: () => void
}) {
  const { t } = useI18n()
  const glyph = (
    <span
      aria-hidden
      className="portal-nav-wing-glyph"
      style={{
        WebkitMaskImage: `url(${catalogWingRetro})`,
        maskImage: `url(${catalogWingRetro})`
      }}
    />
  )

  if (compact) {
    return (
      <span aria-hidden className="portal-nav-wing-badge" data-slot="global-nav-badge">
        {glyph}
      </span>
    )
  }

  return (
    <Tip label={collapsed ? t.titlebar.showSidebar : t.titlebar.hideSidebar} placement="left-rail">
      <button
        aria-controls={navId}
        aria-expanded={!collapsed}
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        className="portal-nav-wing-badge"
        data-slot="global-nav-badge"
        onClick={onToggle}
        type="button"
      >
        {glyph}
      </button>
    </Tip>
  )
}

interface RailSplitMenuProps {
  /** Brain (Pro Mode): the row's own moves within the menu (app/pro/brain-rail-list.tsx). */
  arrange?: ReactNode
  children: ReactNode
  label: string
  openInSplitLabel: string
  /** Unset: the page has no split tile of its own (Chat). */
  splitRoute?: string
  settingsAction?: { label: string; onSelect: () => void }
}

/** Right-click menu on route-backed rail buttons: opens any page in a split tile (Classic parity),
 *  and retains a plugin page's own Settings shortcut when present. */
function RailSplitMenu({ arrange, children, label, openInSplitLabel, settingsAction, splitRoute }: RailSplitMenuProps) {
  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <span className="contents">{children}</span>
      </ContextMenuTrigger>
      <ContextMenuContent aria-label={label}>
        {settingsAction ? (
          <>
            <ContextMenuItem onSelect={settingsAction.onSelect}>
              <Codicon name="settings-gear" />
              {settingsAction.label}
            </ContextMenuItem>
            <ContextMenuSeparator />
          </>
        ) : null}
        {arrange}
        {arrange && splitRoute ? <ContextMenuSeparator /> : null}
        {splitRoute && (
          <SplitSubmenu
            kit={CONTEXT_SPLIT_KIT}
            label={openInSplitLabel}
            onSplit={dir => openRouteTile(splitRoute, dir)}
          />
        )}
      </ContextMenuContent>
    </ContextMenu>
  )
}

/** The Routines destination's dot (proposal point 3): how many routines need attention, from the
 *  snapshot the sidebar sync keeps for every agent. Nothing when all is well. */
function useRoutinesAlert(): string | undefined {
  const jobs = useStore($cronJobs)
  const copy = useRoutinesCopy()
  const count = jobs.filter(job => routineNeedsAttention(job)).length

  return count ? copy.railAttention(count) : undefined
}

/** Width at which a collapsing label finishes fading; higher than the expanding start so text is
 *  gone before the edge sweeps across it. */
const COLLAPSING_LABEL_START = 0.45

const clamp01 = (value: number) => Math.min(1, Math.max(0, value))

function describeNavWidth(collapsed: boolean, width: number): string {
  return collapsed ? 'Collapsed' : `Expanded, ${Math.round(width)} pixels wide`
}

type NavDirection = 'collapsing' | 'expanding'

/** The CSS custom properties every painted dimension interpolates from: one progress value, so the
 *  icon pill, glyph, radii and label all travel together and nothing recentres mid-drag. */
function navProgressStyle(width: number, direction: NavDirection): CSSProperties {
  const progress = globalNavProgress(width)
  const start = direction === 'collapsing' ? COLLAPSING_LABEL_START : 0.3
  const span = direction === 'collapsing' ? 0.55 : 0.6
  const reveal = clamp01((progress - start) / span)
  const eased = 1 - Math.pow(1 - reveal, 3)

  return {
    '--nav-count-opacity': clamp01((progress - 0.7) / 0.3),
    '--nav-glyph-size': `${20 - 4 * progress}px`,
    '--nav-label-opacity': progress === 0 ? 0 : reveal,
    '--nav-label-x': `${(1 - eased) * -8}px`,
    '--nav-p': progress,
    '--nav-row-radius': `${8 - 2 * progress}px`,
    '--nav-search-opacity': clamp01((progress - 0.75) / 0.25),
    '--nav-unread-opacity': 1 - clamp01((progress - 0.6) / 0.3)
  } as CSSProperties
}

/** Where the menu stands: at its width, or put away whole past the window's edge. */
const navPlace = (width: number, hidden: boolean): CSSProperties => ({
  marginInlineStart: hidden ? `${-width}px` : undefined,
  width: `${width}px`
})

/** The community's rows: its own destinations, then the plugin pages under a hairline. */
function CommunityRailRows({ pages, plugins }: { pages: ReactNode[]; plugins: ReactNode[] }) {
  return (
    <>
      <div
        className={cn('portal-rail-group', plugins.length > 0 ? 'shrink-0' : 'min-h-0 flex-1 overflow-y-auto')}
        data-slot="rail-core"
      >
        {pages}
      </div>
      {plugins.length > 0 && (
        <>
          <div className="portal-rail-divider" data-slot="rail-divider" role="separator" />
          <div className="portal-rail-group portal-rail-plugins scroll-fade-y" data-slot="rail-plugins">
            {plugins}
          </div>
        </>
      )}
    </>
  )
}

/** Hover-open delay for the resize handle, matching `Tip`'s default: a cursor crossing the
 *  six-pixel strip with no intent must not flash the hint. */
const RESIZE_TIP_DELAY_MS = 200

/** Minimum vertical clearance from the rail's top and bottom edges to the drag pill's centre, so
 *  the ~26px release hint stays inside the rail and clear of top/bottom chrome at drag extremes. */
const DRAG_PILL_EDGE_INSET_PX = 24

function clampDragPillY(localY: number, railHeight: number): number {
  const safeY = Number.isFinite(localY) ? localY : DRAG_PILL_EDGE_INSET_PX

  if (railHeight <= 0) {
    return Math.max(DRAG_PILL_EDGE_INSET_PX, Math.round(safeY))
  }

  const inset = Math.min(DRAG_PILL_EDGE_INSET_PX, railHeight / 2)

  return Math.round(Math.min(railHeight - inset, Math.max(inset, safeY)))
}

/** True only when keyboard input drove the focus — the one focus state allowed to keep the
 *  separator's tip open. Radix opens a tip on ANY trigger focus, so a pointer click or drag must
 *  never latch it; the device behind the last interaction (not `:focus-visible`, which Chromium
 *  reports after mouse-driven focus restores) is `suppressNonKeyboardFocusOpen`'s own gate. */
function hasKeyboardFocus(): boolean {
  return lastInputModality() === 'keyboard'
}

/** How long the menu takes to leave through the window's edge or come back (app/pro/brain-rail.css). */
const HIDE_MS = 260

/** Brain (Pro Mode): the whole menu put away. The root says so to the pages beside it, and marks the trip itself, the
 *  only time they follow with a transition. Put away, it can still come out over the page (store/brain-nav-peek.ts):
 *  `hidden` is its room beside the page, `away` whether it is out of sight. */
function useNavHidden(compact: boolean): { away: boolean; hidden: boolean } {
  const pro = useProMode()
  const hidden = useStore($globalNavHidden) && pro && !compact
  const peek = useStore($brainNavPeek) && hidden
  const shown = useRef(hidden)

  useNavPeekAttribute(peek, hidden)

  useLayoutEffect(() => {
    const root = document.documentElement

    root.toggleAttribute('data-brain-nav-hidden', hidden)

    if (shown.current === hidden) {
      return
    }

    shown.current = hidden
    root.setAttribute('data-brain-nav-sliding', '')
    const timer = window.setTimeout(() => root.removeAttribute('data-brain-nav-sliding'), HIDE_MS)

    return () => {
      window.clearTimeout(timer)
      root.removeAttribute('data-brain-nav-sliding')
    }
  }, [hidden])

  useLayoutEffect(() => () => document.documentElement.removeAttribute('data-brain-nav-hidden'), [])

  return { away: hidden && !peek, hidden }
}

/** The menu out over the page floats there, from its trip out until its trip back has ended. */
function useNavPeekAttribute(peek: boolean, hidden: boolean) {
  useLayoutEffect(() => {
    const root = document.documentElement

    if (peek || !hidden) {
      root.toggleAttribute('data-brain-nav-peek', peek)

      return
    }

    const timer = window.setTimeout(() => root.removeAttribute('data-brain-nav-peek'), HIDE_MS)

    return () => window.clearTimeout(timer)
  }, [hidden, peek])

  useLayoutEffect(() => () => document.documentElement.removeAttribute('data-brain-nav-peek'), [])
}

/** Search fades in with the names; Brain's rail, folded to icons, keeps it at its head instead (pro-surfaces.css). */
const navSearchAway = (progress: number, pro: boolean): boolean => progress < 1 && !(pro && progress === 0)

/** Manages global nav sidebar width CSS var sync, `[` keyboard toggle, edge drag-resize/collapse and
 *  the splitter's keyboard/resize contract (HADESK-326). */
function useGlobalNavResize() {
  const widthClass = useStore($widthClass)
  const compact = widthClass === 'compact'
  const storedCollapsed = useStore($globalNavCollapsed)
  const collapsed = compact || storedCollapsed
  const dragWidth = useStore($globalNavDragWidth)
  const storedEffectiveWidth = useStore($globalNavEffectiveWidth)
  const effectiveWidth = compact ? globalNavCollapsedWidth() : storedEffectiveWidth
  const progress = globalNavProgress(effectiveWidth)
  const { away, hidden } = useNavHidden(compact)
  const [dragging, setDragging] = useState(false)
  const [direction, setDirection] = useState<NavDirection>('expanding')
  const [suppressHover, setSuppressHover] = useState(false)
  const [announcement, setAnnouncement] = useState('')
  const [ariaValueText, setAriaValueText] = useState(() => describeNavWidth(collapsed, effectiveWidth))
  const dragRef = useRef<{ moved: boolean; startX: number; startWidth: number } | null>(null)
  const navRef = useRef<HTMLElement | null>(null)
  const cleanupDragRef = useRef<(() => void) | null>(null)
  const crossedCollapseSnap = useRef(false)
  const navId = useId()

  // HADESK-326 tooltip lifecycle: a 6px strip has no room for a linger. The hint is hover-only
  // (opened by our timer, closed the instant the pointer leaves) or keyboard-focus-only; Radix's
  // own hover/focus transitions are gated so a click/drag can never latch it open.
  const [tipOpen, setTipOpen] = useState(false)
  const tipTimerRef = useRef<number | null>(null)
  const pointerInsideRef = useRef(false)
  const suppressHoverRef = useRef(false)
  const keyboardFocusRef = useRef(false)

  const cancelTipTimer = useCallback(() => {
    if (tipTimerRef.current !== null) {
      window.clearTimeout(tipTimerRef.current)
      tipTimerRef.current = null
    }
  }, [])

  const closeResizeTip = useCallback(() => {
    cancelTipTimer()
    setTipOpen(false)
  }, [cancelTipTimer])

  /** Hover may open the hint only while the pointer is on the strip, no drag owns the pointer,
   *  and a release has not muted the edge. */
  const canHoverOpenTip = useCallback(
    () => pointerInsideRef.current && !dragRef.current && !suppressHoverRef.current,
    []
  )

  const scheduleResizeTip = useCallback(() => {
    if (tipTimerRef.current !== null) {
      return
    }

    tipTimerRef.current = window.setTimeout(() => {
      tipTimerRef.current = null

      if (canHoverOpenTip()) {
        setTipOpen(true)
      }
    }, RESIZE_TIP_DELAY_MS)
  }, [canHoverOpenTip])

  const onResizeTipOpenChange = useCallback(
    (open: boolean) => {
      if (open) {
        // Radix also requests an open on its own hover/focus timers. Accept only when the
        // pointer is deliberately on the strip or the separator holds keyboard focus.
        if (keyboardFocusRef.current || canHoverOpenTip()) {
          cancelTipTimer()
          setTipOpen(true)
        }

        return
      }

      // Radix's pointerleave close must not dismiss a tip that Tab focus still owns.
      if (!keyboardFocusRef.current) {
        closeResizeTip()
      }
    },
    [cancelTipTimer, canHoverOpenTip, closeResizeTip]
  )

  /** Fold or unfold the rail in ONE layout pass. The click path never animates the painted
   *  width: a per-frame width change relaid out the workspace, the transcript and the terminal
   *  (with every ResizeObserver they own) 15–30 times for a motion the user reads in two. The
   *  rail's own label/count fades ride the compositor (portal-shell.css) instead. */
  const settle = useCallback((nextCollapsed: boolean, width: number) => {
    const start = $globalNavEffectiveWidth.get()
    const target = nextCollapsed ? globalNavCollapsedWidth() : clampGlobalNavWidth(width)

    setDirection(target < start ? 'collapsing' : 'expanding')
    setAriaValueText(describeNavWidth(nextCollapsed, target))

    if (nextCollapsed !== $globalNavCollapsed.get()) {
      setAnnouncement(nextCollapsed ? 'Sidebar collapsed' : 'Sidebar expanded')
    }

    setGlobalNavCollapsed(nextCollapsed)

    if (!nextCollapsed) {
      setGlobalNavWidth(width)
    }

    // Clear LAST: while it is set the painted width is already the target, so neither the old
    // expanded width nor the collapsed strip can flash between the store writes.
    $globalNavDragWidth.set(null)
  }, [])

  const toggleNav = useCallback(() => {
    // Put away whole, it comes back first, as it was.
    if (hidden) {
      $globalNavHidden.set(false)

      return
    }

    // Compact lays the rail out at its icon width; there is no remembered width to open here, and
    // toggling would only rewrite the stored preference a wide window should keep.
    if (compact) {
      return
    }

    if (globalNavProgress($globalNavEffectiveWidth.get()) === 0) {
      settle(false, globalNavRestWidth($globalNavWidth.get()))
    } else {
      settle(true, globalNavCollapsedWidth())
    }
  }, [compact, hidden, settle])

  useEffect(() => {
    return () => {
      cancelTipTimer()
      cleanupDragRef.current?.()
      $globalNavDragWidth.set(null)
    }
  }, [cancelTipTimer])

  // Mirror live sidebar width onto :root so workspace frames, overlays, and status bar stay aligned.
  useLayoutEffect(() => {
    const root = document.documentElement
    root.style.setProperty('--portal-rail-width', hidden ? '0px' : `${effectiveWidth}px`)
    root.dataset.globalNavCollapsed = collapsed ? 'true' : 'false'

    return () => {
      root.style.removeProperty('--portal-rail-width')
      delete root.dataset.globalNavCollapsed
    }
  }, [collapsed, effectiveWidth, hidden])

  // `[` toggles the global nav sidebar between collapsed (80px) and remembered expanded width (§4).
  // Capture phase runs ahead of chat type-to-focus in use-keybinds.ts so `[` works on Chat too.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.key !== '[' ||
        event.repeat ||
        event.isComposing ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        event.defaultPrevented
      ) {
        return
      }

      if (dragRef.current || isEditableTarget(event.target)) {
        return
      }

      if (
        document.querySelector('[role="menu"], [role="dialog"], [role="alertdialog"], [role="listbox"], [aria-modal="true"]') !== null
      ) {
        return
      }

      event.preventDefault()
      event.stopPropagation()
      toggleNav()
    }

    window.addEventListener('keydown', onKeyDown, true)

    return () => window.removeEventListener('keydown', onKeyDown, true)
  }, [toggleNav])

  const onResizePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || compact) {
      return
    }

    const handle = event.currentTarget
    // Focus that Tab granted survives a click on the strip; focus a pointer granted does not.
    const keyboardOwnedFocus = keyboardFocusRef.current

    // A pointer never owns the hint: cancel a pending hover open, and drop pointer-granted focus
    // so Radix's focus-open cannot outlive the cursor.
    keyboardFocusRef.current = false
    closeResizeTip()
    pointerInsideRef.current = true
    suppressHoverRef.current = false

    if (document.activeElement === handle && !keyboardOwnedFocus) {
      handle.blur()
    }

    // No mouse focus on the separator: Radix opens a tip on ANY trigger focus, so a click or drag
    // would latch the hint to the strip after the pointer left.
    event.preventDefault()
    cleanupDragRef.current?.()

    const pointerId = event.pointerId
    const nav = navRef.current
    const navRect = nav?.getBoundingClientRect()
    const scale = browserUiScale(nav, navRect)
    const navTop = navRect?.top ?? 0
    const navHeight = navRect && navRect.height > 0 ? navRect.height / scale : 0
    const isRtl = getComputedStyle(document.documentElement).direction === 'rtl'
    const startWidth = $globalNavEffectiveWidth.get()
    const wasCollapsed = startWidth <= globalNavCollapsedWidth()
    let lastPillY: null | number = null

    const updateDragPillY = (clientY: number) => {
      if (wasCollapsed || !nav) {
        return
      }

      const nextY = clampDragPillY((clientY - navTop) / scale, navHeight)

      if (nextY !== lastPillY) {
        lastPillY = nextY
        nav.style.setProperty('--nav-drag-pill-y', `${nextY}px`)
      }
    }

    dragRef.current = { moved: false, startX: event.clientX, startWidth }
    $globalNavDragWidth.set(startWidth)
    updateDragPillY(event.clientY)
    setDragging(true)
    setSuppressHover(false)
    crossedCollapseSnap.current = false
    handle.setPointerCapture?.(pointerId)

    const onMove = (moveEvent: PointerEvent) => {
      const drag = dragRef.current

      if (!drag) {
        return
      }

      // The pointer went up somewhere the window missed (e.g. another app stole it): end the drag.
      if (moveEvent.buttons === 0) {
        finish()

        return
      }

      updateDragPillY(moveEvent.clientY)

      const rawDelta = moveEvent.clientX - drag.startX
      const delta = isRtl ? -rawDelta : rawDelta

      if (Math.abs(delta) > 3) {
        drag.moved = true
      }

      const previous = $globalNavDragWidth.get() ?? drag.startWidth
      const next = clampGlobalNavDragWidth(drag.startWidth + delta)

      if (next !== previous) {
        setDirection(next < previous ? 'collapsing' : 'expanding')
      }

      $globalNavDragWidth.set(next)

      if (!wasCollapsed && next < GLOBAL_NAV_COLLAPSE_SNAP_PX && !crossedCollapseSnap.current) {
        crossedCollapseSnap.current = true
        setAnnouncement('Release to collapse')
      }
    }

    const detach = () => {
      dragRef.current = null
      cleanupDragRef.current = null
      nav?.style.removeProperty('--nav-drag-pill-y')
      setDragging(false)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', finish)
      window.removeEventListener('pointercancel', finish)
      window.removeEventListener('blur', finish)
      handle.removeEventListener('lostpointercapture', finish)

      if (handle.hasPointerCapture?.(pointerId)) {
        handle.releasePointerCapture(pointerId)
      }
    }

    const finish = () => {
      const drag = dragRef.current

      if (!drag) {
        return
      }

      // Already rubber-banded once in onMove: releasing hands the painted width straight to the snap.
      const finalWidth = $globalNavDragWidth.get() ?? drag.startWidth
      detach()
      // Hide the blue line and its hint until the pointer leaves and comes back.
      suppressHoverRef.current = true
      setSuppressHover(true)
      closeResizeTip()

      if (!drag.moved) {
        if (wasCollapsed) {
          settle(false, globalNavRestWidth($globalNavWidth.get()))
        } else {
          settle(true, globalNavCollapsedWidth())
        }

        return
      }

      if (wasCollapsed) {
        if (finalWidth > GLOBAL_NAV_EXPAND_SNAP_PX) {
          settle(false, finalWidth)
        } else {
          settle(true, globalNavCollapsedWidth())
        }

        return
      }

      if (finalWidth < GLOBAL_NAV_COLLAPSE_SNAP_PX) {
        settle(true, globalNavCollapsedWidth())
      } else {
        settle(false, finalWidth)
      }
    }

    cleanupDragRef.current = detach
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', finish)
    window.addEventListener('pointercancel', finish)
    window.addEventListener('blur', finish)
    handle.addEventListener('lostpointercapture', finish)
  }

  const onResizeKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const current = $globalNavEffectiveWidth.get()
    const isCollapsed = globalNavProgress(current) === 0

    if (event.key === 'Escape') {
      keyboardFocusRef.current = false
      closeResizeTip()

      return
    }

    if (event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar') {
      event.preventDefault()
      event.stopPropagation()
      toggleNav()
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      event.stopPropagation()
      settle(false, isCollapsed ? globalNavRestWidth($globalNavWidth.get()) : clampGlobalNavWidth(current + 8))
    } else if (event.key === 'ArrowLeft' && !isCollapsed) {
      event.preventDefault()
      event.stopPropagation()

      if (current <= globalNavMinWidth()) {
        settle(true, globalNavCollapsedWidth())
      } else {
        settle(false, clampGlobalNavWidth(current - 8))
      }
    }
  }

  const onResizeFocus = () => {
    const width = $globalNavEffectiveWidth.get()
    setAriaValueText(describeNavWidth(globalNavProgress(width) === 0, width))

    if (hasKeyboardFocus()) {
      keyboardFocusRef.current = true
      cancelTipTimer()
      setTipOpen(true)
    }
  }

  const onResizePointerEnter = () => {
    pointerInsideRef.current = true
    suppressHoverRef.current = false
    setSuppressHover(false)

    if (!dragging && !keyboardFocusRef.current) {
      scheduleResizeTip()
    }
  }

  const onResizePointerLeave = () => {
    pointerInsideRef.current = false
    suppressHoverRef.current = false
    setSuppressHover(false)

    if (!keyboardFocusRef.current) {
      closeResizeTip()
    }
  }

  const onResizeBlur = () => {
    keyboardFocusRef.current = false
    closeResizeTip()
  }

  const collapsingPreview = !collapsed && dragging && dragWidth !== null && dragWidth < GLOBAL_NAV_COLLAPSE_SNAP_PX
  const resizeHint = collapsed ? 'Drag to resize · click to expand' : 'Drag to resize · click to collapse'

  return {
    announcement,
    ariaValueText,
    collapsed: progress === 0,
    collapsingPreview,
    compact,
    direction,
    dragging,
    away,
    effectiveWidth,
    navId,
    navRef,
    onResizeBlur,
    onResizeFocus,
    onResizeKeyDown,
    onResizePointerDown,
    onResizePointerEnter,
    onResizePointerLeave,
    onResizeTipOpenChange,
    progress,
    resizeHint,
    suppressHover,
    tipOpen,
    toggleNav
  }
}

const ACCOUNT_MENU_DESTINATIONS = new Set<string>(['profiles', 'connections', 'capabilities'])

/** Brain (Pro Mode): one "Chat" row that starts a plain chat, as Brain's New session row did. */
function chatRowIdentity(pro: boolean, copy: { chat: string; chats: string }) {
  return pro ? { label: copy.chat, action: 'new-chat' as const } : { label: copy.chats, action: undefined }
}

/** The redesign's global nav sidebar (HADESK-265 / Figma 2660:22050, HADESK-326): a 200px default
 *  labelled sidebar that resizes 200–240px and collapses to an 80px icon strip, one row tree at
 *  every width so the glyphs and their labels interpolate instead of swapping. */
export function SimplifiedGlobalNav({
  brainSections,
  onNavigate,
  onNewSessionSplit,
  footer
}: SimplifiedGlobalNavProps) {
  const { t } = useI18n()
  const { pathname, search } = useLocation()
  const focusedSessionIsTile = useStore($focusedSessionIsTile)
  // Chats goes to the main chat's route, never a tile's: the route names the main chat, so a focused
  // tile returns to the layout it sits in instead of being pulled into the main pane.
  const sessionId = useStore($selectedStoredSessionId)
  const panelFor = usePanelToggle()
  const connCopy = useConnectionsCopy()
  const {
    announcement,
    ariaValueText,
    collapsed,
    collapsingPreview,
    compact,
    direction,
    dragging,
    away,
    effectiveWidth,
    navId,
    navRef,
    onResizeBlur,
    onResizeFocus,
    onResizeKeyDown,
    onResizePointerDown,
    onResizePointerEnter,
    onResizePointerLeave,
    onResizeTipOpenChange,
    progress,
    resizeHint,
    suppressHover,
    tipOpen,
    toggleNav
  } = useGlobalNavResize()
  const routeView =
    pathname === SETTINGS_ROUTE && new URLSearchParams(search).get('agentProfile')
      ? 'profiles'
      : appViewForPath(pathname)
  // A focused tile makes the rail follow the chat, except under an overlay (Settings): that covers
  // the whole tree, so Chats must navigate back instead of folding a sidebar nobody can see.
  const view = focusedSessionIsTile && !isOverlayView(routeView) ? 'chat' : routeView
  const pluginPages = useSimplifiedPluginPages()
  const navPrefs = useContributions(SIDEBAR_NAV_PREFS_AREA)
  const inboxAvailable = useStore($inboxAvailable)
  const inboxUnreadCount = useStore($inboxUnreadCount)
  const routinesAlert = useRoutinesAlert()
  const pro = useProMode()
  const appsInMenu = useAppsInMenu()
  useIaNavigationMetrics(view)
  const searchAway = navSearchAway(progress, pro)
  // (the session list, the profile switcher), so a nav preference never moves or hides them, just as
  // Settings stays at the foot. The rest are classic's nav rows by the same ids, and plugin pages.
  const anchored = [
    {
      id: 'chat',
      ...chatRowIdentity(pro, t.simplifiedAgents),
      icon: 'comment-discussion',
      area: 'chat',
      route: sessionId ? sessionRoute(sessionId) : NEW_CHAT_ROUTE,
      active: view === 'chat',
      metric: 'ia.rail.chat',
      spot: undefined
    },
    {
      id: 'profiles',
      label: t.profiles.title,
      icon: 'robot',
      area: 'profiles',
      route: PROFILES_ROUTE,
      active: view === 'profiles',
      metric: 'ia.rail.profiles',
      spot: undefined
    }
  ] as const

  const movable = [
    {
      // The redesign's Connections keeps the splash's capability spotlight: its "connections" row
      // points at the apps surface this rail button opens.
      id: 'connections',
      label: connCopy.page.title,
      icon: 'symbol-misc',
      area: 'connections',
      route: CONNECTIONS_ROUTE,
      active: view === 'connections',
      metric: 'ia.rail.capabilities',
      spot: 'capabilities'
    },
    {
      id: 'capabilities',
      label: 'Hermes Market',
      icon: 'plug',
      area: 'capabilities',
      route: CAPABILITIES_ROUTE,
      active: view === 'capabilities',
      // One counter covers both halves of the split, so the telemetry schema stays put.
      metric: 'ia.rail.capabilities',
      spot: null
    },
    {
      id: 'artifacts',
      label: t.simplifiedAgents.library,
      icon: 'files',
      area: 'artifacts',
      route: ARTIFACTS_ROUTE,
      active: view === 'artifacts',
      metric: 'ia.rail.artifacts',
      spot: undefined
    },
    // Figma's Routines glyph is a clock (16292:15264).
    {
      id: 'cron',
      label: t.cron.title,
      icon: 'clock',
      area: 'cron',
      route: CRON_ROUTE,
      active: view === 'cron',
      metric: 'ia.rail.cron',
      spot: undefined
    }
  ] as const

  const coreItem = ({ icon, ...item }: (typeof anchored)[number] | (typeof movable)[number]) => ({
    ...item,
    codicon: icon as string,
    // Figma's rail robot (906:19430) fills the glyph box on the other glyphs' pixel grid; the agent
    // tile's robot is the same drawing at three quarters, so the rail keeps its own asset.
    icon: (props: { className?: string }) =>
      icon === 'robot' ? (
        <span
          aria-hidden
          className={cn('portal-rail-robot bg-current', props.className)}
          style={{ mask: `url("${figmaRobot}") center / contain no-repeat` }}
        />
      ) : (
        <Codicon name={icon} {...props} />
      )
  })

  const pluginRow = (page: (typeof pluginPages)[number]) => ({
    ...page,
    area: 'plugin' as const,
    metric: 'ia.rail.plugin' as const,
    spot: undefined,
    // A plugin page owns its route's subtree (`/board/settings` is still the board).
    active: !focusedSessionIsTile && (pathname === page.route || pathname.startsWith(`${page.route}/`))
  })

  // Brain (Pro Mode): a plugin page that replaces a core destination takes its place among the core rows, as in
  // Brain's classic sidebar — Automations stands where Routines stood, and Routines leaves the rail. The other plugin
  // pages are the Apps menu's, or rows here without it (app/pro/brain-apps.ts).
  const { rows, standIns } = railPluginPages(pluginPages, pro, appsInMenu)

  const items = [
    ...anchored.map(coreItem),
    ...applySidebarNavPrefs(
      [
        ...movable.map(item => {
          const page = standIns.get(item.id)

          return page ? { ...pluginRow(page), core: true } : coreItem(item)
        }),
        {
          ...INBOX_NAV_ITEM,
          codicon: 'inbox',
          label: t.sidebar.nav.inbox,
          area: 'inbox',
          active: view === 'inbox',
          metric: undefined,
          spot: undefined
        },
        ...rows.map(pluginRow)
      ].filter(inboxNavShown(inboxAvailable)),
      navPrefs
    )
    // Brain (Pro Mode): these open from the agent menu at the foot of the sidebar (brain-menu-rows.tsx).
  ].filter(item => !(pro && ACCOUNT_MENU_DESTINATIONS.has(item.id)))

  const pluginStart = items.findLastIndex(item => item.area !== 'plugin' || 'core' in item) + 1
  const primaryItems = items.slice(0, pluginStart)
  const pluginItems = items.slice(pluginStart)

  const openItem = (item: (typeof items)[number]) => {
    RAIL_LANDINGS[item.area]?.()
    onNavigate(item)
  }

  const chatItem = items.find(item => item.area === 'chat')

  const renderRailItem = (item: (typeof items)[number], arrange?: ReactNode) => {
    // Brain (Pro Mode): with room for it, the chat row is New chat and its agent picker; the icon rail keeps the icon.
    if (pro && item.area === 'chat' && !collapsed) {
      return (
        <BrainNewChat
          onFallback={() => onNavigate({ ...item, action: 'new-session', route: undefined })}
          onSplit={onNewSessionSplit}
        />
      )
    }

    const button = (
      <RailButton
        active={item.active}
        alert={item.area === 'cron' ? routinesAlert : undefined}
        area={item.area}
        collapsed={collapsed}
        key={item.id}
        label={item.label}
        metric={item.metric}
        onNavigate={() => openItem(item)}
        panel={panelFor(item.area, item.active)}
        spot={item.spot}
        unreadCount={item.area === 'inbox' ? inboxUnreadCount : undefined}
      >
        {pro ? <SolidGlyph name={item.codicon} /> : <item.icon />}
      </RailButton>
    )

    if (item.area === 'chat' && !arrange) {
      return button
    }

    const settingsRoute =
      'settingsRoute' in item && typeof item.settingsRoute === 'string' ? item.settingsRoute : undefined

    return (
      <RailSplitMenu
        arrange={arrange}
        key={item.id}
        label={item.label}
        openInSplitLabel={t.sidebar.row.openInSplit}
        settingsAction={
          settingsRoute
            ? {
                label: t.skills.plugins.settingsToggle(item.label),
                onSelect: () => onNavigate({ ...item, route: settingsRoute })
              }
            : undefined
        }
        splitRoute={item.area === 'chat' ? undefined : item.route}
      >
        {button}
      </RailSplitMenu>
    )
  }

  return (
    <nav
      aria-label={t.updates.appName}
      className="portal-rail portal-global-nav shrink-0"
      data-collapsed={collapsed ? 'true' : 'false'}
      data-dragging={dragging ? 'true' : undefined}
      data-expanded={progress === 1 ? 'true' : undefined}
      data-nav-direction={direction}
      data-slot="global-nav"
      data-suppress-hover={suppressHover ? 'true' : undefined}
      id={navId}
      inert={away}
      ref={navRef}
      style={{ ...navProgressStyle(effectiveWidth, direction), ...navPlace(effectiveWidth, away) }}
    >
      <div className="portal-nav-header" data-slot="global-nav-header" data-window-drag="">
        <GlobalNavWingBadge collapsed={collapsed} compact={compact} navId={navId} onToggle={toggleNav} />
        {/* Brain (Pro Mode): the rail wears Brain's name, as Brain's own sidebar did. */}
        <span className="portal-nav-brand">{pro ? t.sidebar.projectName : 'Hermes Agent'}</span>
        <Tip label={t.titlebar.search}>
          <Button
            aria-hidden={searchAway ? true : undefined}
            aria-label={t.titlebar.search}
            className="portal-nav-search-btn"
            onClick={() => openCommandPalette()}
            size="icon-xs"
            tabIndex={searchAway ? -1 : undefined}
            type="button"
            variant="ghost"
          >
            <Search className="size-4" />
          </Button>
        </Tip>
      </div>
      {pro ? (
        <>
          {/* Brain (Pro Mode): New chat stays put above the menu; everything under it scrolls as one list. */}
          {!collapsed && chatItem && renderRailItem(chatItem)}
          <BrainMenuScroll>
            <BrainRailList
              collapsed={collapsed}
              items={defaultRailNavOrder(items)}
              omit={collapsed ? undefined : chatItem?.id}
              onOpen={openItem}
              renderRow={renderRailItem}
            >
              <BrainRailProjects shown={collapsed} />
            </BrainRailList>
            {!collapsed && brainSections}
          </BrainMenuScroll>
        </>
      ) : (
        <>
          <CommunityRailRows
            pages={primaryItems.map(item => renderRailItem(item))}
            plugins={pluginItems.map(item => renderRailItem(item))}
          />
          {!collapsed && brainSections}
        </>
      )}
      <div className="portal-rail-group portal-rail-foot">
        {footer}
        <PortalUpdateRow />
        {/* Brain (Pro Mode): Settings is the gear beside the profile button in the footer (pro-rail-foot.tsx). */}
        {!pro && <PortalSettingsMenu active={view === 'settings'} />}
      </div>
      {collapsingPreview && (
        <>
          <div aria-hidden className="portal-nav-collapse-outline" data-slot="global-nav-collapse-outline" />
          <span aria-hidden className="portal-nav-drag-pill" data-slot="global-nav-drag-pill">
            Release to collapse
          </span>
        </>
      )}
      <Tip label={resizeHint} onOpenChange={onResizeTipOpenChange} open={tipOpen} placement="left-rail">
        <div
          aria-controls={navId}
          aria-label={collapsed ? 'Expand sidebar' : 'Resize or collapse sidebar'}
          aria-orientation="vertical"
          aria-valuemax={globalNavMaxWidth()}
          aria-valuemin={globalNavCollapsedWidth()}
          aria-valuenow={Math.min(globalNavMaxWidth(), Math.max(globalNavCollapsedWidth(), Math.round(effectiveWidth)))}
          aria-valuetext={ariaValueText}
          className="portal-nav-resize-handle"
          data-slot="global-nav-resize-handle"
          onBlur={onResizeBlur}
          onFocus={onResizeFocus}
          onKeyDown={onResizeKeyDown}
          onPointerDown={onResizePointerDown}
          onPointerEnter={onResizePointerEnter}
          onPointerLeave={onResizePointerLeave}
          role="separator"
          tabIndex={0}
        />
      </Tip>
      <span aria-live="polite" className="sr-only" data-slot="global-nav-live">
        {announcement}
      </span>
    </nav>
  )
}
