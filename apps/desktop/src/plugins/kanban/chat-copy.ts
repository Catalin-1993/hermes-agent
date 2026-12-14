/** The words For you's conversation and the board's card previews share (English, like the rest of the Kanban
 *  views). */
export const CHAT = {
  approval: {
    approve: 'Approve',
    unblock: 'Unblock'
  },
  phase: {
    queued: (agent: string) => `${agent} will pick this up in a moment…`,
    working: (agent: string) => `${agent} is working on it…`,
    you: (agent: string) => `${agent} is waiting for your answer`,
    slow: (agent: string) => `Still waiting for ${agent}. It may be busy or paused — check the Agents page.`
  }
}
