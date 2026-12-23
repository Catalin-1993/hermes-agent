import { useStore } from '@nanostores/react'
import { useMemo } from 'react'

import { $activeConnectionId } from '@/store/connections'
import {
  $activeGatewayProfile,
  $newChatConnectionId,
  $newChatProfile,
  $newChatRoute,
  type AgentProfileRoute,
  normalizeProfileKey,
  resolveNewChatOwnerRoute
} from '@/store/profile'

/** The agent a chat not sent yet opens with. */
export interface DraftOwner {
  connectionId: string | null
  profile: string
}

/** One owner resolution for every draft: the exact registry route
 *  `resolveNewChatOwnerRoute` reports, with the route's backend alias
 *  (`targetProfile`) winning over its display name. A row keyed by the alias
 *  lands under the agent card the backend serves; keying it by the display
 *  name would mint a phantom second card for the same agent. */
export function draftOwnerFromRoute(route: AgentProfileRoute | null, fallbackProfile: null | string): DraftOwner {
  return {
    connectionId: route?.connectionId ?? null,
    profile: normalizeProfileKey(route?.targetProfile || route?.profile || fallbackProfile)
  }
}

/** The current draft owner, subscribed to every input `resolveNewChatOwnerRoute`
 *  reads: the explicit agent route, the profile pick, the source captured with
 *  that pick (`$newChatConnectionId`), and the ambient gateway/profile. */
export function useDraftOwner(): DraftOwner {
  const route = useStore($newChatRoute)
  const newChatProfile = useStore($newChatProfile)
  const newChatConnection = useStore($newChatConnectionId)
  const activeProfile = useStore($activeGatewayProfile)
  const activeConnection = useStore($activeConnectionId)

  return useMemo(() => {
    // These subscribed values all feed `resolveNewChatOwnerRoute()`; naming
    // them here keys the memo on an intent the resolver reads without params.
    void route
    void newChatConnection
    void activeConnection

    return draftOwnerFromRoute(resolveNewChatOwnerRoute(), newChatProfile || activeProfile)
  }, [activeConnection, activeProfile, newChatConnection, newChatProfile, route])
}
