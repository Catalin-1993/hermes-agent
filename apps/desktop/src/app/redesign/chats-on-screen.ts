import type { LayoutNode } from '@/components/pane-shell/tree/model'
import { $hiddenTreePanes, $layoutTree } from '@/components/pane-shell/tree/store'
import { $routeCollapsedPanes } from '@/components/pane-shell/tree/store-route-collapse'
import { $selectedStoredSessionId } from '@/store/session'
import { $focusedStoredSessionId, TILE_PANE_PREFIX } from '@/store/session-focus'

const MAIN_CHAT_PANE = 'workspace'

const isChatPane = (paneId: string): boolean => paneId === MAIN_CHAT_PANE || paneId.startsWith(TILE_PANE_PREFIX)

/** The chat panes on screen: one, or several standing side by side. */
export function chatPanesOnScreen(): string[] {
  const hidden = $hiddenTreePanes.get()
  const routeCollapsed = $routeCollapsedPanes.get()
  const found: string[] = []

  const visit = (node: LayoutNode): void => {
    if (node.type === 'split') {
      node.children.forEach(visit)

      return
    }

    const active = node.active ?? node.panes[0]

    if (!node.minimized && active && isChatPane(active) && !hidden.has(active) && !routeCollapsed.has(active)) {
      found.push(active)
    }
  }

  const tree = $layoutTree.get()

  if (tree) {
    visit(tree)
  }

  return found
}

/** Their stored ids (null: a new chat with nothing sent), the focused one first. Side by side they share the
 *  window's one tool panel. */
export function chatsOnScreen(): (null | string)[] {
  const chats = chatPanesOnScreen().map(id =>
    id === MAIN_CHAT_PANE ? $selectedStoredSessionId.get() : id.slice(TILE_PANE_PREFIX.length)
  )

  return [...new Set([$focusedStoredSessionId.get(), ...chats])]
}
