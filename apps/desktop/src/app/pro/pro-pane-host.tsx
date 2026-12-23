/**
 * Brain (Pro Mode): puts the Pro panel in the layout while Pro Mode is on, and takes it away again when Pro Mode is
 * turned off. Mounted once with the shell; renders nothing itself.
 *
 * Portal (the community interface): no tab of its own — its sections are part of the side panel's Activity tab (the
 * community's Overview, renamed; brain-panel-pane.tsx). Plugin panes that ask for the right side dock beside it
 * (plugin-pane-dock.ts).
 * Classic: a pane of its own, docked as the first tab of the right column (beside Files).
 */

import { useEffect } from 'react'

import { revealTreePane } from '@/components/pane-shell/tree/store'
import { registry } from '@/contrib/registry'
import { LocalizedTabTitle, translateNow } from '@/i18n'
import { FILE_BROWSER_DEFAULT_WIDTH, FILE_BROWSER_MAX_WIDTH, FILE_BROWSER_MIN_WIDTH } from '@/store/layout'
import { useProMode } from '@/store/pro-mode'
import { usePortalShell } from '@/store/shell-variant'

import { keepActivityInPanel } from './brain-panel'
import { dockPluginSidePanes } from './plugin-pane-dock'
import { ProPanel } from './pro-panel'

export const PRO_PANE_ID = 'brain-pro'

const PRO_MAX_WIDTH = `max(${FILE_BROWSER_MAX_WIDTH}, 50vw)`

const tabTitle = {
  tabTitle: () => <LocalizedTabTitle select={t => t.pro.title} />,
  tabTitleText: () => translateNow('pro.title')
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
      // The Brain tab's sections live in the side panel's Activity tab (brain-panel-pane.tsx); only plugin panes
      // that ask for the right side still need docking beside it.
      const stops = [dockPluginSidePanes(), keepActivityInPanel()]

      return () => stops.forEach(stop => stop())
    }

    const dispose = registry.register({
      area: 'panes',
      data: CLASSIC_PANE,
      id: PRO_PANE_ID,
      render: () => <ProPanel />,
      title: translateNow('pro.title')
    })

    revealTreePane(PRO_PANE_ID)

    return dispose
  }, [pro, portal])

  return null
}
