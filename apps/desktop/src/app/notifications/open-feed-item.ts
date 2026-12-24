import type { MouseEvent } from 'react'
import { useNavigate } from 'react-router'

import { openSessionFromPicker, openSessionIntentFromModifiers } from '@/app/open-session'
import { type FeedItem, markFeedItemRead } from '@/store/notification-feed'
import { requestSessionResume } from '@/store/session'

/** Goes where a feed row leads and reads it. A session opens like it does from ⌘K (⌘-click: a tab, ⇧⌘-click: a
 *  window), on the backend its row named when it was recorded. */
export function useOpenFeedItem(): (item: FeedItem, event: MouseEvent) => void {
  const navigate = useNavigate()

  return (item, event) => {
    markFeedItemRead(item.id)
    const target = item.target

    if (target?.kind === 'session') {
      if (target.owner) {
        requestSessionResume(target.storedSessionId, target.owner)
      }

      openSessionFromPicker(target.storedSessionId, navigate, openSessionIntentFromModifiers(event))
    } else if (target?.kind === 'route') {
      void navigate(target.path)
    }
  }
}
