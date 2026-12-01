/**
 * Studio's words, in the app's language. One bundle per language (Romanian and English; any other
 * language reads English). The plugin registers only a `language` key with `ctx.i18n`, so the app
 * names the bundle its language resolves to — inside React through `useStudioCopy`, outside it
 * (the sidebar row, the palette) through `ctx.i18n.t('language')`.
 */

import { type PluginLocaleBundles, usePluginI18n } from '@hermes/plugin-sdk'

import type { ProjectStep } from './api'
import type { StudioTabId } from './tabs'

/** A Library page Brain is asked to write into: its title and id. */
export interface LibraryPageRef {
  id: string
  title: string
}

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
  /** The project menu at the head of the header: the projects, and what is done to the open one. */
  switcher: {
    cancel: string
    delete: string
    deleteBody: (project: string) => string
    deleteConfirm: string
    deleted: (project: string) => string
    deleting: string
    label: string
    newProject: string
    none: string
    rename: string
    renameSave: string
    renameTitle: string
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
  /** The Results tab's two actions: a Data report of the finished work, and the project saved to the Library. */
  results: {
    boardPage: (project: string) => string
    columns: { card: string; done: string; result: string; who: string }
    /** What Brain is asked to fill the report and board pages with. */
    libraryAsk: (project: string, pages: { board?: LibraryPageRef; report?: LibraryPageRef }) => string
    makeReport: string
    needTwo: string
    openLibrary: string
    reportAsk: (project: string, report: string, table: string) => string
    reportFailed: string
    reportName: (project: string) => string
    reportPage: (project: string) => string
    save: string
    saveFailed: string
    saved: (project: string) => string
    saving: string
    /** Kanban's columns, as the summary names them. */
    statuses: Record<string, string>
    summary: {
      board: string
      done: string
      noDone: string
      open: string
      saved: string
      step: string
      title: (project: string) => string
    }
  }
  steps: Record<ProjectStep, StepCopy>
  tabs: Record<StudioTabId, string>
  /** The plugin behind each step, as the owner knows it from Capabilities ▸ Plugins. */
  tools: Record<ProjectStep, string>
}

const ro: StudioCopy = {
  bar: {
    done: 'Proiect dus la capăt',
    next: step => `Gata, mergi la ${step}`,
    step: (n, total) => `Pasul ${n} din ${total}`
  },
  home: {
    howItWorks: 'Cum merge',
    lead: 'Trei pași, într-un singur loc. Începi cu ideea, iar Hermes te ajută la fiecare pas.',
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
    cancel: 'Anulează',
    delete: 'Șterge proiectul…',
    deleteBody: project =>
      `„${project}” dispare din Studio. Board-ul Kanban, tabla, raportul și automatizările lui rămân, în paginile lor.`,
    deleteConfirm: 'Șterge',
    deleted: project => `„${project}” a fost șters din Studio.`,
    deleting: 'Se șterge…',
    label: 'Proiectul deschis',
    newProject: 'Proiect nou…',
    none: 'Alege un proiect',
    rename: 'Redenumește…',
    renameSave: 'Salvează',
    renameTitle: 'Redenumește proiectul'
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
  results: {
    boardPage: project => `${project} — tablă`,
    columns: { card: 'Card', done: 'Terminat la', result: 'Rezultat', who: 'Cine' },
    libraryAsk: (project, { board, report }) =>
      [
        `Completează cu unealta library paginile din Bibliotecă ale proiectului „${project}”:`,
        report &&
          `- „${report.title}” (id ${report.id}): raportul proiectului din Hermes Data. Găsește-l cu data_list (are numele proiectului sau e făcut din lucrul lui) și citește-l cu data_read. Scrie în două-trei fraze ce arată, apoi tabelul lui și graficele lui, descrise.`,
        board &&
          `- „${board.title}” (id ${board.id}): tabla proiectului din Hermes Whiteboard. Găsește-o cu whiteboard_list și citește-o cu whiteboard_read. Scrie fiecare secțiune ca titlu, cu elementele ei ca listă.`,
        'Dacă nu ești sigur care e raportul sau tabla proiectului, întreabă-mă înainte să scrii.'
      ]
        .filter(Boolean)
        .join('\n'),
    makeReport: 'Fă raport',
    needTwo: 'Raportul are nevoie de cel puțin două carduri terminate pe board-ul proiectului.',
    openLibrary: 'Deschide Biblioteca',
    reportAsk: (project, report, table) =>
      `Fă în Hermes Data un raport nou cu data_create, numit „${report}”, din lucrul terminat al proiectului „${project}”. Folosește exact tabelul de mai jos: aceleași coloane și aceleași rânduri, în aceeași ordine. Apoi propune cu data_propose unul sau două grafice potrivite, de exemplu câte carduri s-au terminat pe zi.\n\n\`\`\`json\n${table}\n\`\`\``,
    reportFailed: 'Raportul nu a putut fi pregătit.',
    reportName: project => `${project} — lucru terminat`,
    reportPage: project => `${project} — raport`,
    save: 'Salvează în Bibliotecă',
    saveFailed: 'Proiectul nu a putut fi salvat în Bibliotecă.',
    saved: project => `„${project}” e salvat în Bibliotecă.`,
    saving: 'Se salvează…',
    statuses: {
      blocked: 'Blocat',
      done: 'Terminat',
      ready: 'Gata de început',
      review: 'De verificat',
      running: 'În lucru',
      scheduled: 'Programat',
      todo: 'De făcut',
      triage: 'De sortat'
    },
    summary: {
      board: 'Board Kanban',
      done: 'Terminat',
      noDone: 'Niciun card terminat încă.',
      open: 'Încă deschis',
      saved: 'Salvat',
      step: 'Pasul',
      title: project => `${project} — rezumat`
    }
  },
  steps: {
    idea: { help: 'Scrii liber pe tablă, iar Hermes îți grupează notițele.', title: 'Stabilește ideea' },
    results: { help: 'Cifre calculate din datele tale, în grafice clare.', title: 'Vezi rezultatul' },
    work: {
      help: 'Ideea devine sarcini, iar agenții le fac. Tu aprobi. Ce se repetă pornește singur.',
      title: 'Împarte munca'
    }
  },
  tabs: {
    home: 'Acasă',
    idea: 'Idee',
    results: 'Rezultate',
    work: 'Lucru'
  },
  tools: { idea: 'Whiteboard', results: 'Data', work: 'Kanban' }
}

const en: StudioCopy = {
  bar: {
    done: 'Project carried through',
    next: step => `Done, go to ${step}`,
    step: (n, total) => `Step ${n} of ${total}`
  },
  home: {
    howItWorks: 'How it works',
    lead: 'Three steps, in one place. Start with the idea, and Hermes helps at every step.',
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
    cancel: 'Cancel',
    delete: 'Delete project…',
    deleteBody: project =>
      `“${project}” leaves Studio. Its Kanban board, whiteboard, report and automations stay, on their own pages.`,
    deleteConfirm: 'Delete',
    deleted: project => `“${project}” was deleted from Studio.`,
    deleting: 'Deleting…',
    label: 'Open project',
    newProject: 'New project…',
    none: 'Choose a project',
    rename: 'Rename…',
    renameSave: 'Save',
    renameTitle: 'Rename project'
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
  results: {
    boardPage: project => `${project} — board`,
    columns: { card: 'Card', done: 'Finished on', result: 'Result', who: 'Who' },
    libraryAsk: (project, { board, report }) =>
      [
        `Fill in these Library pages of the project “${project}” with the library tool:`,
        report &&
          `- “${report.title}” (id ${report.id}): the project's Hermes Data report. Find it with data_list (it carries the project's name or was made from its work) and read it with data_read. Say in two or three sentences what it shows, then give its table and describe its charts.`,
        board &&
          `- “${board.title}” (id ${board.id}): the project's Hermes Whiteboard board. Find it with whiteboard_list and read it with whiteboard_read. Write each section as a heading, with its items as a list.`,
        "If you are not sure which report or board is the project's, ask me before you write."
      ]
        .filter(Boolean)
        .join('\n'),
    makeReport: 'Make a report',
    needTwo: "A report needs at least two finished cards on the project's board.",
    openLibrary: 'Open the Library',
    reportAsk: (project, report, table) =>
      `Make a new Hermes Data report with data_create, named “${report}”, from the finished work of the project “${project}”. Use exactly the table below: the same columns and the same rows, in the same order. Then propose one or two fitting charts with data_propose, for example how many cards were finished each day.\n\n\`\`\`json\n${table}\n\`\`\``,
    reportFailed: 'The report could not be prepared.',
    reportName: project => `${project} — finished work`,
    reportPage: project => `${project} — report`,
    save: 'Save to Library',
    saveFailed: 'The project could not be saved to the Library.',
    saved: project => `“${project}” is saved to the Library.`,
    saving: 'Saving…',
    statuses: {
      blocked: 'Blocked',
      done: 'Done',
      ready: 'Ready',
      review: 'In review',
      running: 'Running',
      scheduled: 'Scheduled',
      todo: 'To do',
      triage: 'Triage'
    },
    summary: {
      board: 'Kanban board',
      done: 'Done',
      noDone: 'No card finished yet.',
      open: 'Still open',
      saved: 'Saved',
      step: 'Step',
      title: project => `${project} — summary`
    }
  },
  steps: {
    idea: { help: 'Write freely on the board, and Hermes groups your notes.', title: 'Settle the idea' },
    results: { help: 'Numbers computed from your data, in clear charts.', title: 'See the result' },
    work: {
      help: 'The idea becomes tasks, and agents do them. You approve. What repeats starts on its own.',
      title: 'Split the work'
    }
  },
  tabs: {
    home: 'Home',
    idea: 'Idea',
    results: 'Results',
    work: 'Work'
  },
  tools: { idea: 'Whiteboard', results: 'Data', work: 'Kanban' }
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
