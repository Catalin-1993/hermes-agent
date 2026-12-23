/**
 * Brain (Pro Mode) at the foot of the community (Portal) rail: Brain's account row (chat/sidebar/account-row.tsx) —
 * the profile button, whose menu holds the profiles, Personalization, Capabilities, Identity and new / import /
 * manage, with the Settings gear beside it; the menu's rows rise over it on the frame itself
 * (chat/sidebar/account-menu.tsx) — and under it the line of what runs and what it uses (brain-status.tsx),
 * which moves to the status bar while the window wears its frame.
 * The rail's own Settings row and Sign in row stand down for it
 * (simplified-global-nav.tsx, portal-free-tier-sign-in.tsx); Brain's bell stands at the chat's top right
 * (titlebar-controls.tsx). With Pro Mode off the foot keeps the community bell, as it ships.
 */

import './pro-frame.css'
import './pro-tabs.css'
import './pro-chrome.css'
import './pro-surfaces.css'
import './pro-rail-foot.css'
import './pro-status-bar.css'

import { type ReactNode, useState } from 'react'

import { useProMode } from '@/store/pro-mode'

import { SidebarAccountRow } from '../chat/sidebar/account-row'
import { NotificationBell } from '../discovery/notification-tray'

import { BrainStatus } from './brain-status'

export function ProRailFoot({ readouts }: { readouts: ReactNode }) {
  return useProMode() ? <BrainFoot readouts={readouts} /> : <NotificationBell />
}

function BrainFoot({ readouts }: { readouts: ReactNode }) {
  const [menuPlace, setMenuPlace] = useState<HTMLDivElement | null>(null)

  return (
    <div className="brain-rail-account" data-slot="brain-rail-account">
      <div className="brain-account-place" ref={setMenuPlace} />
      <SidebarAccountRow menuPlace={menuPlace} />
      <BrainStatus readouts={readouts} />
    </div>
  )
}
