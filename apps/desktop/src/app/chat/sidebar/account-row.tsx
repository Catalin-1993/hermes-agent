import { useNavigate } from 'react-router'

import { Button } from '@/components/ui/button'
import { Codicon } from '@/components/ui/codicon'
import { Tip, TipKeybindLabel } from '@/components/ui/tooltip'
import { useI18n } from '@/i18n'

import { SETTINGS_ROUTE } from '../../routes'

import { ProfileSwitcher } from './profile-dropdown-switcher'

interface SidebarAccountRowProps {
  /** Where the name's menu is drawn as rows of the sidebar itself; without it, it floats over the row. */
  menuPlace?: HTMLElement | null
}

/**
 * The account: your photo or initial, your name, Settings. The name opens one menu for everything about who you
 * are here — profiles, Personalization, Capabilities, Identity. Settings is not page navigation, so it lives here
 * rather than among the nav rows; the gear opens the same route as ⌘,. Brain's sidebar foot, in both interfaces
 * (the classic sidebar, and the community rail under Pro Mode — app/pro/pro-rail-foot.tsx).
 */
export function SidebarAccountRow({ menuPlace }: SidebarAccountRowProps) {
  const { t } = useI18n()
  const navigate = useNavigate()

  return (
    <div className="flex shrink-0 items-center gap-0.5 px-0 pb-1 pt-1.5" data-slot="sidebar-account">
      <ProfileSwitcher menuPlace={menuPlace} />
      <Tip label={<TipKeybindLabel actionId="nav.settings" text={t.titlebar.openSettings} />}>
        <Button
          aria-label={t.titlebar.openSettings}
          className="shrink-0 text-(--ui-text-tertiary) hover:text-foreground"
          data-slot="sidebar-settings"
          onClick={() => navigate(SETTINGS_ROUTE)}
          size="icon-sm"
          type="button"
          variant="ghost"
        >
          <Codicon name="settings-gear" size="1rem" />
        </Button>
      </Tip>
    </div>
  )
}
