import './library.css'

import { useStore } from '@nanostores/react'
import type * as React from 'react'
import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'

import { Button } from '@/components/ui/button'
import { Codicon } from '@/components/ui/codicon'
import { Loader } from '@/components/ui/loader'
import { useI18n } from '@/i18n'
import { cn } from '@/lib/utils'
import { notifyError } from '@/store/notifications'

import { firstLine, startHermesBeside } from './chat-bridge'
import { ChatsView } from './chats-view'
import { type CreateRequest, CreateWithHermesButton, CreateWithHermesDialog } from './create-with-hermes'
import {
  $libraryRevision,
  $librarySpace,
  bumpLibraryRevision,
  createLibraryPage,
  importLibraryFile,
  type LibraryItem,
  moveLibraryItems,
  updateLibraryItem
} from './data'
import { starterDeck } from './deck'
import { LibraryMemory } from './home'
import { LibraryBrowser, LibraryHeader } from './library-browser'
import { carries, dragIds, LIBRARY_DND } from './library-dnd'
import { LibraryItemView } from './library-item'
import { LibraryNavTabs, type Section, SECTIONS } from './library-nav-tabs'
import { $libraryViewPrefs } from './library-prefs'
import { LibraryTabs, openLibraryTab } from './library-tabs'
import { LibraryMemoryContext, MemoryViewToggle, ViewToggle } from './library-tools'
import { $activeSavedSearch, $savedSearches, refreshLibraryTags, refreshSavedSearches } from './organize'
import { OrganizeDialogs } from './organize-ui'
import { LIBRARY_TEMPLATES, type LibraryTemplateId } from './templates'
import { LibraryUploadPanel } from './upload-panel'

// What sessions produced (images, files, links) — the former Artifacts page, now a Library section.
const ArtifactsView = lazy(async () => ({ default: (await import('../artifacts')).ArtifactsView }))

// Two tabs take dragged items: All moves them to the top level, Favorites stars them.
const TAB_DROPS: Partial<Record<Section, (ids: string[]) => Promise<unknown>>> = {
  all: ids => moveLibraryItems(ids, null),
  favorites: ids => Promise.all(ids.map(id => updateLibraryItem(id, { favorite: true })))
}

interface LibraryTarget {
  /** The folder browsed in All (`null` = the root). */
  folder?: null | string
  item?: null | string
  section?: Section
}

interface LibraryNav {
  folder: null | string
  item: null | string
  open: (next: LibraryTarget) => void
  section: Section
}

const isSection = (value: null | string): value is Section =>
  value !== null && (SECTIONS as readonly string[]).includes(value)

/** Section, folder and open item: in the URL on the routed page (back / forward walk them), in local
 *  state in a split tile (which does not own the window's URL). */
function useLibraryNav(routed: boolean): LibraryNav {
  const [params, setParams] = useSearchParams()

  const [local, setLocal] = useState<{ folder: null | string; item: null | string; section: Section }>({
    folder: null,
    item: null,
    section: 'all'
  })

  const section = routed
    ? isSection(params.get('section'))
      ? (params.get('section') as Section)
      : 'all'
    : local.section

  const folder = routed ? params.get('folder') : local.folder
  const item = routed ? params.get('item') : local.item

  const open = useCallback(
    (next: LibraryTarget) => {
      const nextSection = next.section ?? section
      // A section change leaves the folder; staying in All keeps it unless one is given.
      const nextFolder = next.folder !== undefined ? next.folder : nextSection === section ? folder : null

      const target = {
        folder: nextSection === 'all' ? nextFolder : null,
        item: next.item ?? null,
        section: nextSection
      }

      if (!routed) {
        setLocal(target)

        return
      }

      const search = new URLSearchParams()

      if (target.section !== 'all') {
        search.set('section', target.section)
      }

      if (target.folder) {
        search.set('folder', target.folder)
      }

      if (target.item) {
        search.set('item', target.item)
      }

      setParams(search)
    },
    [folder, routed, section, setParams]
  )

  // The other library has other folders and items: switching starts again from its root.
  useEffect(() => $librarySpace.listen(() => open({ folder: null, item: null, section: 'all' })), [open])

  return { folder, item, open, section }
}

interface LibraryViewProps extends React.ComponentProps<'section'> {
  /** False inside a split tile: navigation stays local instead of writing the window URL. */
  routed?: boolean
  setStatusbarItemGroup?: unknown
}

/** The Library: folders, Notion-style pages and saved files — its views as tabs under the title, the
 *  page editor, and the uploads in flight. */
export function LibraryView({
  className,
  routed = true,
  setStatusbarItemGroup: _statusbar,
  ...props
}: LibraryViewProps) {
  const { t } = useI18n()
  const copy = t.library
  const nav = useLibraryNav(routed)
  const revision = useStore($libraryRevision)
  const space = useStore($librarySpace)
  const savedSearches = useStore($savedSearches)
  const activeSavedId = useStore($activeSavedSearch)
  const activeSaved = savedSearches.find(search => search.id === activeSavedId)

  // Tags and saved searches are backend truth: looked up again whenever the Library changes.
  useEffect(() => {
    void refreshLibraryTags()
    void refreshSavedSearches()
  }, [revision])

  // The memory view is a look at All's root, held by this view alone.
  const [memoryOn, setMemoryOn] = useState(false)

  /** Leave a saved search (or the memory view) for a section or folder. */
  const go = (target: Parameters<typeof nav.open>[0]) => {
    $activeSavedSearch.set(null)
    setMemoryOn(false)
    nav.open(target)
  }

  // Every item opened gets a tab.
  useEffect(() => {
    if (nav.item) {
      openLibraryTab(nav.item)
    }
  }, [nav.item])

  const openItem = (item: LibraryItem) => nav.open({ item: item.id })

  const createPage = async (templateId: LibraryTemplateId, parentId: null | string = null) => {
    const template = LIBRARY_TEMPLATES.find(entry => entry.id === templateId) ?? LIBRARY_TEMPLATES[0]

    try {
      const page = await createLibraryPage({
        icon: template.emoji,
        markdown: template.markdown(),
        parent_id: parentId || undefined,
        title: templateId === 'blank' ? '' : copy.templates[templateId]
      })

      bumpLibraryRevision()
      nav.open({ item: page.id })
    } catch (error) {
      notifyError(error, copy.errors.save)
    }
  }

  // A new table is an empty CSV — header row and three rows to type into — opened straight in the sheet editor.
  const createTable = async (parentId: null | string = null) => {
    try {
      const file = new File([',,\n,,\n,,\n,,\n'], `${copy.untitledTable}.csv`, { type: 'text/csv' })
      const saved = await importLibraryFile(file, parentId || undefined)

      bumpLibraryRevision()
      nav.open({ item: saved.id })
    } catch (error) {
      notifyError(error, copy.errors.save)
    }
  }

  const createDeck = async (parentId: null | string = null) => {
    try {
      const title = copy.deck.untitled

      const page = await createLibraryPage({
        icon: '🎞️',
        markdown: starterDeck(title, copy.deck.starter),
        parent_id: parentId || undefined,
        title
      })

      bumpLibraryRevision()
      nav.open({ item: page.id })
    } catch (error) {
      notifyError(error, copy.errors.save)
    }
  }

  // "Create with Hermes": the page is made first (open to Hermes — it still asks before every write)
  // and opened, then Hermes is handed the request in a chat beside it.
  const [creatingIn, setCreatingIn] = useState<null | { parentId: null | string }>(null)
  const [dropNav, setDropNav] = useState<null | Section>(null)

  const createWithHermes = async ({ kind, text }: CreateRequest) => {
    try {
      const page = await createLibraryPage({
        parent_id: creatingIn?.parentId || undefined,
        title: firstLine(text) ?? '',
        visibility: 'open'
      })

      bumpLibraryRevision()
      setCreatingIn(null)
      nav.open({ item: page.id })

      const ask = [text, copy.create.kindHints[kind], copy.create.instruction(page.title || copy.untitled, page.id)]

      await startHermesBeside(page.id, ask.filter(Boolean).join('\n\n'))
    } catch (error) {
      notifyError(error, copy.errors.save)
    }
  }

  const tabDrop = (section: Section) => {
    const drop = TAB_DROPS[section]

    if (!drop) {
      return {}
    }

    return {
      'data-drop-target': dropNav === section || undefined,
      onDragLeave: () => setDropNav(value => (value === section ? null : value)),
      onDragOver: (event: React.DragEvent) => {
        if (carries(event, LIBRARY_DND)) {
          event.preventDefault()
          setDropNav(section)
        }
      },
      onDrop: (event: React.DragEvent) => {
        event.preventDefault()
        setDropNav(null)

        const ids = dragIds(event)

        if (ids.length) {
          drop(ids).then(bumpLibraryRevision, error => notifyError(error, copy.errors.save))
        }
      }
    }
  }

  const tabs = (
    <LibraryNavTabs
      activeSaved={activeSaved}
      dropProps={tabDrop}
      notebook={space === 'agent'}
      onGo={section => go({ folder: null, section })}
      onOpenSaved={id => {
        nav.open({ folder: null, item: null, section: 'all' })
        $activeSavedSearch.set(id)
      }}
      savedSearches={savedSearches}
      section={nav.section}
    />
  )

  // Leaving All's root (another section, a folder, a saved search, an opened item) shows the items again,
  // and they are what comes back after.
  const viewPrefs = useStore($libraryViewPrefs)
  const atAllRoot = nav.section === 'all' && !nav.folder && !activeSavedId && !nav.item
  const memoryView = memoryOn && atAllRoot

  useEffect(() => {
    if (memoryOn && !atAllRoot) {
      setMemoryOn(false)
    }
  }, [atAllRoot, memoryOn])

  const memoryContext = useMemo(() => ({ on: memoryView, set: setMemoryOn }), [memoryView])

  const newPage = (
    <Button onClick={() => void createPage('blank')} size="sm">
      <Codicon name="add" size="0.8125rem" />
      {copy.newPage}
    </Button>
  )

  return (
    <LibraryMemoryContext.Provider value={memoryContext}>
      <section
        className={cn('library relative flex h-full min-h-0 min-w-0 flex-col', className)}
        data-slot="library"
        {...props}
      >
        <LibraryTabs activeId={nav.item} onActivate={id => nav.open({ item: id })} />
        {nav.item ? (
          <LibraryItemView
            itemId={nav.item}
            onBack={() => nav.open({ item: null })}
            onNavigate={folderId => go({ folder: folderId, item: null, section: 'all' })}
            onOpenItem={id => nav.open({ item: id })}
          />
        ) : memoryView ? (
          <LibraryMemory
            actions={newPage}
            tabs={tabs}
            tools={
              <>
                <MemoryViewToggle />
                <ViewToggle view={viewPrefs.view} />
              </>
            }
          />
        ) : nav.section === 'chats' ? (
          <ChatsView
            actions={<CreateWithHermesButton onClick={() => setCreatingIn({ parentId: null })} />}
            onCreateWithHermes={() => setCreatingIn({ parentId: null })}
            onOpen={openItem}
            tabs={tabs}
          />
        ) : nav.section === 'generated' ? (
          <>
            <LibraryHeader actions={newPage} tabs={tabs} />
            <div className="min-h-0 flex-1">
              <Suspense
                fallback={
                  <div className="grid h-full place-items-center">
                    <Loader />
                  </div>
                }
              >
                <ArtifactsView />
              </Suspense>
            </div>
          </>
        ) : (
          <LibraryBrowser
            folderId={nav.section === 'all' ? nav.folder : null}
            onCreateDeck={parentId => void createDeck(parentId)}
            onCreatePage={(id, parentId) => void createPage(id, parentId)}
            onCreateTable={parentId => void createTable(parentId)}
            onCreateWithHermes={parentId => setCreatingIn({ parentId })}
            onOpen={openItem}
            onOpenFolder={folderId => go({ folder: folderId, item: null, section: 'all' })}
            section={nav.section}
            tabs={tabs}
          />
        )}
        <LibraryUploadPanel />
        <OrganizeDialogs />
        <CreateWithHermesDialog
          onCreate={createWithHermes}
          onOpenChange={open => !open && setCreatingIn(null)}
          open={creatingIn !== null}
        />
      </section>
    </LibraryMemoryContext.Provider>
  )
}
