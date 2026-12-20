import { afterEach, expect, it } from 'vitest'

import { $draftAgent } from './draft-agent'
import { $activeGatewayProfile, $newChatProfile, $newChatRoute } from './profile'

afterEach(() => {
  $newChatRoute.set(null)
  $newChatProfile.set(null)
  $activeGatewayProfile.set('default')
})

it('names the agent picked for the next chat over the one in use, and nobody for the default one', () => {
  expect($draftAgent.get()).toBeNull()

  $activeGatewayProfile.set('coach')
  expect($draftAgent.get()).toEqual({ connectionId: null, profile: 'coach' })

  $newChatProfile.set('lawyer')
  expect($draftAgent.get()?.profile).toBe('lawyer')

  $newChatRoute.set({ connectionId: 'mini', profile: 'alias', targetProfile: 'research' })
  expect($draftAgent.get()).toEqual({ connectionId: 'mini', profile: 'research' })

  $newChatRoute.set({ connectionId: 'mini', profile: 'default' })
  expect($draftAgent.get()).toBeNull()
})
