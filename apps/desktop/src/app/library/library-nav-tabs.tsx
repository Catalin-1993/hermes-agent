import './library-portal-header.css'

import type * as React from 'react'

import { Codicon } from '@/components/ui/codicon'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { useI18n } from '@/i18n'
import { cn } from '@/lib/utils'
import { usePortalShell } from '@/store/shell-variant'

import { deleteSavedSearch, type LibrarySavedSearch } from './data'
import type { LibrarySection } from './library-browser'
import { $activeSavedSearch, refreshSavedSearches } from './organize'

export type Section = 'chats' | 'generated' | LibrarySection

type TabEntry = 'memory' | Section

// Views read as a row under the title: the everyday few, then the rest behind "N more…" (a
// kind of item is also a filter, in Sort & filter). All is where the Library opens; the agent's memory is a
// view of All (the toolbar's Memory button), not a section of its own.
export const TABS: readonly Section[] = ['all', 'recents', 'favorites', 'chats']
export const MORE_TABS: readonly Section[] = ['pages', 'images', 'files', 'generated', 'trash']
export const SECTIONS: readonly Section[] = [...TABS, ...MORE_TABS]

// Classic's pills. The community interface draws the same views as its page tab bar instead (the `portal-page-tabs`
// rules, with the Library's own header around them in library-portal-header.css).
const TAB =
  'flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-2.5 text-[0.8125rem] text-(--ui-text-secondary) transition-colors hover:bg-(--ui-row-hover-background) hover:text-(--ui-text-primary)'

const TAB_ACTIVE = 'bg-(--ui-row-active-background) font-medium text-(--ui-text-primary)'

const SECTION_ICON: Record<Section, string> = {
  all: 'library',
  chats: 'comment-discussion',
  favorites: 'star-empty',
  files: 'file',
  generated: 'output',
  images: 'file-media',
  pages: 'note',
  recents: 'history',
  trash: 'trash'
}

interface LibraryNavTabsProps {
  activeSaved: LibrarySavedSearch | undefined
  /** Drag-and-drop handlers for the tabs that take dragged items. */
  dropProps: (section: Section) => React.HTMLAttributes<HTMLButtonElement>
  /** Leave a saved search (or the memory view) for a section. */
  onGo: (section: Section) => void
  /** The Memory tab: All as the agent's memory instead of the items. */
  memoryOn: boolean
  onMemory: () => void
  onOpenSaved: (id: string) => void
  savedSearches: readonly LibrarySavedSearch[]
  section: Section
  /** Brain's notebook has no chats or generated files of its own. */
  notebook: boolean
}

/** The Library's views as tabs under the title, the rest behind "N more…", and the saved searches. */
export function LibraryNavTabs({
  activeSaved,
  dropProps,
  memoryOn,
  notebook,
  onGo,
  onMemory,
  onOpenSaved,
  savedSearches,
  section
}: LibraryNavTabsProps) {
  const { t } = useI18n()
  const copy = t.library
  const portal = usePortalShell()

  const mainTabs = notebook ? TABS.filter(entry => entry !== 'chats') : TABS
  const moreTabs = notebook ? MORE_TABS.filter(entry => entry === 'trash') : MORE_TABS
  const moreActive = moreTabs.includes(section) || Boolean(activeSaved)
  const showing = (entry: Section) => section === entry && !activeSaved && !memoryOn

  // Memory sits after Favorites, as one more view of its own: the agent's page.
  const entries = mainTabs.flatMap((entry): TabEntry[] => (entry === 'favorites' ? [entry, 'memory'] : [entry]))

  const tab = (entry: TabEntry) => {
    const memory = entry === 'memory'
    const selected = memory ? memoryOn : showing(entry)
    const label = memory ? copy.view.memory : copy.nav[entry]
    const go = memory ? onMemory : () => onGo(entry)
    const drops = memory ? {} : dropProps(entry)

    return portal ? (
      <button
        aria-selected={selected}
        data-library-nav={entry}
        key={entry}
        onClick={go}
        role="tab"
        tabIndex={selected ? 0 : -1}
        type="button"
        {...drops}
      >
        <span className="portal-page-tab-content">
          <span className="portal-page-tab-label">{label}</span>
        </span>
      </button>
    ) : (
      <button
        aria-current={selected ? 'page' : undefined}
        className={cn(TAB, selected && TAB_ACTIVE)}
        data-library-nav={entry}
        key={entry}
        onClick={go}
        type="button"
        {...drops}
      >
        <Codicon className="opacity-80" name={memory ? 'graph-scatter' : SECTION_ICON[entry]} size="0.875rem" />
        {label}
      </button>
    )
  }

  const moreLabel = activeSaved ? (
    <>
      {!portal && <Codicon className="opacity-80" name="search" size="0.875rem" />}
      {activeSaved.title}
    </>
  ) : moreActive ? (
    <>
      {!portal && <Codicon className="opacity-80" name={SECTION_ICON[section]} size="0.875rem" />}
      {copy.nav[section]}
    </>
  ) : (
    copy.moreViews(moreTabs.length)
  )

  const more = (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          className={portal ? 'portal-page-tabs-more' : cn(TAB, moreActive && TAB_ACTIVE)}
          data-active={portal && moreActive ? '' : undefined}
          data-library-nav="more"
          type="button"
        >
          {moreLabel}
          <Codicon className="opacity-60" name="chevron-down" size="0.625rem" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-44">
        {moreTabs.map(entry => (
          <DropdownMenuItem key={entry} onSelect={() => onGo(entry)}>
            <Codicon name={SECTION_ICON[entry]} size="0.875rem" />
            <span className="flex-1">{copy.nav[entry]}</span>
            {showing(entry) && <Codicon className="text-(--ui-accent)" name="check" size="0.8125rem" />}
          </DropdownMenuItem>
        ))}
        {savedSearches.length > 0 && <DropdownMenuSeparator />}
        {savedSearches.map(search => (
          <DropdownMenuItem className="group/saved" key={search.id} onSelect={() => onOpenSaved(search.id)}>
            <Codicon name="search" size="0.875rem" />
            <span className="flex-1 truncate">{search.title}</span>
            <button
              aria-label={copy.organize.removeSearch}
              className="grid size-5 cursor-pointer place-items-center rounded text-(--ui-text-tertiary) opacity-0 hover:text-(--ui-text-primary) group-hover/saved:opacity-100"
              onClick={event => {
                event.preventDefault()
                event.stopPropagation()

                if (activeSaved?.id === search.id) {
                  $activeSavedSearch.set(null)
                }

                void deleteSavedSearch(search.id).then(refreshSavedSearches)
              }}
              onPointerDown={event => event.stopPropagation()}
              type="button"
            >
              <Codicon name="close" size="0.6875rem" />
            </button>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )

  return (
    <nav
      aria-label={copy.title}
      className={portal ? 'portal-page-tabs' : 'flex min-w-0 items-center gap-1 overflow-x-auto'}
      data-library-tabs=""
    >
      {portal ? (
        <div aria-label={copy.title} className="portal-page-tabs-list" role="tablist">
          {entries.map(tab)}
        </div>
      ) : (
        entries.map(tab)
      )}
      {more}
    </nav>
  )
}
