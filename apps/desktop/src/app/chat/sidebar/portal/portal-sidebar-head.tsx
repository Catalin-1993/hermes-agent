import { useStore } from '@nanostores/react'
import { type RefObject, useCallback, useEffect, useId, useRef, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Codicon } from '@/components/ui/codicon'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { KbdCombo } from '@/components/ui/kbd'
import { SearchField } from '@/components/ui/search-field'
import { Tip } from '@/components/ui/tooltip'
import { useI18n } from '@/i18n'
import { Search } from '@/lib/icons'
import { useStoreSelector } from '@/lib/use-session-slice'
import { cn } from '@/lib/utils'
import { $brainChatsByAgent } from '@/store/brain-chats'
import { recordIaAction } from '@/store/ia-metrics'
import { $bindings, bindingsFor } from '@/store/keybinds'
import { SESSION_SEARCH_FOCUS_EVENT } from '@/store/layout'
import { $portalSidebarStyle, isCondensedSidebarStyle } from '@/store/portal-sidebar-style'
import { $unreadFinishedSessionIds, markAllSessionsRead } from '@/store/session'
import { $unreadFinishedMarkers, ackAllSessionsRead } from '@/store/session-unread'

import { SIDEBAR_HEADER_NAV_BTN } from '../chrome'

import { PortalFilterItems, PortalFilterMenu, usePortalFilterCustomized } from './portal-filter-menu'

interface PortalSidebarSearch {
  open: boolean
  id: string
  inputRef: RefObject<HTMLInputElement | null>
  toggleRef: RefObject<HTMLButtonElement | null>
  reveal: () => void
  close: () => void
}

/** Search lives behind the header's button (16292:15507): the button, the session-search shortcut
 *  and the command palette all bring the field out with focus in it; putting it away ends the search
 *  so the list returns whole. */
export function usePortalSidebarSearch(setQuery: (query: string) => void): PortalSidebarSearch {
  const inputRef = useRef<HTMLInputElement>(null)
  const toggleRef = useRef<HTMLButtonElement>(null)
  const id = useId()
  const [open, setOpen] = useState(false)
  const [focusRequest, setFocusRequest] = useState(0)

  const reveal = useCallback(() => {
    setOpen(true)
    setFocusRequest(request => request + 1)
  }, [])

  useEffect(() => {
    if (focusRequest) {
      inputRef.current?.focus({ preventScroll: true })
      // In a list that scrolls as a whole (Brain's menu) the field may sit above the fold.
      inputRef.current?.scrollIntoView?.({ block: 'nearest' })
    }
  }, [focusRequest])

  useEffect(() => {
    window.addEventListener(SESSION_SEARCH_FOCUS_EVENT, reveal)

    return () => window.removeEventListener(SESSION_SEARCH_FOCUS_EVENT, reveal)
  }, [reveal])

  const close = () => {
    setOpen(false)
    setQuery('')
  }

  return { open, id, inputRef, toggleRef, reveal, close }
}

/** Slim and rows fold the filter into search: the header keeps only the search button, and the
 *  filter rides inside the field it brings out. A narrowed or reordered list keeps the filter in the
 *  header too, so the state that hides chats never hides itself. */
function useFilterInHeader(searchOpen: boolean): boolean {
  const condensed = isCondensedSidebarStyle(useStore($portalSidebarStyle))
  const customized = usePortalFilterCustomized()

  return !condensed || (customized && !searchOpen)
}

/** The chats column header (HADESK-265): "Chats" heading (brand lives in the Global Nav Sidebar),
 *  with filter & search controls at the end. Embedded in Brain's menu only the controls show. */
export function PortalSidebarHead({ embedded = false, search }: { embedded?: boolean; search: PortalSidebarSearch }) {
  const { t } = useI18n()
  const filterInHeader = useFilterInHeader(search.open)
  const hasUnread = useHasUnread()

  // Brain's menu gathers these controls into the "⋯" beside Chats (PortalSidebarMore); the field stays here.
  if (embedded) {
    return null
  }

  return (
    <div className="portal-sidebar-head" data-window-drag="">
      <div className="portal-sidebar-brand">
        <span className="portal-sidebar-wordmark">{t.simplifiedAgents.chats}</span>
      </div>
      <div
        className="flex shrink-0 items-center gap-1 [-webkit-app-region:no-drag]"
        data-slot="portal-sidebar-head-actions"
      >
        {hasUnread ? (
          <Tip label={t.sidebar.markAllRead}>
            <Button
              aria-label={t.sidebar.markAllRead}
              className="portal-sidebar-search-toggle"
              onClick={markEverythingRead}
              size="icon"
              variant="ghost"
            >
              <Codicon aria-hidden name="check-all" size="1rem" />
            </Button>
          </Tip>
        ) : null}
        {filterInHeader && <PortalFilterMenu />}
        <Tip label={t.sidebar.searchAria}>
          <Button
            aria-controls={search.open ? search.id : undefined}
            aria-expanded={search.open}
            aria-label={t.sidebar.searchAria}
            className="portal-sidebar-search-toggle"
            onClick={() => (search.open ? search.close() : search.reveal())}
            ref={search.toggleRef}
            size="icon"
            variant="ghost"
          >
            <Search aria-hidden />
          </Button>
        </Tip>
      </div>
    </div>
  )
}

function useHasUnread(): boolean {
  const hasUnreadFinished = useStoreSelector($unreadFinishedSessionIds, ids => ids.length > 0)
  const hasPersistedMarkers = useStoreSelector($unreadFinishedMarkers, markers =>
    Object.values(markers).some(ids => ids.length > 0)
  )

  return hasUnreadFinished || hasPersistedMarkers
}

function markEverythingRead() {
  markAllSessionsRead()
  ackAllSessionsRead({ includeUnloadedProfiles: true })
}

/** Brain (Pro Mode): the chat list's controls in one button at the end of the Chats header — search, filters, grouping
 *  by agent and mark all read — so the menu carries one quiet button, the Projects options' own three lines, instead of a row. A changed filter marks it. */
export function PortalSidebarMore({ search }: { search: PortalSidebarSearch }) {
  const { t } = useI18n()
  const s = t.sidebar
  const hasUnread = useHasUnread()
  const byAgent = useStore($brainChatsByAgent)
  const customized = usePortalFilterCustomized()
  // The closing menu hands focus back to its button; after Search it belongs in the field.
  const toField = useRef(false)

  return (
    <DropdownMenu>
      <Tip label={t.composer.moreOptions}>
        <DropdownMenuTrigger asChild>
          <Button
            aria-label={t.composer.moreOptions}
            className={cn(
              SIDEBAR_HEADER_NAV_BTN,
              'portal-sidebar-more aria-expanded:bg-(--ui-control-active-background) aria-expanded:text-foreground aria-expanded:opacity-100'
            )}
            data-active={customized ? 'true' : undefined}
            data-slot="portal-sidebar-more"
            onClick={event => event.stopPropagation()}
            ref={search.toggleRef}
            size="icon-xs"
            type="button"
            variant="ghost"
          >
            <Codicon aria-hidden name="list-filter" size="0.75rem" />
          </Button>
        </DropdownMenuTrigger>
      </Tip>
      <DropdownMenuContent
        align="end"
        className="min-w-48"
        onCloseAutoFocus={event => {
          if (toField.current) {
            toField.current = false
            event.preventDefault()
            search.inputRef.current?.focus({ preventScroll: true })
          }
        }}
      >
        <DropdownMenuItem
          onSelect={() => {
            if (search.open) {
              search.close()
            } else {
              toField.current = true
              search.reveal()
            }
          }}
        >
          <Search aria-hidden className="size-3.5" />
          {search.open ? s.clearSearch : s.searchAria}
        </DropdownMenuItem>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <Codicon aria-hidden name="list-filter" size="0.875rem" />
            {s.filter.filters}
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="min-w-52">
            <PortalFilterItems />
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuCheckboxItem checked={byAgent} onCheckedChange={on => $brainChatsByAgent.set(on)}>
          <Codicon aria-hidden name="robot" size="0.875rem" />
          {s.filter.groupByAgent}
        </DropdownMenuCheckboxItem>
        {hasUnread && (
          <DropdownMenuItem onSelect={markEverythingRead}>
            <Codicon aria-hidden name="check-all" size="0.875rem" />
            {s.markAllRead}
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

interface PortalSidebarSearchFieldProps {
  search: PortalSidebarSearch
  query: string
  pending: boolean
  onChange: (query: string) => void
}

/** The field the header's button brings out: New chat's row — its slot on the rim instead of the
 *  fill — the shortcut's keycaps at its end while it rests. Held in New chat's own place, so the
 *  sections under it never move when it comes out or goes away. Escape on an empty field puts it
 *  away, back on its button. */
export function PortalSidebarSearchField({ search, query, pending, onChange }: PortalSidebarSearchFieldProps) {
  const { t } = useI18n()
  const bindings = useStore($bindings)
  // The keycaps name the shortcut while the field rests; typing hands the end of the row to Clear.
  const shortcut = query ? undefined : bindingsFor('session.focusSearch', bindings)[0]
  const filterInField = isCondensedSidebarStyle(useStore($portalSidebarStyle))

  return (
    <div className="portal-sidebar-search-row" id={search.id}>
      <SearchField
        aria-label={t.sidebar.searchAria}
        containerClassName="portal-sidebar-search"
        escapeClears
        inputRef={search.inputRef}
        loading={pending}
        onChange={onChange}
        onClear={() => {
          onChange('')
          search.close()
          search.toggleRef.current?.focus()
        }}
        onFocus={() => recordIaAction('ia.search.opened')}
        onKeyDown={event => {
          if (event.key !== 'Escape') {
            return
          }

          event.preventDefault()
          event.stopPropagation()

          // One press, one thing: Escape clears the query first, the next puts the field away.
          if (query) {
            onChange('')
          } else {
            search.close()
            search.toggleRef.current?.focus()
          }
        }}
        placeholder={t.sidebar.searchPlaceholder}
        trailingAction={
          <>
            {shortcut && (
              <KbdCombo aria-hidden className="portal-kbd" combo={shortcut} data-slot="session-search-shortcut" />
            )}
            {filterInField && <PortalFilterMenu />}
          </>
        }
        value={query}
      />
    </div>
  )
}
