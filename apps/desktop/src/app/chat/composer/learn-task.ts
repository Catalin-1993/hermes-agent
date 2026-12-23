/**
 * Brain: a taught task learned away from the chat on screen. A page that teaches one (Automations) hands the `/learn`
 * request here: it runs as the first turn of a chat of its own, which stays in Chats and can be opened at any time,
 * and the page hears when the agent waits for an answer and what it said at the end.
 */

import type { MessageCompletePayload } from '@hermes/shared'

import {
  createGatewaySession,
  desktopSessionCreateParams
} from '@/app/session/hooks/use-session-actions/session-create-request'
import { onGatewayEvent } from '@/contrib/events'
import { $gateway } from '@/store/gateway'
import { $sessionStates } from '@/store/session-states'

export interface LearnTaskOptions {
  /** The model the chat runs with; without one, what a new chat would use. */
  model?: { model: string; provider: string } | null
  /** The agent stopped to ask something, or got its answer. */
  onWaiting?: (waiting: boolean) => void
}

export interface LearnedTask {
  /** What the agent said when it was done; rejects when the turn failed. */
  answer: Promise<string>
  /** The stored id of the chat it runs in. */
  sessionId: string
  /** Stops the turn. */
  stop: () => void
}

const LEARN = /^\/learn\b\s*/

/** The draft is one to learn from, not a request to the page. */
export const isLearnRequest = (text: string) => LEARN.test(text.trimStart())

const request = <T>(method: string, params: Record<string, unknown> = {}): Promise<T> => {
  const gateway = $gateway.get()

  return gateway ? gateway.request<T>(method, params) : Promise.reject(new Error('Brain gateway unavailable'))
}

function followTurn(runtimeId: string, onWaiting?: (waiting: boolean) => void) {
  let waiting = false
  let settle = { reject: (_error: Error) => {}, resolve: (_text: string) => {} }

  const answer = new Promise<string>((resolve, reject) => {
    settle = { reject, resolve }
  })

  const stops = [
    $sessionStates.listen(states => {
      const now = Boolean(states[runtimeId]?.needsInput)

      if (now !== waiting) {
        waiting = now
        onWaiting?.(now)
      }
    }),
    onGatewayEvent('message.complete', event => {
      if (event.session_id !== runtimeId) {
        return
      }

      const { error, status, text } = (event.payload ?? {}) as MessageCompletePayload
      const said = typeof text === 'string' ? text.trim() : ''

      stop()

      if (status === 'error') {
        settle.reject(new Error(error || said))
      } else {
        settle.resolve(said)
      }
    })
  ]

  const stop = () => stops.forEach(off => off())

  return { answer, stop }
}

export async function learnTask(draft: string, { model, onWaiting }: LearnTaskOptions = {}): Promise<LearnedTask> {
  const params = await desktopSessionCreateParams('', undefined, undefined, false, !model)
  const created = await createGatewaySession(null, { ...params, ...(model ?? {}) }, request)
  const runtimeId = created.session_id

  const { message } = await request<{ message: string }>('command.dispatch', {
    arg: draft.trimStart().replace(LEARN, ''),
    name: 'learn',
    session_id: runtimeId
  })

  const turn = followTurn(runtimeId, onWaiting)

  try {
    await request('prompt.submit', { session_id: runtimeId, text: message })
  } catch (error) {
    turn.stop()

    throw error
  }

  return {
    answer: turn.answer,
    sessionId: created.stored_session_id ?? runtimeId,
    stop: () => void request('session.interrupt', { session_id: runtimeId }).catch(() => undefined)
  }
}
