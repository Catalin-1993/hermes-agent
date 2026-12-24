/** The faces of a group chat's members, as the app draws its agents. */

import { AgentOrb, AgentTeamFace, computed, useValue } from '@hermes/plugin-sdk'
import { type ReactNode, useMemo } from 'react'

import { type GatewayGroupRoom, useGatewayGroupRooms } from './canonical-group-registry'
import { $botMeta, $lastRoster } from './data'
import { $groupChats } from './group-chat'
import { groupChatMemberBots } from './group-membership'
import { RoomBotAvatar } from './group-room-avatar'
import type { RosterRow } from './types'

/** A gateway room's: an agent of its own gateway by the app's face, one of another machine as Bot Mode knows it. */
export const roomFaces = ({ binding, members }: GatewayGroupRoom): ReactNode[] =>
  members.map(member =>
    member.target?.kind === 'peer' ? (
      <RoomBotAvatar key={member.member_id} member={member} name={member.profile || member.handle} />
    ) : (
      <AgentOrb
        connectionId={binding.connectionId}
        key={member.member_id}
        profile={typeof member.target?.profile === 'string' ? member.target.profile : member.profile}
      />
    )
  )

/** The same for a group Desktop drives. */
export const botFaces = (members: readonly RosterRow[]): ReactNode[] =>
  members.map(bot => (
    <AgentOrb connectionId={bot.connectionId} key={bot.name} profile={bot.targetProfile || bot.name} />
  ))

/** Brain (Pro Mode): a group's tab wears its team's faces, as its row in the left menu does. */
function GroupTabFace({ group }: { group: string }) {
  const room = useGatewayGroupRooms().find(({ key }) => key === group)

  const $members = useMemo(
    () =>
      computed([$groupChats, $lastRoster, $botMeta], (_chats, roster, meta) =>
        groupChatMemberBots(group, roster, meta)
      ),
    [group]
  )

  const members = useValue($members)

  return <AgentTeamFace>{room ? roomFaces(room) : botFaces(members)}</AgentTeamFace>
}

/** The community's tab is the group's name alone. */
export const groupTabLead = (group: string) => (brain: boolean) => (brain ? <GroupTabFace group={group} /> : null)
