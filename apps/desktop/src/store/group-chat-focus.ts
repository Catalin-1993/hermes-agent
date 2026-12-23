import { computed } from 'nanostores'

import { findGroupOfPane } from '@/components/pane-shell/tree/model'
import { $layoutTree } from '@/components/pane-shell/tree/store'
import { $registryVersion, registry } from '@/contrib/registry'

import { $lastApprovalContentPane } from './session-focus'

/** The tab a group chat opens in (Bot Mode's `openGroupChat`): `…group:<its name as a slug>`. */
export const GROUP_CHAT_PANE_PREFIX = 'plugin-workspace:hermes-bots:group:'

/** The group chat tab being worked in, or null while a chat is. `$focusedStoredSessionId` keeps naming the chat a group
 *  chat covers, so the menu asks here first: one row is selected at a time. */
export const $focusedGroupChatPane = computed(
  [$lastApprovalContentPane, $layoutTree, $registryVersion],
  (focused, tree) => {
    const pane = focused ?? (tree && findGroupOfPane(tree, 'workspace')?.active)
    // After a restart the layout still holds the tab's place, but its chat is not open until it is asked for.
    const open = pane?.startsWith(GROUP_CHAT_PANE_PREFIX) && registry.getArea('panes').some(({ id }) => id === pane)

    return open ? pane : null
  }
)
