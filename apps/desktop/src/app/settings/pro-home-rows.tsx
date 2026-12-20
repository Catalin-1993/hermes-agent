/**
 * Brain (Pro Mode): what an empty chat opens on — Brain's own splash or the day's dashboard, one switch each. They
 * sit right under the Pro Mode switch that brings them, and the splash's switch is the Welcome screen's own setting.
 */

import { useStore } from '@nanostores/react'

import { useI18n } from '@/i18n'
import { $dayDashboard, $homeFace, setBrainFace, setDayDashboard } from '@/store/day-dashboard'
import { useProMode } from '@/store/pro-mode'

import { ToggleRow } from './primitives'
import { SETTING_IDS, settingElementId } from './settings-manifest'

const ids = SETTING_IDS.appearance

export function ProHomeRows() {
  const { t } = useI18n()
  const a = t.settings.appearance
  const pro = useProMode()
  const face = useStore($homeFace)
  const dashboard = useStore($dayDashboard)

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
    </>
  )
}
