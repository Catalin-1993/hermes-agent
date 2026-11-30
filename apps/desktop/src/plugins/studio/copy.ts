/**
 * Studio's words, in the app's language. One bundle per language (Romanian and English; any other
 * language reads English). The plugin registers only a `language` key with `ctx.i18n`, so the app
 * names the bundle its language resolves to — inside React through `useStudioCopy`, outside it
 * (the sidebar row, the palette) through `ctx.i18n.t('language')`.
 */

import { type PluginLocaleBundles, usePluginI18n } from '@hermes/plugin-sdk'

import type { StudioTabId } from './tabs'

interface StepCopy {
  help: string
  title: string
}

export interface StudioCopy {
  bar: {
    done: string
    next: (step: string) => string
    step: (n: number, total: number) => string
  }
  home: {
    howItWorks: string
    lead: string
    libraryHint: string
    newProject: string
    nothingWaits: string
    openLibrary: string
    projects: string
    stepsLabel: string
    title: string
    waiting: string
  }
  newProject: {
    cancel: string
    color: string
    create: string
    creating: string
    failed: string
    goal: string
    goalPlaceholder: string
    lead: string
    name: string
    namePlaceholder: string
    noColor: string
    title: string
  }
  switcher: {
    label: string
    newProject: string
    none: string
  }
  waits: {
    blocked: string
    open: string
    review: string
    run: string
  }
  nav: string
  off: {
    badge: string
    description: string
    title: (tool: string) => string
    turnOn: string
  }
  openCommand: string
  steps: Record<'automations' | 'idea' | 'results' | 'work', StepCopy>
  tabs: Record<StudioTabId, string>
  /** The plugin behind each step, as the owner knows it from Capabilities ▸ Plugins. */
  tools: Record<'automations' | 'idea' | 'results' | 'work', string>
}

const ro: StudioCopy = {
  bar: {
    done: 'Proiect dus la capăt',
    next: step => `Gata, mergi la ${step}`,
    step: (n, total) => `Pasul ${n} din ${total}`
  },
  home: {
    howItWorks: 'Cum merge',
    lead: 'Patru pași, într-un singur loc. Începi cu ideea, iar Hermes te ajută la fiecare pas.',
    libraryHint: 'Tot ce păstrezi ajunge în Bibliotecă.',
    newProject: 'Proiect nou',
    nothingWaits: 'Nimic nu te așteaptă acum.',
    openLibrary: 'Deschide Biblioteca',
    projects: 'Proiectele tale',
    stepsLabel: 'Pașii unui proiect',
    title: 'De la idee la rezultat',
    waiting: 'Te așteaptă'
  },
  newProject: {
    cancel: 'Anulează',
    color: 'Culoare',
    create: 'Creează proiectul',
    creating: 'Se creează…',
    failed: 'Proiectul nu a putut fi creat.',
    goal: 'Ce vrei să obții',
    goalPlaceholder: 'Un magazin online care vinde din prima lună',
    lead: 'Primește un board Kanban al lui. Începi cu ideea, pe tablă.',
    name: 'Nume',
    namePlaceholder: 'Magazin de cafea',
    noColor: 'Fără culoare',
    title: 'Proiect nou'
  },
  switcher: {
    label: 'Proiectul deschis',
    newProject: 'Proiect nou…',
    none: 'Alege un proiect'
  },
  waits: {
    blocked: 'Blocat, are nevoie de tine',
    open: 'Deschide',
    review: 'Gata, așteaptă să-l verifici',
    run: 'Automatizare oprită la aprobarea ta'
  },
  nav: 'Studio',
  off: {
    badge: 'Oprit',
    description: 'Pornește-l din Plugins ca să folosești acest pas.',
    title: tool => `${tool} e oprit`,
    turnOn: 'Pornește în Plugins'
  },
  openCommand: 'Studio: deschide',
  steps: {
    automations: {
      help: 'Pași care pornesc singuri: la o oră, la un mesaj sau la un eveniment.',
      title: 'Automatizează ce se repetă'
    },
    idea: { help: 'Scrii liber pe tablă, iar Hermes îți grupează notițele.', title: 'Stabilește ideea' },
    results: { help: 'Cifre calculate din datele tale, în grafice clare.', title: 'Vezi rezultatul' },
    work: { help: 'Ideea devine sarcini, iar agenții le fac. Tu aprobi.', title: 'Împarte munca' }
  },
  tabs: {
    automations: 'Automatizări',
    home: 'Acasă',
    idea: 'Idee',
    library: 'Bibliotecă',
    results: 'Rezultate',
    work: 'Lucru'
  },
  tools: { automations: 'Workflows', idea: 'Whiteboard', results: 'Data', work: 'Kanban' }
}

const en: StudioCopy = {
  bar: {
    done: 'Project carried through',
    next: step => `Done, go to ${step}`,
    step: (n, total) => `Step ${n} of ${total}`
  },
  home: {
    howItWorks: 'How it works',
    lead: 'Four steps, in one place. Start with the idea, and Hermes helps at every step.',
    libraryHint: 'Everything you keep goes to the Library.',
    newProject: 'New project',
    nothingWaits: 'Nothing waits on you right now.',
    openLibrary: 'Open the Library',
    projects: 'Your projects',
    stepsLabel: 'The steps of a project',
    title: 'From idea to result',
    waiting: 'Waiting for you'
  },
  newProject: {
    cancel: 'Cancel',
    color: 'Colour',
    create: 'Create project',
    creating: 'Creating…',
    failed: 'The project could not be created.',
    goal: 'What you want to reach',
    goalPlaceholder: 'An online shop that sells from the first month',
    lead: 'It gets its own Kanban board. You start with the idea, on the board.',
    name: 'Name',
    namePlaceholder: 'Coffee shop',
    noColor: 'No colour',
    title: 'New project'
  },
  switcher: {
    label: 'Open project',
    newProject: 'New project…',
    none: 'Choose a project'
  },
  waits: {
    blocked: 'Blocked, needs you',
    open: 'Open',
    review: 'Done, waiting for your review',
    run: 'Automation stopped at your approval'
  },
  nav: 'Studio',
  off: {
    badge: 'Off',
    description: 'Turn it on in Plugins to use this step.',
    title: tool => `${tool} is off`,
    turnOn: 'Turn on in Plugins'
  },
  openCommand: 'Studio: open',
  steps: {
    automations: {
      help: 'Steps that start on their own: at a time, on a message or on an event.',
      title: 'Automate what repeats'
    },
    idea: { help: 'Write freely on the board, and Hermes groups your notes.', title: 'Settle the idea' },
    results: { help: 'Numbers computed from your data, in clear charts.', title: 'See the result' },
    work: { help: 'The idea becomes tasks, and agents do them. You approve.', title: 'Split the work' }
  },
  tabs: {
    automations: 'Automations',
    home: 'Home',
    idea: 'Idea',
    library: 'Library',
    results: 'Results',
    work: 'Work'
  },
  tools: { automations: 'Workflows', idea: 'Whiteboard', results: 'Data', work: 'Kanban' }
}

const BUNDLES: Record<string, StudioCopy> = { en, ro }

/** Registered with `ctx.i18n`: the plugin translator's `language` names the bundle to read. */
export const STUDIO_LOCALES: PluginLocaleBundles = { en: { language: 'en' }, ro: { language: 'ro' } }

export function copyFor(language: string): StudioCopy {
  return BUNDLES[language] ?? en
}

/** Studio's words for the app's current language. */
export function useStudioCopy(): StudioCopy {
  return copyFor(usePluginI18n('studio')('language'))
}
