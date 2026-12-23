import { atom, type WritableAtom } from 'nanostores'

import { type Codec, Codecs, persistentAtom } from '@/lib/persisted'

import { $sidebarStatusFilter, SIDEBAR_SORT_KEYS, type SidebarSortKey } from './layout'
import type { SessionStatusBucket } from './session-dot-state'

/** Brain's left menu (Pro Mode): Chats is one list by day; on, its chats sit under the agent each was held
 *  with instead. Chosen in the section's options and remembered. */
export const $brainChatsByAgent = persistentAtom<boolean>('hermes.desktop.brainChatsByAgent.v1', false, Codecs.bool)

/** Brain's Chats section is unfolded, as Pinned above it. (v2: the list by day is met open, also where the list it
 *  replaced had been folded away.) */
export const $brainChatsOpen = persistentAtom('hermes.desktop.brainChatsOpen.v2', true, Codecs.bool)

/** The menu under your name is open at the foot of the left menu, in the room of the lists above it: Projects, Pinned
 *  and Chats stay folded until it closes. Not a choice of theirs, so it is not remembered. */
export const $brainListsAside = atom(false)

/** A section's caption was pressed. While the lists stand aside a press asks for this one back, open. */
export function toggleBrainSection(section: WritableAtom<boolean>) {
  section.set($brainListsAside.get() || !section.get())
}

/** Lists the chats in one state alone, unfolding the section they are in. */
export function showOnlyChats(status: SessionStatusBucket) {
  $sidebarStatusFilter.set([status])
  $brainChatsOpen.set(true)
}

const sortKey: Codec<SidebarSortKey> = {
  decode: raw => SIDEBAR_SORT_KEYS.find(key => key === raw) ?? 'updated',
  encode: value => value
}

/** What ranks Brain's chats. Its own choice, apart from the community sidebar's, because only the default lets the
 *  list be read by day. */
export const $brainChatsOrder = persistentAtom<SidebarSortKey>('hermes.desktop.brainChatsOrder.v1', 'updated', sortKey)

/** Brain's Projects section is unfolded. */
export const $brainProjectsOpen = persistentAtom('hermes.desktop.brainProjectsOpen.v1', true, Codecs.bool)

/** Every project is listed, not only the first few. */
export const $brainProjectsAll = persistentAtom('hermes.desktop.brainProjectsAll.v1', false, Codecs.bool)
