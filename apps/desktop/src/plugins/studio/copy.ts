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
  home: {
    lead: string
    libraryHint: string
    openLibrary: string
    start: string
    stepsLabel: string
    title: string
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
  home: {
    lead: 'Patru pași, într-un singur loc. Începi cu ideea, iar Hermes te ajută la fiecare pas.',
    libraryHint: 'Tot ce păstrezi ajunge în Bibliotecă.',
    openLibrary: 'Deschide Biblioteca',
    start: 'Începe cu o idee',
    stepsLabel: 'Pașii unui proiect',
    title: 'De la idee la rezultat'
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
  home: {
    lead: 'Four steps, in one place. Start with the idea, and Hermes helps at every step.',
    libraryHint: 'Everything you keep goes to the Library.',
    openLibrary: 'Open the Library',
    start: 'Start with an idea',
    stepsLabel: 'The steps of a project',
    title: 'From idea to result'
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
