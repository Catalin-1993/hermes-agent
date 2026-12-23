import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, expect, it } from 'vitest'

import { $proMode } from '@/store/pro-mode'
import { $profiles } from '@/store/profile'
import { $cronSessions, $messagingSessions } from '@/store/session'
import { makeSessionInfo } from '@/test/session-info'

import { useCoreAgentIdentity } from './use-core-agent-identity'

beforeEach(() => {
  $profiles.set([
    { is_default: true, name: 'default' },
    { bot_title: 'Coach', name: 'fitness' }
  ] as typeof $profiles.value)
  $cronSessions.set([makeSessionInfo({ id: 'run', profile: 'fitness', source: 'cron', title: 'Morning plan' })])
  $messagingSessions.set([makeSessionInfo({ id: 'telegram', profile: 'fitness', source: 'telegram', title: 'Gym' })])
})

afterEach(() => {
  cleanup()
  act(() => {
    $proMode.set(false)
    $profiles.set([])
    $cronSessions.set([])
    $messagingSessions.set([])
  })
})

it.each(['run', 'telegram'])('names the agent of %s, which the chat list does not hold, in Brain alone', id => {
  const { result } = renderHook(() => useCoreAgentIdentity(id))
  expect(result.current).toBeNull()

  act(() => $proMode.set(true))
  expect(result.current).toMatchObject({ profile: 'fitness', title: 'Coach' })
})
