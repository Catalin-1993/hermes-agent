/**
 * Brain (Pro Mode) in the community (Portal) interface: the left menu split in three — navigation on top (the community
 * rail's rows, opened by New chat), then Projects, Pinned and Chats (the history by day with the group chats in it, or
 * grouped by agent), then the rail's foot. Mounted in the rail's Brain slot (simplified-global-nav.tsx `brainSections`),
 * so the community rail itself stays as it ships; with Pro Mode off it renders nothing.
 *
 * Neither part is a copy: the projects are Brain's classic sidebar (chat/sidebar/index.tsx, `embedded`) and the sections
 * are the community's sidebar (chat/sidebar/portal/portal-sidebar.tsx, `embedded`), with all they do there: drag to
 * pin or reorder, row menus, and search, filters, grouping and mark all read behind the icon beside Chats. They do not
 * scroll on their own: the menu around them does, as one list.
 */

import './pro-nav-sections.css'

import { useStore } from '@nanostores/react'
import { useMemo } from 'react'
import { useLocation } from 'react-router'

import { useProMode } from '@/store/pro-mode'
import { $focusedSessionIsTile } from '@/store/session-focus'

import { ChatSidebar } from '../chat/sidebar'
import { PortalSidebar } from '../chat/sidebar/portal/portal-sidebar'
import { latestSidebarActions } from '../contrib/latest-actions'
import type { SidebarActions } from '../contrib/types'
import { appViewForPath, isOverlayView } from '../routes'

export interface ProNavSectionsProps {
  actions: SidebarActions
}

export function ProNavSections({ actions }: ProNavSectionsProps) {
  return useProMode() ? <BrainSections actions={actions} /> : null
}

function BrainSections({ actions }: ProNavSectionsProps) {
  const { pathname } = useLocation()
  const latestActions = useMemo(() => latestSidebarActions(actions), [actions])

  const routeView = appViewForPath(pathname)
  // As the rows above read it: a chat in a tab of its own is a chat, whatever page the address still names.
  const chatInTab = useStore($focusedSessionIsTile)
  const view = chatInTab && !isOverlayView(routeView) ? 'chat' : routeView

  return (
    <div className="brain-nav-sections" data-slot="brain-nav-sections">
      <ChatSidebar currentView={view} embedded {...latestActions} />
      <PortalSidebar currentView={view} embedded {...latestActions} />
    </div>
  )
}
