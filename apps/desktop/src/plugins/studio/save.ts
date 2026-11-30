/**
 * The Results tab's two actions, end to end. "Make a report" hands Brain the table of the project's finished cards
 * to open as a Data report (`data_create` — the Data plugin's own door for a new report). "Save to Library" puts
 * the project in its Library folder: the summary page, written here, and a page each for the Data report and the
 * Whiteboard board, which Brain fills from those plugins' own tools — Studio reads neither plugin's files.
 */

import { askHermesBeside, library } from '@hermes/plugin-sdk'

import { fetchProjectCards, type StudioProject, updateProject } from './api'
import type { LibraryPageRef, StudioCopy } from './copy'
import { projectSummary, reportTable } from './results'

/** Data needs two rows to make a report of. */
const REPORT_MIN_ROWS = 2

/** The project's Library folder: the one it keeps, or a new one (remembered on the project) when it has none
 *  or the owner threw it away. */
async function projectFolder(project: StudioProject): Promise<string> {
  if (project.library_folder) {
    const kept = await library.get(project.library_folder).catch(() => null)

    if (kept?.kind === 'folder' && !kept.trashed_at) {
      return kept.id
    }
  }

  const folder = await library.createFolder(project.name)
  await updateProject(project.id, { library_folder: folder.id })

  return folder.id
}

/** Ask Brain for the report; false when the project has too few finished cards for one. */
export async function makeReport(project: StudioProject, copy: StudioCopy): Promise<boolean> {
  const table = reportTable(await fetchProjectCards(project.id), copy.results)

  if (table.rows.length < REPORT_MIN_ROWS) {
    return false
  }

  await askHermesBeside(
    copy.results.reportAsk(project.name, copy.results.reportName(project.name), JSON.stringify(table, null, 1))
  )

  return true
}

/** Which of the plugins behind the results are on: only their pages are made. */
export interface ResultSources {
  board: boolean
  report: boolean
}

export async function saveToLibrary(
  project: StudioProject,
  copy: StudioCopy,
  sources: ResultSources,
  now = new Date()
): Promise<void> {
  const cards = await fetchProjectCards(project.id)
  const folder = await projectFolder(project)

  await library.createPage({
    icon: '🗂️',
    markdown: projectSummary(project, cards, copy, now),
    parentId: folder,
    title: copy.results.summary.title(project.name)
  })

  // Open to Brain, so it can write them without first asking to read them; each write still asks the owner.
  const page = async (on: boolean, title: string): Promise<LibraryPageRef | undefined> => {
    if (!on) {
      return undefined
    }

    const item = await library.createPage({ parentId: folder, title, visibility: 'open' })

    return { id: item.id, title: item.title || title }
  }

  const report = await page(sources.report, copy.results.reportPage(project.name))
  const board = await page(sources.board, copy.results.boardPage(project.name))

  if (report || board) {
    await askHermesBeside(copy.results.libraryAsk(project.name, { board, report }))
  }
}
