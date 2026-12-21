/**
 * Brain (Pro Mode) at the foot of the community (Portal) rail: Brain's account row (chat/sidebar/account-row.tsx) —
 * the profile button, whose menu holds Sign in, profiles, Personalization, Capabilities, Identity and new / import /
 * manage, with the Settings gear beside it. The rail's own Settings row and Sign in row stand down for it
 * (simplified-global-nav.tsx, portal-free-tier-sign-in.tsx); Brain's bell stands at the chat's top right
 * (titlebar-controls.tsx). With Pro Mode off the foot keeps the community bell, as it ships.
 */

import './pro-chrome.css'
import './pro-surfaces.css'

import { useProMode } from '@/store/pro-mode'

import { SidebarAccountRow } from '../chat/sidebar/account-row'
import { NotificationBell } from '../discovery/notification-tray'

export function ProRailFoot() {
  return useProMode() ? (
    <div className="brain-rail-account" data-slot="brain-rail-account">
      <SidebarAccountRow />
    </div>
  ) : (
    <NotificationBell />
  )
}
