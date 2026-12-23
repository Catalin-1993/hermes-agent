import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'

import { useAgentLabel } from './agent-label'
import { $profiles } from './profile'

afterEach(() => {
  cleanup()
  act(() => $profiles.set([]))
})

it('calls an agent what its person does: its Bot Mode title, else its display name, else its own', () => {
  $profiles.set([
    { is_default: true, name: 'default' },
    { bot_title: 'Coach', display_name: 'Fitness', name: 'fitness' },
    { display_name: 'Researcher', name: 'research' },
    { name: 'writer' }
  ] as typeof $profiles.value)

  const { result } = renderHook(() => useAgentLabel())

  expect(['default', 'fitness', 'research', 'writer', 'gone'].map(result.current)).toEqual([
    'Brain',
    'Coach',
    'Researcher',
    'writer',
    'gone'
  ])

  act(() => $profiles.set([{ display_name: 'Atlas', is_default: true, name: 'default' }] as typeof $profiles.value))
  expect(result.current('default')).toBe('Atlas')
  // Nobody named: the main one.
  expect(result.current('')).toBe('Atlas')
})
