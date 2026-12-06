import './tray-section.css'

import { useStore } from '@nanostores/react'

import { notificationTray, TrayItemClearContext } from '@/app/discovery/tray-items'

/**
 * The app's own news — an update waiting, a routine's result, the usage-stats offer, a check-in, the
 * sign-up nudge — at the top of Brain's bell. The items and what counts as seen are the shared tray
 * registry (`app/discovery/tray-items.tsx`); this only lays them out in the bell's panel, so an item
 * added there shows up here with no change.
 */
export function TraySection({
  newOnOpen,
  onOpened
}: {
  /** The ids that had news when the bell opened: their rows keep the New mark until it closes. */
  newOnOpen: ReadonlySet<string>
  onOpened: () => void
}) {
  const listed = useStore(notificationTray.$listed)

  if (listed.length === 0) {
    return null
  }

  return (
    <ul className="brain-tray-items" data-slot="notification-tray-items">
      {listed.map(({ Card, id }) => (
        <li key={id}>
          <TrayItemClearContext value={() => notificationTray.clear(id)}>
            <Card close={onOpened} dismiss={onOpened} unseen={newOnOpen.has(id)} />
          </TrayItemClearContext>
        </li>
      ))}
    </ul>
  )
}
