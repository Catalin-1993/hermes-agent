/** Brain: the Pro Mode switch — in the classic Settings rail's footer, and as the first row of Appearance in both
 *  shells, where the community's redesign row stood (store/pro-mode.ts). */

import { useId } from 'react'

import { Switch } from '@/components/ui/switch'
import { Tip } from '@/components/ui/tooltip'
import { useI18n } from '@/i18n'
import { triggerHaptic } from '@/lib/haptics'
import { setProMode, useProMode } from '@/store/pro-mode'

import { ToggleRow } from './primitives'
import { SETTING_IDS, settingElementId } from './settings-manifest'

export function ProModeSwitch() {
  const { t } = useI18n()
  const copy = t.settings.proMode
  const on = useProMode()
  const id = useId()

  return (
    <Tip label={on ? copy.onHint : copy.offHint}>
      <label
        className="ml-auto flex shrink-0 cursor-pointer items-center gap-2 rounded-md px-1.5 py-1 text-xs font-medium text-(--ui-text-secondary) hover:text-foreground"
        data-slot="pro-mode-switch"
        htmlFor={id}
      >
        {copy.label}
        <Switch
          checked={on}
          id={id}
          onCheckedChange={next => {
            triggerHaptic(next ? 'open' : 'close')
            setProMode(next)
          }}
          size="xs"
        />
      </label>
    </Tip>
  )
}

export function ProModeRow() {
  const { t } = useI18n()
  const copy = t.settings.proMode
  const on = useProMode()

  return (
    <ToggleRow
      checked={on}
      description={on ? copy.onHint : copy.offHint}
      id={settingElementId(SETTING_IDS.appearance.proMode)}
      label={copy.label}
      onChange={next => {
        triggerHaptic(next ? 'open' : 'close')
        setProMode(next)
      }}
    />
  )
}
