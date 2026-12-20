import { computed } from 'nanostores'

import { $activeGatewayProfile, $newChatProfile, $newChatRoute, normalizeProfileKey } from './profile'

export interface DraftAgent {
  connectionId: null | string
  /** The profile its machine serves. */
  profile: string
}

/** The agent the next new chat is created with, when it is not the default one: the one picked for it, else the one
 *  in use (the order session.create resolves them in, store/profile.ts). */
export const $draftAgent = computed(
  [$newChatRoute, $newChatProfile, $activeGatewayProfile],
  (route, picked, active): DraftAgent | null => {
    const profile = normalizeProfileKey(route ? route.targetProfile || route.profile : (picked ?? active))

    return profile === 'default' ? null : { connectionId: route?.connectionId ?? null, profile }
  }
)
