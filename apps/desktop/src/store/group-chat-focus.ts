import { computed } from 'nanostores'

import { findGroupOfPane } from '@/components/pane-shell/tree/model'
import { $layoutTree } from '@/components/pane-shell/tree/store'

import { $lastApprovalContentPane } from './session-focus'

/** The tab a group chat opens in (Bot Mode's `openGroupChat`): `…group:<its name as a slug>`. */
export const GROUP_CHAT_PANE_PREFIX = 'plugin-workspace:hermes-bots:group:'

/** The group chat tab being worked in, or null while a chat is. `$focusedStoredSessionId` keeps naming the chat a group
 *  chat covers, so the menu asks here first: one row is selected at a time. */
export const $focusedGroupChatPane = computed([$lastApprovalContentPane, $layoutTree], (focused, tree) => {
  const pane = focused ?? (tree && findGroupOfPane(tree, 'workspace')?.active)

  return pane?.startsWith(GROUP_CHAT_PANE_PREFIX) ? pane : null
})
