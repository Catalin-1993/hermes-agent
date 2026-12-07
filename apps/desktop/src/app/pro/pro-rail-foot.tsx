/**
 * Brain (Pro Mode) at the foot of the community (Portal) rail: Brain's profile button, whose menu holds everything
 * about who you are here — profiles, Personalization, Capabilities, Identity, new / import / manage. Brain's bell
 * stands in the window's top-right corner instead (titlebar-controls.tsx), so the community bell leaves the foot.
 * With Pro Mode off the foot keeps the community bell, as it ships.
 */

import { useProMode } from '@/store/pro-mode'

import { ProfileSwitcher } from '../chat/sidebar/profile-dropdown-switcher'
import { NotificationBell } from '../discovery/notification-tray'

export function ProRailFoot() {
  return useProMode() ? (
    <div className="brain-rail-account" data-slot="brain-rail-account">
      <ProfileSwitcher />
    </div>
  ) : (
    <NotificationBell />
  )
}
