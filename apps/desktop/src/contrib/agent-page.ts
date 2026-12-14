/**
 * Brain: cards a plugin adds to an agent's page (its Overview), drawn after the page's own cards in the same frame.
 *
 * Register a UI contribution on `AGENT_PAGE_SECTIONS_AREA` with a `title` and a `render()`; core draws the title and
 * the card, `render()` fills it. Inside, `useAgentPageAgent()` says whose page it is: the profile, and whether that
 * agent lives on another machine than the window's (where a plugin that reads the active gateway has nothing to show).
 */

import { settingsOwnerElsewhere, useSettingsOwner } from '@/app/settings/profile-scope'

export const AGENT_PAGE_SECTIONS_AREA = 'agentPage.sections'

export interface AgentPageAgent {
  /** True when the agent lives on another machine than the one this window talks to. */
  elsewhere: boolean
  profile: string
}

/** The agent whose page a card is drawn on; `null` outside an agent page. */
export function useAgentPageAgent(): AgentPageAgent | null {
  const owner = useSettingsOwner()

  return owner ? { elsewhere: settingsOwnerElsewhere(owner), profile: owner.profile } : null
}
