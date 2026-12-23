import type { DesktopAgentRoster } from '@/global'
import { agentTitle, defaultAgentDisplayName } from '@/store/profile'
import { sessionMatchesStoredId } from '@/store/session'
import type { ProfileInfo, SessionInfo } from '@/types/hermes'

/** The agent a chat belongs to, as a floating chip shows it. */
export interface ChatAgentIdentity {
  /** Owning profile name (the identity the settings route takes). */
  profile: string
  /** Registry connection serving the profile, null for this machine. */
  connectionId: null | string
  /** The name a person reads for that agent. */
  title: string
}

/** How many agents the user has, across every registered gateway. The fleet
 *  roster is the union view; the active gateway's profile list is the
 *  fallback while the roster is still loading (or unavailable). */
export function chatAgentCount(
  profiles: readonly ProfileInfo[],
  roster: DesktopAgentRoster | null | undefined
): number {
  return Math.max(profiles.length, roster?.agents.length ?? 0)
}

function rosterTitle(agent: DesktopAgentRoster['agents'][number] | undefined) {
  const meta = agent?.profileMetadata

  return (meta?.title || '').trim() || (meta?.display_name || '').trim()
}

/**
 * The name a person reads for the profile. A remote row's agent must be
 * matched by BOTH connection and profile: every machine has a `default`
 * profile, and the active gateway's `$profiles` cannot answer for another
 * machine that shares the name.
 */
function profileTitle(
  profile: string,
  connectionId: null | string,
  profiles: readonly ProfileInfo[],
  roster: DesktopAgentRoster | null | undefined,
  activeConnectionId: null | string
) {
  // A row from another gateway: only that machine's agent names it. Every
  // machine has a `default` profile, so a bare profile-name match would hand
  // back an identically-named agent from the active gateway instead.
  if (connectionId && connectionId !== activeConnectionId) {
    const remote = roster?.agents.find(agent => agent.connectionId === connectionId && agent.profile === profile)

    return rosterTitle(remote) || defaultAgentDisplayName(profile)
  }

  // This machine's own row: its profile list is the name source of truth.
  const local = profiles.find(candidate => candidate.name === profile)

  if (local) {
    return agentTitle(local)
  }

  const rosterConnectionId = connectionId ?? activeConnectionId
  const fallback = roster?.agents.find(
    agent => agent.profile === profile && (!rosterConnectionId || agent.connectionId === rosterConnectionId)
  )

  return rosterTitle(fallback || roster?.agents.find(agent => agent.profile === profile)) || defaultAgentDisplayName(profile)
}

interface KnownAgents {
  activeConnectionId?: null | string
  profiles: readonly ProfileInfo[]
  roster: DesktopAgentRoster | null | undefined
}

/** The agent behind a profile, by the name a person reads. */
export function chatAgentOf(
  { connectionId, profile }: Omit<ChatAgentIdentity, 'title'>,
  { activeConnectionId = null, profiles, roster }: KnownAgents
): ChatAgentIdentity {
  return { profile, connectionId, title: profileTitle(profile, connectionId, profiles, roster, activeConnectionId) }
}

/**
 * Resolve the agent that owns a listed chat. Canonical Bot Chats are `hidden`
 * and absent from `$sessions`, so this deliberately returns null when no row
 * matches — the plugin's `chat.header.identity` contribution owns those.
 */
export function resolveChatAgent(
  input: KnownAgents & { sessionId: string; sessions: readonly SessionInfo[] }
): ChatAgentIdentity | null {
  const { sessionId, sessions } = input

  if (!sessionId) {
    return null
  }

  const row = sessions.find(session => sessionMatchesStoredId(session, sessionId))

  if (!row) {
    return null
  }

  return chatAgentOf(
    { connectionId: row.connection_id || null, profile: (row.profile || 'default').trim() || 'default' },
    input
  )
}
