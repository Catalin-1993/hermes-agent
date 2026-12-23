/** The project panel's words: the panel beside the Lead chat, and its pages (English,
 *  like the rest of the Kanban views). */

export const PANEL = {
  title: 'Project',
  back: 'Project',
  opening: (name: string) => `Opening ${name}…`,
  openFailed: 'The project chat could not be opened.',
  retry: 'Try again',
  fullView: 'Open the full project view',
  noProject: 'No project yet. Create one to start.',
  home: {
    glance: 'At a glance',
    board: 'Board',
    openBoard: 'Open',
    boardHint: 'Open the board in the main window',
    members: 'Members',
    rhythm: 'Rhythm',
    addGoal: 'New goal',
    waiting: 'Needs you',
    all: 'All'
  },
  /** The project's page in Brain (panel-brain.tsx). */
  page: {
    noTasks: 'No tasks yet',
    progress: (done: number, total: number) => `${done} of ${total}`,
    allAgents: (n: number) => `All ${n}`,
    allFree: (n: number) => (n === 1 ? '1 agent, free' : `${n} agents, all free`),
    recent: 'Recent',
    rulesOn: (n: number) => `${n} on`,
    /** What happened to a task, after its name. */
    did: {
      assigned: 'assigned',
      blocked: 'stuck',
      claimed: 'started',
      commented: 'new comment',
      completed: 'done',
      crashed: 'crashed',
      created: 'added',
      gave_up: 'given up',
      review_requested: 'to review',
      timed_out: 'out of time',
      unblocked: 'back to work'
    } as Record<string, string>
  },
  team: {
    spend: 'Spent this month',
    paused: 'paused',
    empty: 'Nobody works on this project yet. Ask the Lead in the chat to plan the work, or add a member.',
    hint: 'Open a member to see their load, set a monthly limit or pause them.',
    org: 'Whole organisation'
  },
  menu: {
    heading: 'Work',
    context: 'Files & memory',
    agents: 'Team',
    rules: 'Rules',
    budget: 'Budget',
    journal: 'Journal',
    automations: 'Automations',
    goals: 'Goals',
    settings: 'Project settings'
  },
  setupTitle: 'Setup',
  fullKanban: 'Full Kanban',
  fullKanbanHint: 'The board, For you and every page of the project, in the main window',
  menuValue: {
    files: (n: number) => (n === 1 ? '1 file' : `${n} files`),
    agents: (n: number) => (n === 1 ? '1 agent' : `${n} agents`),
    rules: (n: number) => `${n} active`,
    automations: (n: number) => (n === 0 ? 'none yet' : `${n} running`)
  },
  /** The Setup tab: the plain project's cards, with this project's brief, task files and pages in them. */
  setup: {
    instructionsHint:
      'How the agents work on this project. Every new task reads this first: who it is for, the tone, what matters.',
    instructionsNote: 'Kept as the project brief.',
    taskFiles: 'Task files',
    memory: 'Conversation memory',
    memoryValue: (pct: number) => `${pct}% used`
  },
  context: {
    title: 'Files & memory',
    sub: (name: string) => `Everything the agents know about ${name}. What you add here, they all read.`,
    brief: 'Instructions',
    briefEmpty: 'No brief yet. Describe the project in a few lines: who it is for, the tone, what matters.',
    edit: 'Edit',
    save: 'Save',
    cancel: 'Cancel',
    saved: 'Brief saved. New tasks read it; tell the Lead in the chat to use it now.',
    folder: 'Project folder',
    folderNone: 'No folder. Each task works in its own scratch space.',
    files: 'Files',
    filesEmpty: 'No files yet. Attach one to a task, or ask the Lead in the chat to add it.',
    fromTask: (title: string) => `on ${title}`,
    by: (who: string) => `by ${who}`,
    memory: 'Conversation memory',
    memoryLine: (pct: number) =>
      `${pct}% used. When it fills, the Lead summarises the older part of the chat; the brief and the files always stay.`,
    memoryUnknown: 'Shows once the Lead has answered at least once.'
  },
  automations: {
    title: 'Automations',
    sub: (name: string) =>
      `Work that runs on its own, on a schedule, for ${name}: a weekly report, a daily check. Same as Automations in the sidebar, kept to this project.`,
    add: 'New automation',
    empty: 'No automations for this project yet.',
    askLead: 'Or ask the Lead in the chat: “every Monday, sum up last week”.',
    taskPrefix: (name: string, slug: string) => `For the project "${name}" (Kanban board "${slug}"): `,
    back: 'All automations',
    newName: (name: string) => `${name} · New automation`
  },
  settings: {
    title: 'Project settings',
    lead: 'The Lead',
    leadLine: (profile: string) => `${profile} runs this project's chat and splits the work into tasks.`,
    dispatch: 'How work is handed out',
    full: 'Full project view',
    fullLine: 'The board with its four columns, For you and every page, in the main window.'
  },
  tasks: {
    title: 'All tasks',
    add: 'New task',
    empty: 'No tasks yet. Ask the Lead in the chat, or add one.'
  }
}
