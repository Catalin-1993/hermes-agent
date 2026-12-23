/**
 * Brain (Pro Mode): the chat on screen, whichever tab it stands in. The window's own atoms ($messages, $busy, …) hold
 * the main tab's chat, and a chat opened beside it keeps a state of its own; the panel reads them here, so what it says
 * is always about the chat in front.
 */

import { computed } from 'nanostores'

import { tileOwnerRoute } from '@/app/chat/session-tile-owner'
import type { ChatMessage } from '@/lib/chat-messages'
import { requestGatewayForActiveRoute } from '@/store/active-route-request'
import { $activeGatewayProfile } from '@/store/profile'
import { $busy, $currentBranch, $messages, $selectedStoredSessionId, ownerLookupSessionRows } from '@/store/session'
import { $focusedStoredSessionId } from '@/store/session-focus'
import { requestForSessionProfile } from '@/store/session-request-router'
import { $focusedRuntimeId, $focusedSessionState, $focusedWorkspaceCwd, $sessionTiles } from '@/store/session-states'

export { $focusedWorkspaceCwd as $chatCwd, $focusedRuntimeId as $chatRuntimeId }

/** The chat in front, when it stands in a tab beside the main one. */
const $besideId = computed([$focusedStoredSessionId, $selectedStoredSessionId], (focused, main) =>
  focused === main ? null : focused
)

const NOTHING_SAID: ChatMessage[] = []

export const $chatMessages = computed([$besideId, $messages, $focusedSessionState], (beside, main, state) =>
  beside ? (state?.messages ?? NOTHING_SAID) : main
)

export const $chatBusy = computed([$besideId, $busy, $focusedSessionState], (beside, main, state) =>
  beside ? Boolean(state?.busy) : main
)

export const $chatBranch = computed([$besideId, $currentBranch, $focusedSessionState], (beside, main, state) =>
  beside ? (state?.branch ?? '') : main
)

/** Ask the backend the chat on screen lives on. */
export function requestForChat<T>(method: string, params: Record<string, unknown>): Promise<T> {
  const beside = $besideId.get()

  return requestForSessionProfile<T>(
    beside ? tileOwnerRoute($sessionTiles.get(), ownerLookupSessionRows(), beside) : undefined,
    (name, body) => requestGatewayForActiveRoute($activeGatewayProfile.get(), name, body),
    method,
    params
  )
}
