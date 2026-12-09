/**
 * Brain (Pro Mode) in the community (Portal) interface: the left menu split the way Brain's own sidebar is —
 * navigation on top (the community rail's rows), then Brain's projects and chat history, then the rail's foot.
 * Mounted in the rail's Brain slot (simplified-global-nav.tsx `brainSections`), so the community rail itself stays
 * as it ships; with Pro Mode off it renders nothing.
 *
 * The projects and the history ARE Brain's classic sidebar (chat/sidebar/index.tsx, `embedded`): the same Projects
 * section, Pinned lead, day dividers, row menus, drag to reorder, the "+" (also a drag source), mark-all-read and the
 * filter menu (sort, grouping, archived, all profiles) — not a copy of them. While Settings is open the same space holds
 * Settings' list of pages (settings-rail.tsx).
 */

import './pro-nav-sections.css'

import { useMemo } from 'react'
import { useLocation } from 'react-router'

import { useProMode } from '@/store/pro-mode'

import { ChatSidebar } from '../chat/sidebar'
import { latestSidebarActions } from '../contrib/latest-actions'
import type { SidebarActions } from '../contrib/types'
import { appViewForPath, SETTINGS_ROUTE } from '../routes'

import { SettingsRailSlot } from './settings-rail'

export interface ProNavSectionsProps {
  actions: SidebarActions
}

export function ProNavSections({ actions }: ProNavSectionsProps) {
  return useProMode() ? <BrainSections actions={actions} /> : null
}

function BrainSections({ actions }: ProNavSectionsProps) {
  const { pathname, search } = useLocation()
  const latestActions = useMemo(() => latestSidebarActions(actions), [actions])

  // Settings' own pages (not an agent's settings page) list themselves here instead of the chat history.
  if (pathname === SETTINGS_ROUTE && !new URLSearchParams(search).get('agentProfile')) {
    return <SettingsRailSlot />
  }

  return (
    <div className="brain-nav-sections" data-slot="brain-nav-sections">
      <ChatSidebar currentView={appViewForPath(pathname)} embedded {...latestActions} />
    </div>
  )
}
