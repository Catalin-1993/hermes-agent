import { host, useValue } from '@hermes/plugin-sdk'
import { useStore } from '@nanostores/react'
import { Fragment, type ReactNode, useEffect, useRef, useState } from 'react'

import { formatMessageTimestamp } from '@/components/assistant-ui/thread/timestamp'
import { AgentTeamFace } from '@/components/ui/agent-team-face'
import { Button } from '@/components/ui/button'
import { Codicon } from '@/components/ui/codicon'
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger
} from '@/components/ui/context-menu'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { FadeScroll } from '@/components/ui/fade-scroll'
import { RowButton } from '@/components/ui/row-button'
import { Tip } from '@/components/ui/tooltip'
import { useI18n } from '@/i18n'
import { MessageSquarePlus, MoreHorizontal, Plus } from '@/lib/icons'
import { botOnConnection } from '@/plugins/hermes-bots/canonical-group-capabilities'
import { $canonicalRoomLive, canonicalRoomLiveKey } from '@/plugins/hermes-bots/canonical-group-details'
import { useCanonicalGroupLabels } from '@/plugins/hermes-bots/canonical-group-labels'
import {
  $disbandedGatewayRooms,
  bindGatewayGroupRoom,
  disbandGatewayGroupRoom,
  type GatewayGroupRoom,
  useGatewayGroupRoomRead
} from '@/plugins/hermes-bots/canonical-group-registry'
import { CanonicalGroupRow } from '@/plugins/hermes-bots/canonical-group-row'
import { CreateGroupChatDialog } from '@/plugins/hermes-bots/create-dialog'
import { $botMeta, $lastRoster } from '@/plugins/hermes-bots/data'
import { $groupChats, $groupNeedsYou } from '@/plugins/hermes-bots/group-chat'
import { disbandGroupChat, openGroupChat } from '@/plugins/hermes-bots/group-chat-view'
import { botFaces, roomFaces } from '@/plugins/hermes-bots/group-faces'
import { groupChatMemberBots, groupChatNames } from '@/plugins/hermes-bots/group-membership'
import { useBots } from '@/plugins/hermes-bots/i18n'
import { slugifyProfileName } from '@/plugins/hermes-bots/labels'
import type { RosterRow } from '@/plugins/hermes-bots/types'
import { $portalGroupChatsSectionOpen } from '@/store/agent-sidebar-preferences'
import { confirm } from '@/store/confirm'
import { $focusedGroupChatPane, GROUP_CHAT_PANE_PREFIX } from '@/store/group-chat-focus'
import { $activeGatewayProfile } from '@/store/profile'
import { $seenGroupRooms } from '@/store/seen-group-rooms'

import type { InterleavedRow } from '../simplified-session-list'

import { BrainRowState, BrainRowTip } from './brain-row'
import { PortalSectionHeader } from './portal-section-header'

/** The group chats a search answers with: every one while nothing is typed. */
export interface GroupChatMatches {
  rooms: GatewayGroupRoom[]
  names: string[]
}

/**
 * The gateway rooms this section lists. `useGatewayGroupRooms` reads the active agent's store, and a
 * room lives in the store of the agent that made it; this section is not one agent's, so it also
 * keeps the rooms it saw while another agent of this machine was the active one. A room's own agent
 * is the authority on it: once that agent's list no longer has it, or the agent itself is gone, it
 * goes. Agents never opened in this window list nothing here until they are.
 */
function useSeenGatewayRooms(): GatewayGroupRoom[] {
  const { rooms: current, unreadProfiles: unreadAgents } = useGatewayGroupRoomRead()
  const connectionId = useValue(host.state.connectionId)
  const profile = useStore($activeGatewayProfile)
  const roster = useStore($lastRoster)
  const disbanded = useStore($disbandedGatewayRooms)
  // One row a room: a backend with a single store lists the same rooms under every agent.
  const ids = new Set(current.map(room => room.room.room_id))
  // This machine's agents. None means its roster has not been read yet: a machine has at least one.
  const agents = new Set(roster.filter(row => botOnConnection(row, connectionId)).map(row => row.name))

  // Read as the section renders and never subscribed to, here or anywhere: the write below runs on
  // every render, and a subscriber would turn it into a loop.
  const earlier = $seenGroupRooms.get().filter(
    room =>
      // A host-wide read lists every agent's rooms: one it left out is gone, unless that agent's
      // rooms could not be read this time (then what was seen stays until a read reaches it).
      (!unreadAgents || unreadAgents.includes(room.binding.profile)) &&
      room.binding.connectionId === connectionId &&
      // The active agent's rooms come from the read, unless that agent is the one it missed.
      (room.binding.profile !== profile || Boolean(unreadAgents?.includes(profile))) &&
      (!agents.size || agents.has(room.binding.profile)) &&
      !ids.has(room.room.room_id) &&
      !disbanded.has(room.key)
  )

  // Newest first, whichever agent is active: opening another agent does not reorder the rows.
  const rooms = [...earlier, ...current].sort((a, b) => b.updatedAt - a.updatedAt || a.key.localeCompare(b.key))

  useEffect(() => $seenGroupRooms.set(rooms))

  return rooms
}

/** Bot Mode's hooks (the gateway room list polls): call only while that plugin is loaded. */
export function useGroupChatMatches(query: string): GroupChatMatches {
  const meta = useStore($botMeta)
  const rooms = useStore($groupChats)
  const gatewayRooms = useSeenGatewayRooms()
  const needle = query.trim().toLocaleLowerCase()

  return {
    rooms: gatewayRooms.filter(room => room.name.toLocaleLowerCase().includes(needle)),
    names: groupChatNames(meta, rooms).filter(name => name.toLocaleLowerCase().includes(needle))
  }
}

interface NewGroupChatDialogProps {
  onClose: () => void
  /** Closed without making one. */
  onDismissed?: () => void
}

export function NewGroupChatDialog({ onClose, onDismissed }: NewGroupChatDialogProps) {
  const roster = useStore($lastRoster)
  const created = useRef(false)

  const closeDialog = () => {
    created.current = false
    onClose()
    requestAnimationFrame(() => {
      if (!created.current) {
        onDismissed?.()
      }
    })
  }

  const onCreated: typeof openGroupChat = (...args) => {
    created.current = true
    openGroupChat(...args)
  }

  return <CreateGroupChatDialog onClose={closeDialog} onCreated={onCreated} open roster={roster} />
}

/** What making a group chat is called, for a menu that offers it beside other things (Brain's New chat). */
export function useNewGroupChatLabel(): string {
  return useBots().group.newTitle
}

interface PortalNewGroupChatActionProps {
  variant?: 'plus' | 'chat-plus'
}

/** New group chat: the Group chats section's own action, and the stand-in the Agents header carries
 *  while an empty Group chats stands down (HADESK-132) — creating the first one is never more than
 *  a click away. The section header uses the plain "+" while the Agents stand-in keeps the chat-plus
 *  glyph so it stays distinct from the New agent "+" beside it (HADESK-277). The dialog unmounts as
 *  it closes, so nothing returns focus for it: a dismissal hands focus back to the button, while a
 *  created group chat takes it (create calls onClose, then onCreated). */
export function PortalNewGroupChatAction({ variant = 'plus' }: PortalNewGroupChatActionProps = {}) {
  const b = useBots()
  const [creating, setCreating] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)

  return (
    <>
      <Tip label={b.group.newTitle}>
        <Button
          aria-label={b.group.newTitle}
          className="portal-section-action"
          onClick={() => setCreating(true)}
          ref={trigger}
          size="icon-xs"
          variant="ghost"
        >
          {variant === 'chat-plus' ? <MessageSquarePlus aria-hidden /> : <Plus aria-hidden />}
        </Button>
      </Tip>
      {creating && (
        <NewGroupChatDialog onClose={() => setCreating(false)} onDismissed={() => trigger.current?.focus()} />
      )}
    </>
  )
}

interface GroupChatRowActionsProps {
  label: string
  onDisband: () => void
  onOpen: () => void
}

/** The hover `…` menu both kinds of Group chat row carry: Open, then the destructive end action. */
function GroupChatRowActions({ label, onDisband, onOpen }: GroupChatRowActionsProps) {
  const b = useBots()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          aria-label={label}
          className="portal-row-action"
          onClick={event => event.stopPropagation()}
          size="icon-xs"
          variant="ghost"
        >
          <MoreHorizontal aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={onOpen}>{b.canonical.openGroup}</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={onDisband} variant="destructive">
          {b.group.disbandAction}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

interface LegacyGroupChatRowProps {
  active: boolean
  group: string
  label: string
  members: RosterRow[]
  onDisband: () => void
  onOpen: () => void
}

/** A Desktop-driven group chat: the same row, hover menu and right-click menu as a gateway room. */
function LegacyGroupChatRow({ active, group, label, members, onDisband, onOpen }: LegacyGroupChatRowProps) {
  const b = useBots()

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <div className="portal-session-item" data-actions="">
          <RowButton
            aria-current={active ? 'page' : undefined}
            className="portal-session-row"
            onClick={onOpen}
          >
            <Codicon className="portal-group-icon" name="organization" />
            <span className="portal-session-title">{group}</span>
            <span className="portal-session-meta" data-slot="group-chat-meta">
              {b.group.memberCount(members.length)}
            </span>
          </RowButton>
          <GroupChatRowActions label={label} onDisband={onDisband} onOpen={onOpen} />
        </div>
      </ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuItem onSelect={onOpen}>{b.canonical.openGroup}</ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem onSelect={onDisband} variant="destructive">
          {b.group.disbandAction}
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  )
}

interface BrainGroupRowProps {
  active: boolean
  /** Who is in it and when it was last written in. */
  detail: string
  faces: ReactNode[]
  label: string
  name: string
  onDisband: () => void
  onOpen: () => void
  state: 'failed' | 'needs-input' | 'working' | null
}

/** Brain (Pro Mode): a group chat of either kind is one more chat of the list — its team's faces where an agent's face
 *  would be, its name, and what it is doing — with the same two menus as in its own section. */
function BrainGroupRow({ active, detail, faces, label, name, onDisband, onOpen, state }: BrainGroupRowProps) {
  const b = useBots()
  const labels = useCanonicalGroupLabels()

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <div className="portal-session-item" data-actions="">
          <RowButton
            aria-current={active ? 'page' : undefined}
            className="portal-session-row"
            data-slot="brain-group-row"
            onClick={onOpen}
          >
            <AgentTeamFace>{faces}</AgentTeamFace>
            <Tip label={<BrainRowTip detail={detail} title={name} />} placement="row">
              <span className="portal-session-title">{name}</span>
            </Tip>
            <span className="portal-session-meta brain-row-end" data-slot="group-chat-meta">
              {state && (
                <>
                  <BrainRowState state={state} />
                  <span className="sr-only">
                    {state === 'working'
                      ? labels.rowWorking
                      : state === 'failed'
                        ? labels.rowFailed
                        : labels.rowNeedsYou}
                  </span>
                </>
              )}
            </span>
          </RowButton>
          <GroupChatRowActions label={label} onDisband={onDisband} onOpen={onOpen} />
        </div>
      </ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuItem onSelect={onOpen}>{b.canonical.openGroup}</ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem onSelect={onDisband} variant="destructive">
          {b.group.disbandAction}
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  )
}

type GroupChatDisbandTarget =
  | { kind: 'canonical'; room: GatewayGroupRoom }
  | { kind: 'legacy'; members: RosterRow[]; name: string }

interface GroupChatRowsLook {
  /** Brain's rows (BrainGroupRow), in place of the community's two. */
  brain?: boolean
  /** A page stands over the chats: none of them reads as open. */
  covered?: boolean
}

/** The group chats' rows: a list of their own under Group chats, or placed among the chats by their last activity. */
function useGroupChatRows(
  { names, rooms }: GroupChatMatches,
  { brain = false, covered = false }: GroupChatRowsLook
): InterleavedRow[] {
  const { t } = useI18n()
  const { group: groupCopy } = useBots()
  const labels = useCanonicalGroupLabels()
  const roster = useStore($lastRoster)
  const meta = useStore($botMeta)
  const chats = useStore($groupChats)
  const waiting = useStore($groupNeedsYou)
  const liveRooms = useStore($canonicalRoomLive)
  const focusedPane = useStore($focusedGroupChatPane)
  const isOpen = (group: string) => !covered && focusedPane === GROUP_CHAT_PANE_PREFIX + slugifyProfileName(group)

  // The shell-level confirm() host owns the question: this section lives in the
  // sidebar, which unmounts at the narrow breakpoint, and a locally-mounted
  // dialog would vanish mid-resize.
  const requestDisband = (target: GroupChatDisbandTarget) => {
    const name = target.kind === 'canonical' ? target.room.name : target.name
    const memberCount = target.kind === 'canonical' ? target.room.members.length : target.members.length

    void confirm({
      busyLabel: labels.disbanding,
      confirmLabel: labels.disband,
      description: (
        <span>
          {labels.disbandDescPrefix}
          <span className="font-medium text-foreground">{name}</span>
          {labels.disbandDescSuffix(memberCount)}
        </span>
      ),
      destructive: true,
      doneLabel: labels.disbandDone,
      onConfirm: async () => {
        if (target.kind === 'canonical') {
          await disbandGatewayGroupRoom(target.room, labels.disbanded(target.room.name), labels)
        } else {
          await disbandGroupChat(target.name, target.members)
          host.notify({ kind: 'success', message: labels.disbanded(target.name) })
        }
      },
      title: labels.disbandTitle
    })
  }

  // One nothing has been said in yet has no time to go by: it leads, as a chat not sent yet does.
  const at = (ms: number | undefined) => (ms ? ms / 1000 : Infinity)

  const detail = (members: number, ms: number | undefined) =>
    [groupCopy.memberCount(members), ms && formatMessageTimestamp(ms, t.assistant.thread)].filter(Boolean).join(' · ')

  return [
    ...rooms.map(room => {
      const open = () => openGroupChat(bindGatewayGroupRoom(room), 'key')
      const live = liveRooms[canonicalRoomLiveKey(room.binding, room.binding.roomId)]

      return {
        at: at(room.updatedAt),
        keep: isOpen(room.key),
        key: room.key,
        node: brain ? (
          <BrainGroupRow
            active={isOpen(room.key)}
            detail={detail(room.members.length, room.updatedAt)}
            faces={roomFaces(room)}
            label={t.sidebar.row.sessionActions}
            name={room.name}
            onDisband={() => requestDisband({ kind: 'canonical', room })}
            onOpen={open}
            state={live?.needsYou ? 'needs-input' : live?.failed ? 'failed' : live?.working ? 'working' : null}
          />
        ) : (
          <div className="portal-session-item" data-actions="">
            <CanonicalGroupRow active={isOpen(room.key)} onOpen={open} room={room} />
            <GroupChatRowActions
              label={t.sidebar.row.sessionActions}
              onDisband={() => requestDisband({ kind: 'canonical', room })}
              onOpen={open}
            />
          </div>
        )
      }
    }),
    ...names.map(name => {
      const members = groupChatMemberBots(name, roster, meta)

      return {
        at: at(chats[name]?.log.at(-1)?.at),
        keep: isOpen(name),
        key: `name:${name}`,
        node: brain ? (
          <BrainGroupRow
            active={isOpen(name)}
            detail={detail(members.length, chats[name]?.log.at(-1)?.at)}
            faces={botFaces(members)}
            label={t.sidebar.row.sessionActions}
            name={name}
            onDisband={() => requestDisband({ kind: 'legacy', members, name })}
            onOpen={() => openGroupChat(name, 'name')}
            state={waiting[name] ? 'needs-input' : chats[name]?.running ? 'working' : null}
          />
        ) : (
          <LegacyGroupChatRow
            active={isOpen(name)}
            group={name}
            label={t.sidebar.row.sessionActions}
            members={members}
            onDisband={() => requestDisband({ kind: 'legacy', members, name })}
            onOpen={() => openGroupChat(name, 'name')}
          />
        )
      }
    })
  ]
}

interface GroupChatRowsProps {
  children: (rows: InterleavedRow[]) => ReactNode
  covered: boolean
  matches: GroupChatMatches
}

/** Hands the group chats' rows to a list that places them among its chats (Brain's Chats). */
export function GroupChatRows({ children, covered, matches }: GroupChatRowsProps) {
  return children(useGroupChatRows(matches, { brain: true, covered }))
}

interface PortalGroupChatsProps extends GroupChatRowsLook {
  matches: GroupChatMatches
}

/** Group rooms sit outside gateway buckets: Desktop-driven rooms may span gateways. Bot Mode owns
 *  them, so the sidebar mounts this only while that plugin is loaded. Nothing to list — no room and
 *  no name, a search included — leaves no section behind (HADESK-132). In Brain's Chats, New group chat is New chat's. */
export function PortalGroupChats({ brain, covered, matches }: PortalGroupChatsProps) {
  const b = useBots()
  const open = useStore($portalGroupChatsSectionOpen)
  const rows = useGroupChatRows(matches, { brain, covered })

  if (rows.length === 0) {
    return null
  }

  return (
    <section aria-label={b.roster.groupChats} className="portal-section" data-open={open} data-slot="group-chats-section">
      <PortalSectionHeader
        action={!brain && <PortalNewGroupChatAction />}
        label={b.roster.groupChats}
        onToggle={() => $portalGroupChatsSectionOpen.set(!open)}
        open={open}
      />
      {open && (
        <FadeScroll className="portal-section-scroll" maxHeight="12rem">
          {rows.map(row => (
            <Fragment key={row.key}>{row.node}</Fragment>
          ))}
        </FadeScroll>
      )}
    </section>
  )
}
