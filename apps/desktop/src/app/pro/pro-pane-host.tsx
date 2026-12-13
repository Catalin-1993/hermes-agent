/**
 * Brain (Pro Mode): puts the Pro panel in the layout while Pro Mode is on, and takes it away again when Pro Mode is
 * turned off. Mounted once with the shell; renders nothing itself.
 *
 * Portal (the community interface): the panel is one more tab of the community's right-hand side panel, beside
 * Overview — joined the same way upstream docks a tool-panel plugin pane (sdk/open-workspace.ts), so it shares that
 * panel's width and its show/hide button instead of standing as a column of its own. It opens and closes with
 * that panel (the community keeps it per chat, closed on a new one), so it is never there alone. Plugin panes that ask
 * for the right side dock there too (plugin-pane-dock.ts).
 * Classic: a pane of its own, docked as the first tab of the right column (beside Files).
 */

import { useEffect } from 'react'

import { revealTreePane, setTreePaneHidden } from '@/components/pane-shell/tree/store'
import { Codicon } from '@/components/ui/codicon'
import { registry } from '@/contrib/registry'
import { LocalizedTabTitle, translateNow } from '@/i18n'
import { FILE_BROWSER_DEFAULT_WIDTH, FILE_BROWSER_MAX_WIDTH, FILE_BROWSER_MIN_WIDTH } from '@/store/layout'
import { OVERVIEW_PANE_ID } from '@/store/overview-pane'
import { useProMode } from '@/store/pro-mode'
import { usePortalShell } from '@/store/shell-variant'
import { prepareRegisteredToolPanel, registerToolPanelPane, unregisterToolPanelPane } from '@/store/tool-panel-panes'

import { $builtInToolOpen, developerToolSizing } from '../redesign/developer-tool-panel'

import { dockPluginSidePanes } from './plugin-pane-dock'
import { ProPanel } from './pro-panel'

export const PRO_PANE_ID = 'brain-pro'

const PRO_MAX_WIDTH = `max(${FILE_BROWSER_MAX_WIDTH}, 50vw)`

const tabTitle = {
  tabTitle: () => <LocalizedTabTitle select={t => t.pro.title} />,
  tabTitleText: () => translateNow('pro.title')
}

const PORTAL_PANE = {
  collapsible: true,
  dock: { pane: OVERVIEW_PANE_ID, pos: 'center' as const },
  ...developerToolSizing('17.5rem'),
  placement: 'right' as const,
  tabLead: () => <Codicon name="sparkle" size="0.8125rem" />,
  ...tabTitle
}

const CLASSIC_PANE = {
  collapsible: true,
  // Enforced: a saved layout that left the panel stacked in the chat zone (a drag, or an adoption pass while
  // Files was away) would otherwise hide it there for good; each launch brings it back beside Files.
  dock: {
    before: 'files',
    enforce: true,
    pane: 'files',
    pos: 'center' as const
  },
  // The Files pane's own floor and default; the cap is the larger of Files' and half the window, so the right
  // column (Files shares the zone) can be dragged out to about half the app.
  maxWidth: PRO_MAX_WIDTH,
  minWidth: FILE_BROWSER_MIN_WIDTH,
  placement: 'right' as const,
  width: FILE_BROWSER_DEFAULT_WIDTH,
  ...tabTitle
}

export function ProPaneHost() {
  const pro = useProMode()
  const portal = usePortalShell()

  useEffect(() => {
    if (!pro) {
      return
    }

    if (portal) {
      registerToolPanelPane(PRO_PANE_ID)
    }

    const dispose = registry.register({
      area: 'panes',
      data: portal ? PORTAL_PANE : CLASSIC_PANE,
      id: PRO_PANE_ID,
      render: () => <ProPanel />,
      title: translateNow('pro.title')
    })

    revealTreePane(PRO_PANE_ID)
    let stopFollowing: (() => void) | undefined
    let stopDocking: (() => void) | undefined

    if (portal) {
      // Gathers the tab into the side panel when a saved layout left it in a column of its own.
      prepareRegisteredToolPanel(PRO_PANE_ID)
      stopFollowing = $builtInToolOpen.subscribe(open => setTreePaneHidden(PRO_PANE_ID, !open))
      // Plugin panes that ask for the right side (the Eye Of Hermes globe) become tabs of it too.
      stopDocking = dockPluginSidePanes()
    }

    return () => {
      stopDocking?.()
      stopFollowing?.()
      setTreePaneHidden(PRO_PANE_ID, false)
      unregisterToolPanelPane(PRO_PANE_ID)
      dispose()
    }
  }, [pro, portal])

  return null
}
