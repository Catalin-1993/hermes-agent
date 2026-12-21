/**
 * Brain (Pro Mode): everything under Pinned in the left menu is one section, Chats — the chat history, group chats and
 * agents together. Its header wears the Projects header's own buttons, in the same place: "+" to start something and
 * the three lines for search, filters, grouping by agent and mark all read. What it lists is the caller's (portal-sidebar.tsx):
 * one list newest first (brain-chat-list.tsx), or the agents with their chats.
 */

import { useStore } from '@nanostores/react'
import { lazy, type ReactNode, Suspense, useState } from 'react'

import type { AgentSettingsOwner } from '@/app/agent-settings/data'
import { Button } from '@/components/ui/button'
import { Codicon } from '@/components/ui/codicon'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Tip } from '@/components/ui/tooltip'
import { useI18n } from '@/i18n'
import { cn } from '@/lib/utils'
import { $brainChatsOpen } from '@/store/brain-chats'

import { SIDEBAR_FOCUS_VISIBLE, SIDEBAR_HEADER_ACTION_BTN } from '../chrome'
import { useFleetRoster } from '../use-fleet-roster'
import type { useSimplifiedAgents } from '../use-simplified-agents'

import { type NewAgentOffer, useNewAgentOffers } from './new-agent-offers'
import { NewGroupChatDialog, NewGroupChatItem } from './portal-group-chats'
import { PortalSectionHeader } from './portal-section-header'

// Loaded when first opened: the dialog belongs to the Agents page's chunk.
const NewAgentDialog = lazy(() => import('@/app/agent-settings/new-agent-dialog'))

interface BrainChatsSectionProps {
  agents: ReturnType<typeof useSimplifiedAgents>
  children: ReactNode
  /** Bot Mode is loaded, so a group chat can be made. */
  groupChats: boolean
  /** The options at the header's end. */
  more: ReactNode
  onNewChat: () => void
  /** A search shows what it found, folded or not. */
  searching: boolean
}

export function BrainChatsSection({
  agents,
  children,
  groupChats,
  more,
  onNewChat,
  searching
}: BrainChatsSectionProps) {
  const { t } = useI18n()
  const [newAgentOwner, setNewAgentOwner] = useState<AgentSettingsOwner | null>(null)
  const [creatingGroup, setCreatingGroup] = useState(false)
  const open = useStore($brainChatsOpen) || searching
  useFleetRoster(true)
  const offers = useNewAgentOffers(agents)
  const label = t.simplifiedAgents.chats

  return (
    <section
      aria-label={label}
      className="portal-section"
      data-open={open}
      // The unpin target of the pinned list's own drag, as the community's Agents section is.
      data-session-unpin-drop=""
      data-slot="agent-section"
    >
      <div className="group/section brain-chats-header">
        <PortalSectionHeader
          action={
            <div className="flex shrink-0 items-center gap-0.5">
              <DropdownMenu>
                <Tip label={t.library.create.create}>
                  <DropdownMenuTrigger asChild>
                    <Button
                      aria-label={t.library.create.create}
                      className={cn(
                        SIDEBAR_HEADER_ACTION_BTN,
                        SIDEBAR_FOCUS_VISIBLE,
                        'aria-expanded:bg-(--ui-control-active-background) aria-expanded:text-foreground aria-expanded:opacity-100'
                      )}
                      size="icon-xs"
                      type="button"
                      variant="ghost"
                    >
                      <Codicon name="add" size="0.75rem" />
                    </Button>
                  </DropdownMenuTrigger>
                </Tip>
                <DropdownMenuContent align="end" className="min-w-48">
                  <DropdownMenuItem onSelect={onNewChat}>{t.sidebar.nav['new-session']}</DropdownMenuItem>
                  {groupChats && <NewGroupChatItem onSelect={() => setCreatingGroup(true)} />}
                  {offers.length > 0 && <DropdownMenuSeparator />}
                  {offers.map(offer => (
                    <NewAgentItem
                      key={offer.connectionId ?? ''}
                      machine={offers.length > 1}
                      offer={offer}
                      onPick={setNewAgentOwner}
                    />
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
              <div className="grid size-6 place-items-center">{more}</div>
            </div>
          }
          label={label}
          onToggle={() => $brainChatsOpen.set(!$brainChatsOpen.get())}
          open={open}
        />
      </div>
      {open && <div className="portal-section-body">{children}</div>}
      {creatingGroup && <NewGroupChatDialog onClose={() => setCreatingGroup(false)} />}
      {newAgentOwner && (
        <Suspense fallback={null}>
          <NewAgentDialog onClose={() => setNewAgentOwner(null)} owner={newAgentOwner} />
        </Suspense>
      )}
    </section>
  )
}

interface NewAgentItemProps {
  /** Name the machine: there is more than one. */
  machine: boolean
  offer: NewAgentOffer
  onPick: (owner: AgentSettingsOwner) => void
}

function NewAgentItem({ machine, offer, onPick }: NewAgentItemProps) {
  const { t } = useI18n()
  const note = [machine && offer.label, offer.waiting].filter(Boolean).join(' · ')

  return (
    <DropdownMenuItem disabled={!offer.owner} onSelect={() => offer.owner && onPick(offer.owner)}>
      {t.profiles.newProfile}
      {note && <span className="ml-auto pl-4 text-muted-foreground">{note}</span>}
    </DropdownMenuItem>
  )
}
