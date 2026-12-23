import { afterEach, expect, it, vi } from 'vitest'

import { emitGatewayEvent } from '@/contrib/events'
/** Brain: a taught task is learned in a chat of its own, and the page that asked hears that chat alone. */
import type { HermesGateway } from '@/hermes'
import { $gateway } from '@/store/gateway'

import { isLearnRequest, learnTask } from './learn-task'

vi.mock('@/app/session/hooks/use-session-actions/session-create-request', () => ({
  createGatewaySession: vi.fn(async () => ({ session_id: 'rt-1', stored_session_id: 'chat-1' })),
  desktopSessionCreateParams: vi.fn(async () => ({}))
}))

const complete = (session_id: string, payload: object) =>
  emitGatewayEvent({ payload, session_id, type: 'message.complete' } as Parameters<typeof emitGatewayEvent>[0])

const connect = () => {
  const request = vi.fn(async (method: string) => (method === 'command.dispatch' ? { message: 'learn this' } : {}))

  $gateway.set({ request } as unknown as HermesGateway)

  return request
}

afterEach(() => $gateway.set(null))

it('runs the request as the first turn of a new chat and gives back what that chat answered', async () => {
  const request = connect()
  const { answer, sessionId } = await learnTask('/learn how I file invoices')

  expect(sessionId).toBe('chat-1')
  expect(request).toHaveBeenCalledWith('command.dispatch', {
    arg: 'how I file invoices',
    name: 'learn',
    session_id: 'rt-1'
  })
  expect(request).toHaveBeenLastCalledWith('prompt.submit', { session_id: 'rt-1', text: 'learn this' })

  complete('another', { text: 'not this one' })
  complete('rt-1', { text: 'Saved.' })
  await expect(answer).resolves.toBe('Saved.')
})

it('says why a lesson failed', async () => {
  connect()
  const { answer } = await learnTask('/learn x')

  complete('rt-1', { error: 'no model', status: 'error', text: '' })
  await expect(answer).rejects.toThrow('no model')
})

it('knows a request to learn from any other', () => {
  expect(isLearnRequest(' /learn this')).toBe(true)
  expect(isLearnRequest('/learning')).toBe(false)
  expect(isLearnRequest('learn this')).toBe(false)
})
