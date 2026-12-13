/** The project panel's words: the panel beside the Lead chat, its pages, and the line over the chat bar (English,
 *  like the rest of the Kanban views). */

export const PANEL = {
  title: 'Project',
  back: 'Project',
  opening: (name: string) => `Opening ${name}…`,
  openFailed: 'The project chat could not be opened.',
  retry: 'Try again',
  fullView: 'Open the full project view',
  noProject: 'No project yet. Create one to start.',
  menu: {
    heading: 'Project',
    context: 'Context and files',
    tasks: 'All tasks',
    agents: 'Team',
    rules: 'Rules',
    budget: 'Budget',
    journal: 'Journal',
    automations: 'Automations',
    goals: 'Goals',
    settings: 'Project settings'
  },
  menuValue: {
    files: (n: number) => (n === 1 ? '1 file' : `${n} files`),
    agents: (n: number) => (n === 1 ? '1 agent' : `${n} agents`),
    rules: (n: number) => `${n} active`,
    tasks: (n: number) => (n === 1 ? '1 task' : `${n} tasks`),
    automations: (n: number) => (n === 0 ? 'none yet' : `${n} running`)
  },
  strip: {
    lead: (name: string) => `${name} · Lead`,
    waiting: (n: number) => (n === 1 ? '1 decision waits on you' : `${n} decisions wait on you`),
    calm: 'Nothing waits on you',
    working: (n: number) => (n === 1 ? '1 agent working' : `${n} agents working`),
    show: 'Show project'
  },
  context: {
    title: 'Context and files',
    sub: (name: string) => `Everything the agents know about ${name}. What you add here, they all read.`,
    brief: 'Project brief',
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
    full: 'Full project view',
    fullLine: 'The board with its four columns, For you and every page, in the main window.'
  },
  tasks: {
    title: 'All tasks',
    add: 'New task',
    empty: 'No tasks yet. Ask the Lead in the chat, or add one.'
  }
}
