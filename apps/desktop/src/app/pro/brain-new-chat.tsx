/** Brain (Pro Mode): the menu's first row, fixed above the menu's scroll — New chat, a plain row like the ones under
 *  it, with an arrow at its end for everything else that starts something: a chat with a chosen agent, a group chat, an
 *  agent. It is the community's own split button (chat/sidebar/simplified-new-session.tsx): the same picker, shortcut,
 *  right-click and drag to split. */

import { useStore } from '@nanostores/react'
import { lazy, Suspense, useState } from 'react'

import type { AgentSettingsOwner } from '@/app/agent-settings/data'
import { useI18n } from '@/i18n'
import { $sessions } from '@/store/session'

import type { NewSessionSplitHandler } from '../chat/new-session-drag'
import { useNewAgentOffers } from '../chat/sidebar/portal/new-agent-offers'
import { NewGroupChatDialog, useNewGroupChatLabel } from '../chat/sidebar/portal/portal-group-chats'
import { useBotModeLoaded } from '../chat/sidebar/simplified-bot-chat-row'
import { type NewSessionExtra, SimplifiedNewSession } from '../chat/sidebar/simplified-new-session'
import { useFleetRoster } from '../chat/sidebar/use-fleet-roster'
import { useSimplifiedAgents } from '../chat/sidebar/use-simplified-agents'

// Loaded when first opened: the dialog belongs to the Agents page's chunk.
const NewAgentDialog = lazy(() => import('@/app/agent-settings/new-agent-dialog'))

interface BrainNewChatProps {
  /** A plain fresh draft, for when there is no agent to start. */
  onFallback: () => void
  onSplit?: NewSessionSplitHandler
}

export function BrainNewChat({ onFallback, onSplit }: BrainNewChatProps) {
  const { t } = useI18n()
  const sessions = useStore($sessions)
  const botMode = useBotModeLoaded()
  const newGroupLabel = useNewGroupChatLabel()
  useFleetRoster(true)
  const offers = useNewAgentOffers(useSimplifiedAgents([]))
  const [creatingGroup, setCreatingGroup] = useState(false)
  const [newAgentOwner, setNewAgentOwner] = useState<AgentSettingsOwner | null>(null)

  const extras: NewSessionExtra[] = offers.map(offer => ({
    disabled: !offer.owner,
    icon: 'person-add',
    id: `new-agent:${offer.connectionId ?? ''}`,
    label: t.profiles.newProfile,
    note: [offers.length > 1 && offer.label, offer.waiting].filter(Boolean).join(' · '),
    onPick: () => setNewAgentOwner(offer.owner ?? null)
  }))

  if (botMode) {
    extras.unshift({
      icon: 'organization',
      id: 'new-group-chat',
      label: newGroupLabel,
      onPick: () => setCreatingGroup(true)
    })
  }

  return (
    // The row's own drag opens a chat beside another; the menu's drag to rearrange must not take it.
    <div className="portal-sidebar brain-new-chat" onPointerDown={event => event.stopPropagation()}>
      <SimplifiedNewSession brain extras={extras} onFallback={onFallback} onSplit={onSplit} sessions={sessions} />
      {creatingGroup && <NewGroupChatDialog onClose={() => setCreatingGroup(false)} />}
      {newAgentOwner && (
        <Suspense fallback={null}>
          <NewAgentDialog onClose={() => setNewAgentOwner(null)} owner={newAgentOwner} />
        </Suspense>
      )}
    </div>
  )
}
