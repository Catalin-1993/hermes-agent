import { useStore } from '@nanostores/react'
import { type ReactNode, useCallback, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router'

import { PROFILES_ROUTE, SETTINGS_ROUTE } from '@/app/routes'
import { TITLEBAR_HEIGHT } from '@/app/shell/titlebar'
import { useSidebarEdges } from '@/app/shell/titlebar-controls'
import { usePaneVisible } from '@/components/pane-shell/pane-visibility'
import { Button } from '@/components/ui/button'
import { Codicon } from '@/components/ui/codicon'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Tip } from '@/components/ui/tooltip'
import { useI18n } from '@/i18n'
import { $sessionTiles } from '@/store/session-states'
import { unmarkCompanionChat } from '@/store/side-chat'

const HANDLE = 28
// The two handles (⋯ and close, `gap-0.5` apart) plus a little air before the window's own controls.
const HANDLES_INSET = HANDLE * 2 + 2 + 6
// The window's right-hand titlebar clusters step left by this much so the handles keep the corner.
const INSET_VAR = '--companion-handles-inset'

interface Edge {
  /** Distance from the window's right edge to where the handles end: just inside the chat's right edge, or where the
   *  window's own controls ended before they stepped aside (clear of native window buttons on Windows / Linux). */
  right: number
}

/** Distance from the window's right edge to the left of the chat's own header tools (Portal's bell, side-panel button
 *  and view menu, drawn at the chat's right end), or `0` when the chat has none: the handles stand left of them. */
function ownToolsClear(rect: DOMRect): number {
  const tools = [...document.querySelectorAll('[data-slot="portal-chat-bar-tools"]')]
    .map(node => node.getBoundingClientRect())
    .find(box => box.width > 0 && box.left >= rect.left && box.right <= rect.right + 1)

  return tools ? Math.round(window.innerWidth - tools.left) + 4 : 0
}

/** Make room for the handles in the window's top-right corner, or give it back (`0`). */
function setControlsInset(px: number) {
  document.documentElement.style.setProperty(INSET_VAR, `${px}px`)
}

/** The handles of a chat docked beside a page: a ⋯ menu (open as a full chat, the agent's settings) and close. They stand in the window's
 *  top strip on the chat's right edge — level with the back / forward arrows at its left — so the chat has a
 *  header row of its own and its controls share one line with the window's. When the chat reaches under the window's
 *  own right-hand controls, the handles keep the corner and those controls step left to make room (see `measure`).
 *  Drawn through a portal because the chat's own pane clips anything outside it, and placed from the chat's measured edge. */
function CompanionHandles({
  edge,
  onClose,
  storedSessionId
}: {
  edge: Edge
  onClose: () => void
  storedSessionId: string
}) {
  const { t } = useI18n()
  const copy = t.library.withHermes
  const navigate = useNavigate()
  const { right } = useSidebarEdges()
  const tiles = useStore($sessionTiles)
  const tile = tiles.find(entry => entry.storedSessionId === storedSessionId)
  // The agent is the profile this chat runs in: the Profiles page opens on it.
  const profile = tile?.ownerRoute?.profile ?? tile?.ownerProfile

  const onAgentSettings = () =>
    navigate(profile ? `${PROFILES_ROUTE}?profile=${encodeURIComponent(profile)}` : PROFILES_ROUTE)

  return createPortal(
    <div
      className="fixed z-30 flex gap-0.5 opacity-60 transition-opacity duration-150 [-webkit-app-region:no-drag] focus-within:opacity-100 hover:opacity-100"
      data-slot="companion-handles"
      style={{ right: edge.right, top: (TITLEBAR_HEIGHT - HANDLE) / 2 }}
    >
      <DropdownMenu>
        <Tip label={copy.chatOptions}>
          <DropdownMenuTrigger asChild>
            <Button
              aria-label={copy.chatOptions}
              className="size-7 rounded-full text-(--ui-text-tertiary)"
              size="icon"
              variant="ghost"
            >
              <Codicon name="kebab-horizontal" size="0.9375rem" />
            </Button>
          </DropdownMenuTrigger>
        </Tip>
        <DropdownMenuContent align="end" className="min-w-52" sideOffset={6}>
          <DropdownMenuItem onSelect={() => unmarkCompanionChat(storedSessionId)}>
            <Codicon name="screen-full" size="0.875rem" />
            {copy.openFull}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={onAgentSettings}>
            <Codicon name="person" size="0.875rem" />
            {copy.agentSettings}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          {/* The window's own view controls, which the chat's header would otherwise spell out beside these. */}
          <DropdownMenuItem onSelect={() => right.toggle()}>
            <Codicon name="layout-sidebar-right" size="0.875rem" />
            <span className="flex-1">{right.open ? t.titlebar.hideRightSidebar : t.titlebar.showRightSidebar}</span>
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => navigate(SETTINGS_ROUTE)}>
            <Codicon name="settings-gear" size="0.875rem" />
            {t.titlebar.openSettings}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Tip label={copy.closeChat}>
        <Button
          aria-label={copy.closeChat}
          className="size-7 rounded-full text-(--ui-text-tertiary)"
          onClick={onClose}
          size="icon"
          variant="ghost"
        >
          <Codicon name="close" size="0.8125rem" />
        </Button>
      </Tip>
    </div>,
    document.body
  )
}

/** A chat opened beside a page runs without tab chrome (see `bare` in the layout tree): this frame gives it its
 *  two handles, for as long as no tab row stands over it. Any other chat passes through untouched. */
export function CompanionFrame({
  children,
  companion,
  onClose,
  storedSessionId
}: {
  children: ReactNode
  companion: boolean
  /** Close the chat (the owner's own close path, so a running turn is confirmed first). */
  onClose: () => void
  storedSessionId: string
}) {
  const frame = useRef<HTMLDivElement | null>(null)
  const [edge, setEdge] = useState<Edge | null>(null)
  // The room this chat asked of the window's controls; read back so `measure` sees them where they stand unmoved.
  const inset = useRef(0)

  const visible = usePaneVisible()

  const measure = useCallback(() => {
    const rect = frame.current?.getBoundingClientRect()

    // Only a chat on screen with no tab row over it. Under one, its tab closes it and the window's buttons stand at the
    // row's end; behind another tab it has nothing to show.
    const alone = visible && !frame.current?.closest('[data-tree-group][data-zone-header]')

    if (!alone) {
      if (inset.current !== 0) {
        inset.current = 0
        setControlsInset(0)
      }

      setEdge(null)
    } else if (rect && rect.width > 0) {
      // The window's own controls (the right sidebar's button, the bell, settings) fill the right end of this strip.
      // A chat that reaches under them keeps its handles at its own edge — the corner — and moves those controls left
      // by the handles' width, so the two never land on each other.
      const controls = document.querySelector('[data-titlebar-cluster="right"]')?.getBoundingClientRect()
      // Where the controls end with no room asked of them: the rectangle shows them moved by the room asked so far.
      const shift = inset.current
      const controlsLeft = (controls?.left ?? 0) + shift
      const controlsRight = (controls?.right ?? 0) + shift
      const underControls = Boolean(controls?.width) && controlsRight > rect.left && controlsLeft < rect.right
      const room = underControls ? HANDLES_INSET : 0

      if (room !== shift) {
        inset.current = room
        setControlsInset(room)
      }

      const inside = Math.round(window.innerWidth - rect.right) + 8
      const corner = underControls ? Math.max(inside, Math.round(window.innerWidth - controlsRight)) : inside
      const right = Math.max(corner, ownToolsClear(rect))

      setEdge(current => (current?.right === right ? current : { right }))
    }
  }, [visible])

  // Where the chat's right edge is changes with the window, the neighbouring panes and a divider being dragged.
  useLayoutEffect(() => {
    if (!companion || !frame.current) {
      return
    }

    const observer = new ResizeObserver(measure)

    observer.observe(frame.current)
    observer.observe(document.body)
    measure()

    // A pane beside it opening or closing moves the chat without resizing it, which nothing reports: look again
    // a few times a second (one rectangle, no layout of its own).
    const poll = window.setInterval(measure, 120)

    window.addEventListener('resize', measure)

    return () => {
      observer.disconnect()
      window.clearInterval(poll)
      window.removeEventListener('resize', measure)
      inset.current = 0
      setControlsInset(0)
    }
  }, [companion, measure])

  if (!companion) {
    return children
  }

  return (
    <div className="relative h-full min-h-0 min-w-0" data-slot="companion-chat" ref={frame}>
      {edge && <CompanionHandles edge={edge} onClose={onClose} storedSessionId={storedSessionId} />}
      {children}
    </div>
  )
}
