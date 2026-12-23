/**
 * Brain (Pro Mode): everything under Pinned in the left menu is one section, Chats — the chat history and the group
 * chats together. Its caption ends in how many wait for you and in the one window with all the list's choices
 * (brain-chats-options.tsx); what starts something new is New chat's own arrow (pro/brain-new-chat.tsx). What it lists
 * is the caller's (portal-sidebar.tsx): one list by day (brain-chat-list.tsx), or the agents with their chats.
 */

import { useStore } from '@nanostores/react'
import type { ReactNode } from 'react'

import { useI18n } from '@/i18n'
import { $brainChatsOpen, $brainListsAside, toggleBrainSection } from '@/store/brain-chats'

import { PortalSectionHeader } from './portal-section-header'

interface BrainChatsSectionProps {
  /** What the caption ends in. */
  action: ReactNode
  children: ReactNode
  /** A search shows what it found, folded or not. */
  searching: boolean
}

export function BrainChatsSection({ action, children, searching }: BrainChatsSectionProps) {
  const label = useI18n().t.simplifiedAgents.chats
  const aside = useStore($brainListsAside)
  const unfolded = useStore($brainChatsOpen) || searching
  const open = unfolded && !aside

  return (
    <section
      aria-label={label}
      className="portal-section"
      data-open={open}
      // The unpin target of the pinned list's own drag, as the community's Agents section is.
      data-session-unpin-drop=""
      data-slot="agent-section"
    >
      <PortalSectionHeader
        action={<div className="brain-section-actions">{action}</div>}
        label={label}
        onToggle={() => toggleBrainSection($brainChatsOpen)}
        open={open}
      />
      {open && <div className="portal-section-body">{children}</div>}
    </section>
  )
}
