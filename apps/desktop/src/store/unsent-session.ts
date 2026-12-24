import type { SessionInfo } from '@/types/hermes'

/** A chat nothing was said in yet: no name, no first words, no messages. The list endpoints leave these out. */
export const isUnsentSession = (row: SessionInfo): boolean =>
  row.message_count === 0 && !row.tool_call_count && !row.title?.trim() && !row.preview?.trim()
