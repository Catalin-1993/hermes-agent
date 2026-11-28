/**
 * Brain (Pro Mode): puts the Pro panel in the layout while Pro Mode is on — a pane of its own, docked as the first
 * tab of the right column (beside Files), and taken away again when Pro Mode is turned off. Mounted once with the
 * shell; renders nothing itself.
 */

import { useEffect } from 'react'

import { revealTreePane } from '@/components/pane-shell/tree/store'
import { registry } from '@/contrib/registry'
import { LocalizedTabTitle, translateNow } from '@/i18n'
import { FILE_BROWSER_DEFAULT_WIDTH, FILE_BROWSER_MAX_WIDTH, FILE_BROWSER_MIN_WIDTH } from '@/store/layout'
import { useProMode } from '@/store/pro-mode'

import { AgentHeader } from './agent-header'
import { ProPanel } from './pro-panel'

export const PRO_PANE_ID = 'brain-pro'

const PRO_MAX_WIDTH = `max(${FILE_BROWSER_MAX_WIDTH}, 50vw)`

export function ProPaneHost() {
  const pro = useProMode()

  useEffect(() => {
    if (!pro) {
      return
    }

    const dispose = registry.register({
      area: 'panes',
      data: {
        collapsible: true,
        // Enforced: a saved layout that left the panel stacked in the chat zone (a drag, or an adoption pass while
        // Files was away) would otherwise hide it there for good; each launch brings it back beside Files.
        dock: { before: 'files', enforce: true, pane: 'files', pos: 'center' },
        // The Files pane's own floor and default; the cap is the larger of Files' and half the window, so the right
        // column (Files shares the zone) can be dragged out to about half the app.
        maxWidth: PRO_MAX_WIDTH,
        minWidth: FILE_BROWSER_MIN_WIDTH,
        placement: 'right',
        tabTitle: () => <LocalizedTabTitle select={t => t.pro.title} />,
        // Who you work with rides in the titlebar band above the panel, so its tabs start right under it.
        titlebarContent: () => <AgentHeader band />,
        tabTitleText: () => translateNow('pro.title'),
        width: FILE_BROWSER_DEFAULT_WIDTH
      },
      id: PRO_PANE_ID,
      render: () => <ProPanel />,
      title: translateNow('pro.title')
    })

    revealTreePane(PRO_PANE_ID)

    return dispose
  }, [pro])

  return null
}
