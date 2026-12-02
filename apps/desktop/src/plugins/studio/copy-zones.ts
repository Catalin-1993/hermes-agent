/**
 * The words of Studio's dashboard, its Work zone and the tools opened over them, in the app's language (Romanian
 * and English; any other language reads English) — beside `copy.ts`, which holds the rest of Studio's words.
 */

import { usePluginI18n } from '@hermes/plugin-sdk'

import type { LaneId } from './board-model'
import type { ToolId } from './tabs'

export interface ZonesCopy {
  agents: { blocked: (n: number) => string; idle: string; none: string; title: string; working: string }
  automations: {
    close: string
    /** The Workflows editor, opened over the Work zone. */
    editor: string
    last: Record<string, string>
    never: string
    none: string
    title: string
    triggers: Record<string, string>
  }
  card: {
    actions: string
    activity: string
    answered: string
    approve: string
    approved: string
    asks: (who: string) => string
    description: string
    noActivity: string
    noQuestion: string
    notePlaceholder: string
    openFull: string
    panel: string
    pick: string
    result: string
    sendAnswer: string
    sendBack: string
    sentBack: string
    yourAnswer: string
    yourAnswerPlaceholder: string
  }
  failed: string
  idea: { added: string; hint: string; none: string; placeholder: string; title: string }
  library: { empty: string; open: string; title: string }
  newCard: {
    added: string
    body: string
    cancel: string
    create: string
    creating: string
    lead: string
    title: string
    what: string
  }
  numbers: {
    automatic: string
    blocked: string
    done: string
    of: (n: number) => string
    review: string
    running: string
  }
  pickProject: { description: string; title: string }
  results: {
    chart: string
    noneFinished: string
    failed: (n: number) => string
    noRuns: string
    open: string
    runs: string
    succeeded: (n: number) => string
    title: string
  }
  retry: string
  tool: { back: string; label: string; names: Record<ToolId, string> }
  waiting: { answer: string; none: string; open: string; review: string; title: string }
  work: {
    empty: string
    filters: { all: string; blocked: string; review: string }
    lanes: Record<LaneId, string>
    /** The full Kanban page, opened over the zone: its tooltip, and `kanban`, the word on its button. */
    full: string
    kanban: string
    more: (n: number) => string
    newCard: string
    title: string
  }
}

const ro: ZonesCopy = {
  agents: {
    blocked: n => (n === 1 ? 'blocat la un card' : `blocat la ${n} carduri`),
    idle: 'liber',
    none: 'Niciun card nu are încă un agent.',
    title: 'Agenții',
    working: 'lucrează'
  },
  automations: {
    close: 'Ascunde automatizările',
    editor: 'Deschide editorul',
    last: {
      cancelled: 'oprită',
      failed: 'eșuată',
      queued: 'la rând',
      rejected: 'respinsă',
      running: 'rulează acum',
      succeeded: 'reușită',
      waiting: 'așteaptă aprobarea ta'
    },
    never: 'n-a rulat încă',
    none: 'Nicio automatizare încă. Fă una dintr-un card: „Automatizează asta”, în meniul lui.',
    title: 'Automatizări',
    triggers: {
      discord: 'La un mesaj pe Discord',
      github: 'La un eveniment GitHub',
      manual: 'Pornită de mână',
      schedule: 'Programată',
      slack: 'La un mesaj pe Slack',
      telegram: 'La un mesaj pe Telegram',
      webhook: 'La un webhook',
      workflow: 'După alt workflow'
    }
  },
  card: {
    actions: 'Acțiuni pe card',
    activity: 'Activitate',
    answered: 'Răspunsul e pe card, iar cardul s-a întors la lucru.',
    approve: 'Aprobă',
    approved: 'Aprobat. Cardul e terminat.',
    asks: who => `${who} întreabă`,
    description: 'Descriere',
    noActivity: 'Nicio activitate încă.',
    noQuestion: 'Cardul s-a oprit fără o întrebare scrisă. Vezi activitatea de mai jos.',
    notePlaceholder: 'Ce trebuie schimbat (opțional)',
    openFull: 'Toate detaliile în Kanban',
    panel: 'Cardul deschis',
    pick: 'Alege un card ca să-l vezi aici.',
    result: 'Rezultat',
    sendAnswer: 'Trimite și reia lucrul',
    sendBack: 'Trimite înapoi',
    sentBack: 'Cardul s-a întors la lucru, cu nota ta.',
    yourAnswer: 'Răspunsul tău',
    yourAnswerPlaceholder: 'Scrie răspunsul…'
  },
  failed: 'Nu s-a putut încărca.',
  idea: {
    added: 'Ideea e pe board, la „De sortat”.',
    hint: 'O idee nouă devine un card „de sortat”.',
    none: 'Nicio idee de sortat.',
    placeholder: 'Scrie o idee și apasă Enter…',
    title: 'Ideea'
  },
  library: { empty: 'Nimic salvat încă din acest proiect.', open: 'Biblioteca', title: 'Bibliotecă' },
  newCard: {
    added: 'Cardul e pe board-ul proiectului.',
    body: 'Detalii (opțional)',
    cancel: 'Anulează',
    create: 'Adaugă cardul',
    creating: 'Se adaugă…',
    lead: 'Cardul intră pe board-ul proiectului, gata de lucru.',
    title: 'Card nou',
    what: 'Ce trebuie făcut'
  },
  numbers: {
    automatic: 'Pornesc singure',
    blocked: 'Blocate',
    done: 'Terminate',
    of: n => `din ${n}`,
    review: 'De verificat',
    running: 'În lucru'
  },
  pickProject: {
    description: 'Zona aceasta arată lucrul unui proiect. Alege unul din meniul de sus sau fă unul nou.',
    title: 'Niciun proiect deschis'
  },
  results: {
    chart: 'Carduri terminate pe zi, 14 zile',
    noneFinished: 'Niciun card terminat în ultimele 14 zile.',
    failed: n => (n === 1 ? '1 eșuată' : `${n} eșuate`),
    noRuns: 'Nicio rulare în ultimele 7 zile.',
    open: 'Rezultatele',
    runs: 'Rulările din ultimele 7 zile',
    succeeded: n => (n === 1 ? '1 reușită' : `${n} reușite`),
    title: 'Rezultate'
  },
  retry: 'Încearcă din nou',
  tool: {
    back: 'Înapoi',
    label: 'Instrumentul deschis',
    names: { data: 'Data', kanban: 'Board', library: 'Bibliotecă', whiteboard: 'Tabla', workflows: 'Workflows' }
  },
  waiting: {
    answer: 'Răspunde',
    none: 'Nimic nu te așteaptă acum.',
    open: 'Deschide',
    review: 'Verifică',
    title: 'Te așteaptă'
  },
  work: {
    empty: 'Board-ul e gol. Adaugă o idee sau un card.',
    filters: { all: 'Toate', blocked: 'Blocate', review: 'De verificat' },
    lanes: { doing: 'În lucru', done: 'Terminate', review: 'De verificat', sort: 'De sortat', todo: 'De făcut' },
    more: n => `+${n}`,
    full: 'Kanban complet — pagina întreagă',
    kanban: 'Kanban',
    newCard: 'Card nou',
    title: 'Lucrul'
  }
}

const en: ZonesCopy = {
  agents: {
    blocked: n => (n === 1 ? 'stuck on a card' : `stuck on ${n} cards`),
    idle: 'free',
    none: 'No card has an agent yet.',
    title: 'Agents',
    working: 'working'
  },
  automations: {
    close: 'Hide the automations',
    editor: 'Open the editor',
    last: {
      cancelled: 'stopped',
      failed: 'failed',
      queued: 'queued',
      rejected: 'rejected',
      running: 'running now',
      succeeded: 'succeeded',
      waiting: 'waiting for your approval'
    },
    never: 'not run yet',
    none: 'No automations yet. Make one from a card: “Automate this”, in its menu.',
    title: 'Automations',
    triggers: {
      discord: 'On a Discord message',
      github: 'On a GitHub event',
      manual: 'Started by hand',
      schedule: 'Scheduled',
      slack: 'On a Slack message',
      telegram: 'On a Telegram message',
      webhook: 'On a webhook',
      workflow: 'After another workflow'
    }
  },
  card: {
    actions: 'Card actions',
    activity: 'Activity',
    answered: 'Your answer is on the card, and the card is back at work.',
    approve: 'Approve',
    approved: 'Approved. The card is done.',
    asks: who => `${who} asks`,
    description: 'Description',
    noActivity: 'No activity yet.',
    noQuestion: 'The card stopped without a written question. See the activity below.',
    notePlaceholder: 'What needs to change (optional)',
    openFull: 'Every detail in Kanban',
    panel: 'The open card',
    pick: 'Pick a card to see it here.',
    result: 'Result',
    sendAnswer: 'Send and resume',
    sendBack: 'Send back',
    sentBack: 'The card is back at work, with your note.',
    yourAnswer: 'Your answer',
    yourAnswerPlaceholder: 'Write your answer…'
  },
  failed: 'Could not load.',
  idea: {
    added: 'The idea is on the board, under “To sort”.',
    hint: 'A new idea becomes a card to sort.',
    none: 'No ideas to sort.',
    placeholder: 'Write an idea and press Enter…',
    title: 'Idea'
  },
  library: { empty: 'Nothing saved from this project yet.', open: 'Library', title: 'Library' },
  newCard: {
    added: "The card is on the project's board.",
    body: 'Details (optional)',
    cancel: 'Cancel',
    create: 'Add the card',
    creating: 'Adding…',
    lead: "The card goes on the project's board, ready to work.",
    title: 'New card',
    what: 'What needs doing'
  },
  numbers: {
    automatic: 'Run on their own',
    blocked: 'Blocked',
    done: 'Done',
    of: n => `of ${n}`,
    review: 'To review',
    running: 'Running'
  },
  pickProject: {
    description: "This zone shows a project's work. Choose one in the menu at the top, or make a new one.",
    title: 'No project open'
  },
  results: {
    chart: 'Cards finished per day, 14 days',
    noneFinished: 'No card finished in the last 14 days.',
    failed: n => `${n} failed`,
    noRuns: 'No runs in the last 7 days.',
    open: 'Results',
    runs: 'Runs in the last 7 days',
    succeeded: n => `${n} succeeded`,
    title: 'Results'
  },
  retry: 'Try again',
  tool: {
    back: 'Back',
    label: 'The open tool',
    names: { data: 'Data', kanban: 'Board', library: 'Library', whiteboard: 'Whiteboard', workflows: 'Workflows' }
  },
  waiting: {
    answer: 'Answer',
    none: 'Nothing waits on you right now.',
    open: 'Open',
    review: 'Review',
    title: 'Waiting for you'
  },
  work: {
    empty: 'The board is empty. Add an idea or a card.',
    filters: { all: 'All', blocked: 'Blocked', review: 'To review' },
    lanes: { doing: 'Running', done: 'Done', review: 'To review', sort: 'To sort', todo: 'To do' },
    more: n => `+${n}`,
    full: 'Full Kanban — the whole page',
    kanban: 'Kanban',
    newCard: 'New card',
    title: 'Work'
  }
}

const BUNDLES: Record<string, ZonesCopy> = { en, ro }

export function zonesCopyFor(language: string): ZonesCopy {
  return BUNDLES[language] ?? en
}

/** The app's language, as Studio resolves it ('ro', 'en'): for dates and times written in the same language. */
export function useStudioLanguage(): string {
  return usePluginI18n('studio')('language')
}

export function useZonesCopy(): ZonesCopy {
  return zonesCopyFor(useStudioLanguage())
}
