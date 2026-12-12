/** Home's words (English, like the rest of the Kanban views). */

import type { InboxKind } from './inbox-model'
import type { ProjectState } from './project-model'

const KIND_ONE: Record<InboxKind, string> = {
  blocked: 'stuck',
  budget: 'budget',
  problem: 'problem',
  question: 'question',
  review: 'approval',
  watch: 'warning'
}

const KIND_MANY: Record<InboxKind, string> = {
  blocked: 'stuck',
  budget: 'budgets',
  problem: 'problems',
  question: 'questions',
  review: 'approvals',
  watch: 'warnings'
}

export const HOME = {
  headline: {
    done: 'Everything is done.',
    empty: 'A fresh project.',
    idle: 'All quiet for now.',
    needs: 'Your team is waiting on you.',
    running: 'Work is moving.'
  } satisfies Record<ProjectState, string>,
  decisions: (n: number, first: string) =>
    n === 1 ? `You have one decision to make: “${first}”.` : `You have ${n} decisions to make. Start with “${first}”.`,
  nothingWaits: 'Nothing needs you right now.',
  emptyHint: 'Add a task and an agent picks it up.',
  startDeciding: (n: number) => `Start deciding · ${n}`,

  kpi: {
    working: 'Working now',
    waiting: 'Needs you',
    oldest: (when: string) => `oldest ${when}`,
    kindCount: (n: number, kind: InboxKind) => `${n} ${(n === 1 ? KIND_ONE : KIND_MANY)[kind]}`,
    waitingNone: 'nothing waiting',
    week: 'Done this week',
    weekHint: (change: null | number, last: number) =>
      change === null ? (last ? `${last} last week` : 'nothing last week') : `vs ${last} last week`,
    budget: 'Spend this month',
    budgetOf: (budget: string) => `of ${budget}`,
    budgetNoLimit: 'no limit set',
    budgetPace: (pace: string) => `on pace for ~${pace} by month end`,
    budgetEarly: 'too early to tell the pace',
    budgetTip: {
      spent: 'Spent',
      limit: 'Limit',
      state: 'State',
      paused: 'paused',
      pausedBudget: 'paused · limit reached',
      working: 'working',
      none: 'none'
    },
    rules: 'Rules',
    rulesOn: 'on',
    rulesHolding: (n: number) => (n === 1 ? '1 card held for you' : `${n} cards held for you`),
    rulesHint: 'who approves what'
  },

  objective: {
    title: 'Objective',
    all: 'All goals',
    road: 'Milestones'
  },

  waiting: {
    title: 'Needs you',
    all: 'For you',
    none: 'Nothing is waiting on you.',
    noneHint: 'When an agent needs a decision, it shows up here.',
    more: (n: number) => `${n} more`,
    act: { blocked: 'Help', budget: 'Review', problem: 'Look', question: 'Answer', review: 'Review', watch: 'Look' }
  },

  team: {
    title: 'Team',
    add: 'Add member',
    all: 'Whole team',
    free: 'Free',
    stuck: 'Stuck',
    doneCount: (n: number) => `${n} done`,
    legend: { done: 'done', running: 'working', blocked: 'stuck', queued: 'queued' }
  },

  rhythm: {
    today: (done: number, total: number) => (total > done ? `Today · ${done}/${total}` : `Today · ${done}`),
    title: 'Team rhythm',
    span: (days: number) => `${days} d`,
    done: 'tasks done',
    rate: 'right first time',
    failed: 'failed',
    blocked: 'ended stuck',
    average: (n: string) => `avg ${n} / day`,
    tip: { done: 'Done', failed: 'Failed', blocked: 'Stuck' }
  },

  journal: {
    title: 'Journal',
    open: 'Open journal',
    empty: 'Decisions and reports will be kept here.'
  },

  recent: {
    title: 'Recent activity'
  }
}
