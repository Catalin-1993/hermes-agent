/**
 * Brain (Pro Mode) in the community (Portal) interface: a plugin's right-hand pane joins the side panel as one more
 * tab, beside Overview and Brain, instead of standing as a column of its own.
 *
 * A plugin that registers `placement: 'right'` with a width of its own (the Eye Of Hermes globe asks for 900px) is
 * laid out by the pane shell as a separate column next to the community panel — and that column outlives the panel's
 * show/hide button, so it sat open on its own and took most of the window. Docked, the pane shares the panel's
 * width and its button (a plugin that wants the panel declares `surface: 'tool-panel'` in `openWorkspace`; this does
 * the same for one that only declared a placement).
 */

import { setTreePaneHidden } from '@/components/pane-shell/tree/store'
import { registry } from '@/contrib/registry'
import type { Contribution } from '@/contrib/types'
import { openOverviewPane, OVERVIEW_PANE_ID } from '@/store/overview-pane'
import { prepareRegisteredToolPanel, registerToolPanelPane, unregisterToolPanelPane } from '@/store/tool-panel-panes'

import { $builtInToolOpen, developerToolSizing, isTool } from '../redesign/developer-tool-panel'

const DOCKED = 'toolPanelDocked'

/** A plugin pane built for a wide column (the globe asks for 900px: a toolbar of buttons, an overlay sidebar) is
 *  cramped at the panel's default 380px, so docked it gets room to breathe, never more than the window can spare.
 *  A pane that declares its own `minWidth` (one laid out for a narrow panel) keeps that floor instead, so the user
 *  can drag the panel down to it. */
const DOCKED_MIN_WIDTH = 'min(30rem, 40vw)'

interface PaneData {
  [DOCKED]?: boolean
  minWidth?: string
  placement?: string
}

const dataOf = (c: Contribution) => (c.data ?? {}) as PaneData

const docked = (c: Contribution) => dataOf(c)[DOCKED] === true

/** Whether a page may come to the front now. A docked one never stands in the side panel alone: a closed panel opens
 *  with it, or (`open: false`) stays closed and keeps the page for later. */
export function dockReady(paneId: string, open: boolean): boolean {
  if ($builtInToolOpen.get() || !registry.getArea('panes').some(pane => pane.id === paneId && docked(pane))) {
    return true
  }

  if (open) {
    openOverviewPane()
  }

  return open
}

/** Docks every plugin pane that asks for the right side, now and as plugins register later. The panes follow the
 *  side panel's button (open with it, gone with it); the returned function puts them back as the plugins declared. */
export function dockPluginSidePanes(): () => void {
  const originals = new Map<string, Contribution>()

  // A tool of the panel already is left alone, unless it is one docked here that its plugin has registered again (a
  // project's page comes and goes with the chat).
  const dockable = (c: Contribution) =>
    Boolean(c.source?.startsWith('plugin:')) &&
    dataOf(c).placement === 'right' &&
    !dataOf(c)[DOCKED] &&
    (!isTool(c.id) || originals.has(c.id))

  const dock = () => {
    const pending = registry.getArea('panes').filter(dockable)

    if (pending.length === 0) {
      return
    }

    for (const pane of pending) {
      originals.set(pane.id, pane)
      registerToolPanelPane(pane.id)
    }

    registry.registerMany(
      pending.map(pane => ({
        ...pane,
        data: {
          ...dataOf(pane),
          [DOCKED]: true,
          collapsible: true,
          dock: { pane: OVERVIEW_PANE_ID, pos: 'center' as const },
          ...developerToolSizing(dataOf(pane).minWidth ?? DOCKED_MIN_WIDTH)
        }
      }))
    )

    pending.forEach(pane => prepareRegisteredToolPanel(pane.id))
    follow($builtInToolOpen.get())
  }

  const follow = (open: boolean) => {
    registry
      .getArea('panes')
      .filter(docked)
      .forEach(pane => setTreePaneHidden(pane.id, !open))
  }

  dock()
  const stopRegistry = registry.subscribe(dock)
  const stopFollowing = $builtInToolOpen.subscribe(follow)

  return () => {
    stopRegistry()
    stopFollowing()

    const live = registry.getArea('panes')

    for (const [id, original] of originals) {
      unregisterToolPanelPane(id)
      setTreePaneHidden(id, false)

      // A plugin that has gone since keeps gone; one still here is handed back as it declared itself.
      if (live.some(pane => pane.id === id && docked(pane))) {
        registry.register(original)
      }
    }
  }
}
