/** Brain (Pro Mode): the chat history as one list by day, newest first — every agent's chats, each with its agent's
 *  face, and the group chats among them. The rows are the community's own, with their menus and drag to Pinned. */

import { useStore } from '@nanostores/react'
import { type ComponentProps, useMemo, useState } from 'react'

import type { SessionInfo } from '@/hermes'
import { useI18n } from '@/i18n'
import { calendarBucket } from '@/lib/time'
import { $hiddenSidebarAgents } from '@/store/agent-sidebar-preferences'

import { FocusedSessionList } from '../focused-session-list'
import { sessionRowKey } from '../simplified-session-identity'
import { sessionAgentKey } from '../use-simplified-agents'

/** Chats on screen before Show more, and how many each press adds. */
const PAGE = 30

interface BrainChatListProps extends Omit<
  ComponentProps<typeof FocusedSessionList>,
  'cap' | 'captionOf' | 'onReorder'
> {
  /** Ordered by last message, so its days can be named: today's lead with no name, then Yesterday and Earlier. */
  byDay: boolean
  /** Older chats are still on a backend. */
  hasMore: boolean
  loading: boolean
  loadMore: () => Promise<void>
  /** The connection a chat with no machine of its own belongs to. */
  owner: string | null
}

export function BrainChatList({ byDay, hasMore, loading, loadMore, owner, sessions, ...list }: BrainChatListProps) {
  const { t } = useI18n()
  const [extra, setExtra] = useState(0)
  const hidden = useStore($hiddenSidebarAgents)

  // At rest, pinned chats stay in Pinned and a hidden agent's chats stay hidden; a search answers with every match.
  const listed = useMemo(
    () =>
      list.searching
        ? sessions
        : sessions.filter(
            (row: SessionInfo) =>
              !list.pinnedIds.has(sessionRowKey(row)) && !hidden.includes(sessionAgentKey(row, owner))
          ),
    [hidden, list.pinnedIds, list.searching, owner, sessions]
  )

  const showMore = () => setExtra(current => current + PAGE)

  const dayOf = (at: number, now: number) => {
    const { kind } = calendarBucket(at, now)

    return kind === 'today' ? null : kind === 'yesterday' ? t.sidebar.dateDivider.yesterday : t.pro.chats.earlier
  }

  return (
    <div className="brain-chat-list">
      <FocusedSessionList
        {...list}
        brainRow="face"
        cap={{
          extra,
          limit: PAGE,
          loadMore: hasMore
            ? {
                loading,
                onLoad: () => {
                  setExtra(current => Math.max(current, listed.length - PAGE) + PAGE)
                  void loadMore()
                }
              }
            : undefined,
          onShowLess: () => setExtra(0),
          onShowMore: showMore,
          onToggle: showMore,
          showAll: false
        }}
        captionOf={byDay ? dayOf : undefined}
        // Recency orders this list, so a row has nowhere of its own to be moved to; the drag is there to reach Pinned.
        onReorder={keepOrder}
        sessions={listed}
      />
    </div>
  )
}

const keepOrder = () => {}
