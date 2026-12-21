/** Brain (Pro Mode): the menu's first row, fixed above the menu's scroll — New chat, a plain row like the ones under
 *  it, with an arrow at its end that opens the agents. It is the community's own split button (chat/sidebar/simplified-new-session.tsx): the same picker, shortcut,
 *  right-click and drag to split, without keycaps or the agent's face on the row. */

import { useStore } from '@nanostores/react'

import { $sessions } from '@/store/session'

import type { NewSessionSplitHandler } from '../chat/new-session-drag'
import { SimplifiedNewSession } from '../chat/sidebar/simplified-new-session'

interface BrainNewChatProps {
  /** A plain fresh draft, for when there is no agent to start. */
  onFallback: () => void
  onSplit?: NewSessionSplitHandler
}

export function BrainNewChat({ onFallback, onSplit }: BrainNewChatProps) {
  const sessions = useStore($sessions)

  return (
    // The row's own drag opens a chat beside another; the menu's drag to rearrange must not take it.
    <div className="portal-sidebar brain-new-chat" onPointerDown={event => event.stopPropagation()}>
      <SimplifiedNewSession
        keycaps={false}
        onFallback={onFallback}
        onSplit={onSplit}
        pickerFace={false}
        sessions={sessions}
      />
    </div>
  )
}
