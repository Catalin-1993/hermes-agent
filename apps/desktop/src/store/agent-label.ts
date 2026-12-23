import { useStore } from '@nanostores/react'
import { useCallback } from 'react'

import { $profiles, agentTitle, defaultAgentDisplayName, normalizeProfileKey } from './profile'

/** Every agent by the name its person knows it by, from this machine's profile list. */
export function useAgentLabel(): (profile: string) => string {
  const profiles = useStore($profiles)

  return useCallback(
    profile => {
      const name = normalizeProfileKey(profile)
      const found = profiles.find(candidate => candidate.name === name)

      return found ? agentTitle(found) : defaultAgentDisplayName(name)
    },
    [profiles]
  )
}
