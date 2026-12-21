import { useStore } from '@nanostores/react'
import { useMemo } from 'react'

import { chatAgentCount, resolveChatAgent } from '@/lib/chat-agent-identity'
import type { ChatHeaderIdentity } from '@/lib/chat-header-identity'
import { $activeConnectionId } from '@/store/connections'
import { $fleetRoster } from '@/store/fleet-roster'
import { $profiles } from '@/store/profile'
import { $sessions } from '@/store/session'

/** A listed chat core can introduce on its own, once the user has more than one agent. */
export function useCoreAgentIdentity(sessionId: string): ChatHeaderIdentity | null {
  const profiles = useStore($profiles)
  const roster = useStore($fleetRoster)
  const sessions = useStore($sessions)
  const activeConnectionId = useStore($activeConnectionId)
  const agentCount = chatAgentCount(profiles, roster)

  return useMemo(() => {
    if (agentCount < 2) {
      return null
    }

    const agent = resolveChatAgent({ activeConnectionId, profiles, roster, sessionId, sessions })

    return agent ? { connectionId: agent.connectionId ?? undefined, profile: agent.profile, title: agent.title } : null
  }, [activeConnectionId, agentCount, profiles, roster, sessionId, sessions])
}
