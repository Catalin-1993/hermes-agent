// The owner's Library, for a plugin that keeps its results there (Studio saves a project's report, board and
// summary into the project's folder). The SDK barrel re-exports it.
//
// Every write lands in the owner's own library (never Brain's notebook, whichever the Library page is showing)
// and tells the open Library views to refetch, the same as a write from the Library itself.

import { startHermesBeside } from '@/app/library/chat-bridge'
import {
  bumpLibraryRevision,
  createLibraryFolder,
  createLibraryPage,
  getLibraryItem,
  type LibraryItem,
  type LibraryVisibility,
  listLibrary
} from '@/app/library/data'

export type { LibraryItem, LibraryVisibility } from '@/app/library/data'

async function written(item: Promise<LibraryItem>): Promise<LibraryItem> {
  const done = await item
  bumpLibraryRevision()

  return done
}

export interface LibraryPageInput {
  icon?: string
  markdown?: string
  /** The folder it goes in; the top of the library when left out. */
  parentId?: string
  title: string
  /** What Brain may do with it (`open` lets Brain read and write it without asking first). */
  visibility?: LibraryVisibility
}

export const library = {
  /** A new folder, at the top of the library or inside `parentId`. */
  createFolder: (title: string, parentId?: string): Promise<LibraryItem> =>
    written(createLibraryFolder(title, parentId, 'user')),

  /** A new page; `markdown` is its whole text. */
  createPage: ({ icon, markdown, parentId, title, visibility }: LibraryPageInput): Promise<LibraryItem> =>
    written(createLibraryPage({ icon, markdown, parent_id: parentId, space: 'user', title, visibility })),

  /** One item as it is now; rejects when there is no such item. A trashed item has `trashed_at` set. */
  get: (id: string): Promise<LibraryItem> => getLibraryItem(id).then(answer => answer.item),

  /** What a folder of the owner's library holds, the most recently changed first. */
  list: (parentId: string): Promise<LibraryItem[]> =>
    listLibrary({ order: 'desc', parentId, sort: 'updated', space: 'user' }).then(answer => answer.items)
}

/** Hand Brain a task in the chat docked beside the page the owner is on (a fresh one when none is open), sent
 *  at once — the page stays in view while Brain works. Without a shell to dock into, it starts a new chat. */
export const askHermesBeside = (prompt: string): Promise<void> => startHermesBeside('', prompt)
