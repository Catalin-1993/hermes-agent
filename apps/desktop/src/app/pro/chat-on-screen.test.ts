// @vitest-environment jsdom
/** Brain's side panel speaks about the chat in front, whichever tab it stands in. */
import { afterEach, expect, it } from 'vitest'

import { group, split } from '@/components/pane-shell/tree/model'
import { $layoutTree, noteActiveTreeGroup } from '@/components/pane-shell/tree/store'
import type { ChatMessage } from '@/lib/chat-messages'
import { createClientSessionState } from '@/lib/chat-runtime'
import { $busy, $messages, $selectedStoredSessionId } from '@/store/session'
import { TILE_PANE_PREFIX } from '@/store/session-focus'
import { $sessionTiles, clearAllSessionStates, publishSessionState } from '@/store/session-states'

import { $chatBranch, $chatBusy, $chatMessages } from './chat-on-screen'

const said = (id: string) => [{ id, parts: [{ text: id, type: 'text' }], role: 'user' }] as unknown as ChatMessage[]

afterEach(() => {
  $layoutTree.set(null)
  noteActiveTreeGroup(null)
  $sessionTiles.set([])
  clearAllSessionStates()
  $messages.set([])
  $busy.set(false)
  $selectedStoredSessionId.set(null)
})

it('follows the chat beside the main one while it is in front, and comes back with it', () => {
  $selectedStoredSessionId.set('main')
  $messages.set(said('in the main chat'))
  $busy.set(true)
  $sessionTiles.set([{ dir: 'right', runtimeId: 'rt-beside', storedSessionId: 'beside' }])
  publishSessionState('rt-beside', {
    ...createClientSessionState('beside'),
    branch: 'fix/prices',
    messages: said('beside it')
  })
  $layoutTree.set(
    split('row', [group(['workspace'], { id: 'left' }), group([`${TILE_PANE_PREFIX}beside`], { id: 'right' })])
  )

  noteActiveTreeGroup('left')
  expect([$chatMessages.get()[0].id, $chatBusy.get(), $chatBranch.get()]).toEqual(['in the main chat', true, ''])

  noteActiveTreeGroup('right')
  expect([$chatMessages.get()[0].id, $chatBusy.get(), $chatBranch.get()]).toEqual(['beside it', false, 'fix/prices'])

  noteActiveTreeGroup('left')
  expect($chatMessages.get()[0].id).toBe('in the main chat')
})
