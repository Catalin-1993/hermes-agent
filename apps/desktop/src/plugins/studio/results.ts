/**
 * What a project's results are made of, from the cards on its board: the table a Data report is made from (one
 * row per finished card) and the summary page saved to the Library. Pure, so both read the same in a test as in
 * the app.
 */

import { PROJECT_STEPS, type ProjectCard, type StudioProject } from './api'
import type { StudioCopy } from './copy'

/** The columns still open, in the order the summary lists them: what needs the owner first. */
const OPEN_ORDER = ['blocked', 'review', 'running', 'ready', 'todo', 'scheduled', 'triage']

/** A day as `YYYY-MM-DD`, in the owner's own time zone (the form Data reads as a date). */
export function localDay(at: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')

  return `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}`
}

const finishedOn = (card: ProjectCard) => (card.completed_at ? localDay(new Date(card.completed_at * 1000)) : '')

/** The finished cards, the first finished first (a card with no date last). */
export function finishedCards(cards: readonly ProjectCard[]): ProjectCard[] {
  return cards
    .filter(card => card.status === 'done')
    .sort((a, b) => (a.completed_at ?? Infinity) - (b.completed_at ?? Infinity))
}

export interface ReportTable {
  columns: string[]
  rows: string[][]
}

/** One row per finished card: what it was, who did it, when, and what came of it. */
export function reportTable(cards: readonly ProjectCard[], copy: StudioCopy['results']): ReportTable {
  const { card, done, result, who } = copy.columns

  return {
    columns: [card, who, done, result],
    rows: finishedCards(cards).map(entry => [entry.title, entry.assignee ?? '', finishedOn(entry), entry.result])
  }
}

/** The project on one page: its goal, the step it reached, what was finished and what is still open. */
export function projectSummary(
  project: StudioProject,
  cards: readonly ProjectCard[],
  copy: StudioCopy,
  now: Date
): string {
  const text = copy.results.summary
  const finished = finishedCards(cards)
  const step = PROJECT_STEPS.indexOf(project.step)

  const open = cards
    .filter(card => card.status !== 'done')
    .sort((a, b) => OPEN_ORDER.indexOf(a.status) - OPEN_ORDER.indexOf(b.status))

  const facts = [
    `**${text.step}:** ${copy.tabs[project.step]} (${copy.bar.step(step + 1, PROJECT_STEPS.length)})`,
    `**${text.board}:** \`${project.board}\``,
    `**${text.saved}:** ${localDay(now)}`
  ].join(' · ')

  const finishedLines = finished.length
    ? finished.map(card => {
        const note = [card.assignee, finishedOn(card)].filter(Boolean).join(', ')
        const line = `- **${card.title}**${card.result ? ` — ${card.result}` : ''}`

        return note ? `${line} (${note})` : line
      })
    : [text.noDone]

  const sections = [
    `# ${project.name}`,
    project.goal,
    facts,
    `## ${text.done} (${finished.length})`,
    finishedLines.join('\n'),
    open.length
      ? `## ${text.open} (${open.length})\n\n${open
          .map(card => `- ${card.title} · ${copy.results.statuses[card.status] ?? card.status}`)
          .join('\n')}`
      : ''
  ]

  return `${sections.filter(Boolean).join('\n\n')}\n`
}
