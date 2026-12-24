import { recordFeedItem } from './notification-feed'
import { type NotificationInput, notify } from './notifications'
import { $proMode } from './pro-mode'
import { isAuxiliaryWindow } from './windows'

export interface Announcement extends NotificationInput {
  /** Names the event, so hearing of it twice makes one row. */
  key: string
  /** Where its row in the bell leads. */
  path: string
  /** Something stopped until the person answers it: its row waits among what needs them. */
  waits?: boolean
}

/**
 * Tells of something that happened on its own (a routine's run, a price reached), as opposed to the answer to
 * something the person just did. Brain lists it in the bell and keeps the screen clear; the community app shows its
 * toast.
 */
export function announce({ key, path, waits, ...toast }: Announcement): void {
  if (!$proMode.get()) {
    notify(toast)

    return
  }

  // The primary window keeps the feed; every window hears of the event.
  if (isAuxiliaryWindow()) {
    return
  }

  recordFeedItem({
    body: toast.title ? toast.message : toast.detail,
    failed: toast.kind === 'error',
    key,
    kind: waits ? 'question' : 'plugin',
    target: { kind: 'route', path },
    title: toast.title ?? toast.message
  })
}
