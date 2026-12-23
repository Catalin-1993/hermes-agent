import { useStore } from '@nanostores/react'
import { useMemo } from 'react'

import { chatAgentCount, type ChatAgentIdentity, chatAgentOf, resolveChatAgent } from '@/lib/chat-agent-identity'
import type { ChatHeaderIdentity } from '@/lib/chat-header-identity'
import { useDraftOwner } from '@/lib/use-draft-owner'
import { $activeConnectionId } from '@/store/connections'
import { $fleetRoster } from '@/store/fleet-roster'
import { useProMode } from '@/store/pro-mode'
import { $profiles } from '@/store/profile'
import { $cronSessions, $messagingSessions, $sessions, $unlistedSessionOwnerRows } from '@/store/session'

const headerIdentity = ({ connectionId, profile, title }: ChatAgentIdentity): ChatHeaderIdentity => ({
  connectionId: connectionId ?? undefined,
  profile,
  title
})

/**
 * A chat core can introduce on its own, listed or still a draft in its tab, once the user has more than one agent. In
 * Brain (Pro Mode) a routine's run and a chat from a messaging app name their agent too.
 */
export function useCoreAgentIdentity(sessionId: string): ChatHeaderIdentity | null {
  const pro = useProMode()
  const profiles = useStore($profiles)
  const roster = useStore($fleetRoster)
  const sessions = useStore($sessions)
  const cron = useStore($cronSessions)
  const messaging = useStore($messagingSessions)
  const unlisted = useStore($unlistedSessionOwnerRows)
  const activeConnectionId = useStore($activeConnectionId)
  const agentCount = chatAgentCount(profiles, roster)

  return useMemo(() => {
    if (agentCount < 2) {
      return null
    }

    const agent = resolveChatAgent({
      activeConnectionId,
      profiles,
      roster,
      sessionId,
      sessions: pro ? [...sessions, ...cron, ...messaging, ...unlisted] : [...sessions, ...unlisted]
    })

    return agent ? headerIdentity(agent) : null
  }, [activeConnectionId, agentCount, cron, messaging, pro, profiles, roster, sessionId, sessions, unlisted])
}

/** The agent the main tab's next chat opens with, once the user has more than one. */
export function useDraftAgentIdentity(): ChatHeaderIdentity | null {
  const owner = useDraftOwner()
  const profiles = useStore($profiles)
  const roster = useStore($fleetRoster)
  const activeConnectionId = useStore($activeConnectionId)

  return chatAgentCount(profiles, roster) < 2
    ? null
    : headerIdentity(chatAgentOf(owner, { activeConnectionId, profiles, roster }))
}
