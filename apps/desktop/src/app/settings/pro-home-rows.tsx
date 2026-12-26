/**
 * Brain (Pro Mode): what an empty chat opens on — Brain's own splash or the day's dashboard, one switch each — and
 * whether the window wears its frame and the apps have a menu of their own. They sit right under the Pro Mode switch that brings them, and the splash's
 * switch is the Welcome screen's own setting.
 */

import { useStore } from '@nanostores/react'

import { useI18n } from '@/i18n'
import { $appsMenu, setAppsMenu } from '@/store/brain-apps'
import { $dayDashboard, $homeFace, setBrainFace, setDayDashboard } from '@/store/day-dashboard'
import { useProMode } from '@/store/pro-mode'
import { $windowFrame, setWindowFrame } from '@/store/window-frame'

import { ToggleRow } from './primitives'
import { SETTING_IDS, settingElementId } from './settings-manifest'

const ids = SETTING_IDS.appearance

export function ProHomeRows() {
  const { t } = useI18n()
  const a = t.settings.appearance
  const pro = useProMode()
  const face = useStore($homeFace)
  const dashboard = useStore($dayDashboard)
  const frame = useStore($windowFrame)
  const appsMenu = useStore($appsMenu)

  if (!pro) {
    return null
  }

  return (
    <>
      <ToggleRow
        checked={face === 'brain'}
        description={a.brainGreetingDesc}
        id={settingElementId(ids.introSplash)}
        label={a.brainGreetingTitle}
        onChange={setBrainFace}
      />
      <ToggleRow
        checked={dashboard}
        description={a.dayDashboardDesc}
        id={settingElementId(ids.dayDashboard)}
        label={a.dayDashboardTitle}
        onChange={setDayDashboard}
      />
      <ToggleRow
        checked={frame}
        description={a.windowFrameDesc}
        id={settingElementId(ids.windowFrame)}
        label={a.windowFrameTitle}
        onChange={setWindowFrame}
      />
      <ToggleRow
        checked={appsMenu}
        description={t.appsMenu.settingDesc}
        id={settingElementId(ids.appsMenu)}
        label={t.appsMenu.settingTitle}
        onChange={setAppsMenu}
      />
    </>
  )
}
