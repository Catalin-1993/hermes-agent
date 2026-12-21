import { Codecs, persistentAtom } from '@/lib/persisted'

/** Brain's left menu (Pro Mode): Chats is one list, newest first; on, its chats sit under the agent each was held
 *  with instead. Chosen in the section's "⋯" and remembered. */
export const $brainChatsByAgent = persistentAtom<boolean>('hermes.desktop.brainChatsByAgent.v1', false, Codecs.bool)
