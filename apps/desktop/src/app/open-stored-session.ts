import type { SessionInfo } from '@/hermes'
import { forgetSessionOwnerHintsForSession, requestSessionResume, sessionOwnerRouteFromRow } from '@/store/session'

import { openSession, type OpenSessionNavigate } from './open-session'

/** What names a stored chat's owner; a whole session row does. */
export type SessionOwner = Pick<SessionInfo, 'connection_id' | 'profile'>

/** Open a stored chat on the backend that owns it: its row's owner when it names one, else whatever the
 *  id resolves to now (a remembered owner is dropped, so it cannot win over the window's own). */
export function openStoredSession(navigate: OpenSessionNavigate, sessionId: string, owner?: SessionOwner): void {
  const ownerRoute = sessionOwnerRouteFromRow(owner)

  if (ownerRoute) {
    requestSessionResume(sessionId, ownerRoute)
  } else {
    forgetSessionOwnerHintsForSession(sessionId)
    requestSessionResume(sessionId)
  }

  openSession(sessionId, navigate)
}
