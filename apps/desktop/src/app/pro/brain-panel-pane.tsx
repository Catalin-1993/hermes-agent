/**
 * The side panel's first tab, as the shell draws it. With Brain on (Pro Mode) it is Activity (brain-activity.tsx), the
 * page a plugin puts there for what is in front (a group chat), the bell's notifications (brain-notices.tsx), or the menu
 * the panel's button opens (tools-menu.tsx); otherwise it is the community's Overview, untouched.
 */

import { useStore } from '@nanostores/react'

import { OverviewPane } from '@/app/redesign/overview-pane'
import { usePaneVisible } from '@/components/pane-shell/pane-visibility'
import { ContribRender } from '@/contrib/react/boundary'
import { useI18n } from '@/i18n'
import { $activeOverviewContribution } from '@/store/overview-contributions'
import { useProMode } from '@/store/pro-mode'

import { BrainActivity } from './brain-activity'
import { BrainNotices } from './brain-notices'
import { $brainPanelView } from './brain-panel'
import { BrainToolsMenu } from './tools-menu'

function BrainPanel() {
  const visible = usePaneVisible()
  const view = useStore($brainPanelView)
  const page = useStore($activeOverviewContribution)

  if (!visible) {
    return null
  }

  if (view === 'tools') {
    return <BrainToolsMenu />
  }

  if (view === 'notifications') {
    return <BrainNotices />
  }

  return page ? <ContribRender render={page.render} /> : <BrainActivity />
}

export function SidePanelPage() {
  return useProMode() ? <BrainPanel /> : <OverviewPane />
}

/** The same tab's name. */
export function SidePanelTitle() {
  const { t } = useI18n()
  const view = useStore($brainPanelView)

  const titles = { activity: t.pro.tabs.activity, notifications: t.sidebar.notifications, tools: t.pro.menu }

  return useProMode() ? titles[view] : 'Overview'
}
