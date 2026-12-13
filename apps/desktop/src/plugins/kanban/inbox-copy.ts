/** The Inbox's plain-language guidance: what to do with each kind of card, and what each choice does. English. */
export const INBOX = {
  startHere: 'Start here',
  step: (n: number, total: number) => `Decision ${n} of ${total}`,
  budgetTitle: (agent: string) => `${agent} has used up its monthly budget`,
  whatToDo: 'What to do',
  decision: 'Your decision',
  hint: {
    question: 'Read the question, type your answer, then press “Send answer”.',
    review: 'Read the report, then approve it or ask for changes.',
    blocked: 'Find out why it is stuck. When it is sorted, press “Continue”.',
    budget: 'Set a higher monthly limit so the agent can keep working.',
    watch: 'Have a look. The button below does the suggested next step.',
    problem: 'Open the task to see what went wrong and how to fix it.'
  },
  block: {
    ask: 'What it is asking',
    why: 'Why it needs you',
    report: 'Its report',
    files: 'Attached files'
  },
  readReport: 'Read the full report',
  hideReport: 'Show less',
  choice: {
    approve: 'The task is marked Done.',
    changes: 'Your note goes back to the agent, which tries again.',
    answer: 'The agent gets your answer and picks the task up again.',
    unblock: 'The task goes back to Ready and the agent tries again.',
    agentSays: (text: string) => `The agent says: ${text}`
  },
  reason: { label: 'Your reason', placeholder: 'Why? (optional, saved in the project journal)' }
}

/** For you's own words: the queue, the at-a-glance strip over each item and the conversation beside it. English. */
export const FOR_YOU = {
  queue: (n: number) => (n === 1 ? '1 thing to settle' : `${n} things to settle`),
  glance: {
    ask: 'What it asks',
    why: 'Why you',
    ifApprove: 'If you approve',
    ifChanges: 'If you ask for changes',
    ifAnswer: 'When you answer',
    ifUnblock: 'When you continue',
    meanwhile: 'Until then',
    waitsQuestion: 'The agent waits on this task.',
    waitsBlocked: 'The task stays stuck.',
    finding: 'What was noticed',
    next: 'Suggested next step',
    spend: 'Spent this month',
    limit: 'Monthly limit',
    warnings: 'Warnings'
  },
  chat: {
    title: (agent: string) => `Talk with ${agent}`,
    theAgent: 'the agent',
    hint: 'Kept on the task · the agent reads it when it works on it',
    noTask: 'This one has no task to talk about',
    empty: (agent: string) => `Ask ${agent} about this, or say what should change.`
  }
}
