import { describe, expect, it } from 'vitest'

import { chatMessageText, toChatMessages } from '.'

// A routine that keeps one conversation writes each run there as two rows (gateway/session_routine_chat.py):
// a line naming the run, which is nobody's message, and the report as the agent's own reply.
describe('a routine run in its conversation', () => {
  it('reads as a line with the routine and its time, then an ordinary reply', () => {
    const [line, reply] = toChatMessages([
      {
        content: "[Scheduled run of this conversation's routine: Daily brief · 2026-12-10 09:00. Its report follows.]",
        display_kind: 'routine_run',
        display_metadata: { display_text: 'Daily brief · 2026-12-10 09:00' },
        role: 'user',
        timestamp: 1
      },
      { content: 'Rain until noon.', role: 'assistant', timestamp: 2 }
    ])

    expect([line.role, chatMessageText(line)]).toEqual(['system', 'Daily brief · 2026-12-10 09:00'])
    expect([reply.role, chatMessageText(reply)]).toEqual(['assistant', 'Rain until noon.'])
  })

  it("shows the routine's own words, not what the scheduler tells the agent before them", () => {
    const [prompt] = toChatMessages([
      {
        content:
          '[IMPORTANT: You are running as a scheduled cron job. SILENT: respond with exactly "[SILENT]" (nothing else). ' +
          'Put [CRON_FAILURE] on the first line by itself.]\n\n[CURRENT RUN TIME: Monday, 2026-12-21 08:00 EET]\n\n' +
          'Summarize my unread email.\n\nList anything urgent.',
        role: 'user',
        timestamp: 1
      }
    ])

    expect(chatMessageText(prompt)).toBe('Summarize my unread email.\n\nList anything urgent.')
  })
})
