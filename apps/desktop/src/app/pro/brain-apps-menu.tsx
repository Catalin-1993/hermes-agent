/**
 * Brain (Pro Mode): the Apps menu — every installed plugin page as a tile, on a sheet framed in the left menu's paint. The app
 * goes out of focus around it (pro-surfaces.css). A search on top, the apps last used above the line, all of them under it.
 */

import './brain-apps.css'

import { useStore } from '@nanostores/react'
import { type KeyboardEvent, useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'

import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { SearchField } from '@/components/ui/search-field'
import { useI18n } from '@/i18n'
import { useRootAttribute } from '@/lib/root-attribute'
import { $brainAppsOpener, $recentApps, noteAppOpened, RECENT_APPS_LIMIT } from '@/store/brain-apps'

import { appTone, matchApps, type PluginPage, tileBeside, useBrainApps } from './brain-apps'
import { SolidGlyph } from './solid-glyph'

const ARROWS = new Set(['ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowUp'])

const shut = () => $brainAppsOpener.set(null)

interface BrainAppsMenuProps {
  onNavigate: (app: PluginPage) => void
}

export function BrainAppsMenu({ onNavigate }: BrainAppsMenuProps) {
  const apps = useBrainApps()
  const { pathname } = useLocation()
  const open = useStore($brainAppsOpener) !== null
  // A page opened any other way (the command palette, a link) is an app used as well.
  const onScreen = apps.find(app => pathname === app.route || pathname.startsWith(`${app.route}/`))?.id
  const opener = useRef<HTMLElement | null>(null)

  useRootAttribute('data-brain-backdrop', open)

  useEffect(() => {
    if (onScreen) {
      noteAppOpened(onScreen)
    }
  }, [onScreen])

  return (
    <Dialog onOpenChange={next => !next && shut()} open={open}>
      <DialogContent
        aria-describedby={undefined}
        blurBackdrop={false}
        bodyClassName="brain-apps-sheet flex flex-col gap-0 overflow-hidden p-0"
        className="brain-apps"
        onCloseAutoFocus={event => {
          event.preventDefault()
          opener.current?.focus({ preventScroll: true })
        }}
        onOpenAutoFocus={() => {
          opener.current = $brainAppsOpener.get()
        }}
        overlayClassName="brain-apps-veil"
        showCloseButton={false}
      >
        <AppsPanel
          apps={apps}
          onOpen={app => {
            // The page takes the focus with it: the button is on the chat being left.
            opener.current = null
            shut()
            onNavigate(app)
          }}
        />
      </DialogContent>
    </Dialog>
  )
}

interface AppsPanelProps {
  apps: PluginPage[]
  onOpen: (app: PluginPage) => void
}

function AppsPanel({ apps, onOpen }: AppsPanelProps) {
  const copy = useI18n().t.appsMenu
  const recentIds = useStore($recentApps)
  const [query, setQuery] = useState('')
  const field = useRef<HTMLInputElement>(null)
  const grids = useRef<HTMLDivElement>(null)
  const searching = query.trim() !== ''
  const matches = searching ? matchApps(apps, query) : apps

  const recent = searching
    ? []
    : recentIds.flatMap(id => apps.find(app => app.id === id) ?? []).slice(0, RECENT_APPS_LIMIT)

  const tiles = () => [...(grids.current?.querySelectorAll<HTMLElement>('.brain-app') ?? [])]

  const onFieldKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) {
      return
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault()
      tiles()[0]?.focus()
    } else if (event.key === 'Enter' && searching && matches.length > 0) {
      event.preventDefault()
      onOpen(matches[0])
    }
  }

  const onGridKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const all = tiles()
    const from = all.indexOf(document.activeElement as HTMLElement)

    if (from < 0 || event.metaKey || event.ctrlKey || event.altKey) {
      return
    }

    if (ARROWS.has(event.key)) {
      event.preventDefault()

      const boxes = all.map(tile => tile.getBoundingClientRect())
      const next = tileBeside(boxes, from, event.key, getComputedStyle(event.currentTarget).direction === 'rtl')

      ;(all[next] ?? field.current)?.focus()
    } else if (event.key.length === 1 && event.key !== ' ') {
      // The letter itself lands in the search, which has the focus by the time it is typed.
      field.current?.focus()
    }
  }

  return (
    <>
      <DialogTitle className="sr-only">{copy.title}</DialogTitle>
      <SearchField
        aria-label={copy.search}
        containerClassName="brain-apps-search"
        inputRef={field}
        onChange={setQuery}
        onKeyDown={onFieldKeyDown}
        placeholder={copy.search}
        value={query}
        variant="box"
      />
      <div className="brain-apps-grids" onKeyDown={onGridKeyDown} ref={grids}>
        {recent.length > 0 && (
          <>
            <AppGrid apps={recent} label={copy.recent} onOpen={onOpen} />
            <div className="brain-apps-line" role="separator" />
          </>
        )}
        {matches.length > 0 ? (
          <AppGrid apps={matches} label={copy.all} onOpen={onOpen} />
        ) : (
          <p className="brain-apps-none" role="status">
            {searching ? copy.noMatch(query.trim()) : copy.none}
          </p>
        )}
      </div>
    </>
  )
}

interface AppGridProps extends AppsPanelProps {
  label: string
}

function AppGrid({ apps, label, onOpen }: AppGridProps) {
  return (
    <ul aria-label={label} className="brain-apps-grid">
      {apps.map(app => (
        <li key={app.id}>
          <button className="brain-app" data-tone={appTone(app.id)} onClick={() => onOpen(app)} type="button">
            <span aria-hidden className="brain-app-icon">
              <SolidGlyph name={app.codicon} />
            </span>
            <span className="brain-app-name">{app.label}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}
