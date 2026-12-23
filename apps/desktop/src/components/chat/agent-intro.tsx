/** Brain (Pro Mode): a new chat that goes to a named agent opens on that agent — its face, its name, its question —
 *  as that agent's own chat does (plugins/hermes-bots/chat-empty.tsx). The default agent keeps Brain's Home page. */

import { useStore } from '@nanostores/react'

import { useSessionView } from '@/app/chat/session-view'
import { agentKey, useSimplifiedAgents } from '@/app/chat/sidebar/use-simplified-agents'
import { useChatOwner } from '@/app/chat/use-chat-owner'
import { ChatEmptySlot } from '@/components/assistant-ui/chat-empty-slot'
import { AgentOrb } from '@/components/ui/agent-orb'
import { useI18n } from '@/i18n'
import { agentSidebarKey } from '@/store/agent-sidebar-preferences'
import { $draftAgent, type DraftAgent } from '@/store/draft-agent'
import { useProMode } from '@/store/pro-mode'
import { defaultAgentDisplayName, normalizeProfileKey } from '@/store/profile'

import { Intro } from './intro'

/** The named agent the next new chat goes to, or null for the default one (and always outside Pro Mode). */
export function useDraftAgent(): DraftAgent | null {
  const agent = useStore($draftAgent)

  return useProMode() ? agent : null
}

export function AgentIntro({ agent }: { agent: DraftAgent }) {
  const { t } = useI18n()
  const { agents, owner } = useSimplifiedAgents([])
  const key = agentSidebarKey({ connectionId: agent.connectionId ?? owner, profile: agent.profile })
  const listed = agents.find(entry => agentKey(entry) === key)
  const name = listed?.label ?? defaultAgentDisplayName(agent.profile)

  return (
    <div
      className="pointer-events-none flex w-full min-w-0 flex-col items-center justify-center gap-4 px-6 pb-[var(--composer-resting-height,var(--composer-measured-height))] text-center duration-300 animate-in fade-in-0"
      data-slot="agent-intro"
    >
      <AgentOrb
        connectionId={listed?.connectionId ?? agent.connectionId}
        profile={listed?.profile ?? agent.profile}
        size={96}
      />
      <div className="min-w-0">
        <h1 className="font-display text-[2.75rem] leading-tight tracking-[-0.03em] text-balance text-(--ui-text-primary) italic">
          {name}
        </h1>
        <p className="mt-2 text-sm text-(--ui-text-tertiary)">{t.introAgentAsk(name)}</p>
      </div>
    </div>
  )
}

/** A chat that exists but has nothing in it yet — New chat opens one as a tab once the main chat is taken. Brain opens it
 *  as the main one: on its agent, or on Brain's own welcome for the default agent. Everywhere else the slot's own
 *  owners answer. */
export function EmptySession({ sessionId }: { sessionId: string }) {
  const storedId = useStore(useSessionView().$storedId)
  const { connectionId, profile } = useChatOwner(storedId)

  if (!useProMode() || !storedId || !profile) {
    return <ChatEmptySlot sessionId={sessionId} />
  }

  return normalizeProfileKey(profile) === 'default' ? (
    <Intro />
  ) : (
    <AgentIntro agent={{ connectionId: connectionId ?? null, profile }} />
  )
}
