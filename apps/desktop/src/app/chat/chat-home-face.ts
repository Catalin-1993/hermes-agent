import { useStore } from '@nanostores/react'

import { useDraftAgent } from '@/components/chat/agent-intro'
import { $homeFace } from '@/store/day-dashboard'
import { $introPersonality, $introSeed } from '@/store/session'

/** What an empty chat shows: Brain's hero, the day's dashboard, or the agent a draft was opened for. */
export function useChatHomeFace() {
  const face = useStore($homeFace)
  const draftAgent = useDraftAgent()

  return {
    enabled: face !== 'none' || draftAgent !== null,
    personality: useStore($introPersonality),
    seed: useStore($introSeed),
    thread: { dayDashboard: face === 'dashboard', draftAgent }
  }
}
