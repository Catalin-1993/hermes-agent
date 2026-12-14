import { useStore } from '@nanostores/react'
import { useEffect, useMemo, useRef, useState } from 'react'

import { hudTargetSessionId } from '@/app/hud/handoff'
import { toggleTerminalPane } from '@/app/right-sidebar/terminal/reveal-focus'
import { togglePaneReveal } from '@/components/pane-shell'
import { toggleLayoutEditMode } from '@/components/pane-shell/edit-mode'
import {
  $narrowViewport,
  $paneVisible,
  activateTreePane,
  closeTabPane,
  revealTreePane
} from '@/components/pane-shell/tree/store'
import { Button } from '@/components/ui/button'
import { Codicon } from '@/components/ui/codicon'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Tip } from '@/components/ui/tooltip'
import { useI18n } from '@/i18n'
import { canUseHud, toggleHud } from '@/store/hud'
import { $rightRailActiveTabId, setFileBrowserOpen } from '@/store/layout'
import { OVERVIEW_PANE_ID } from '@/store/overview-pane'
import { $visiblePreviewTabs, browserTabFor, openBrowserTab } from '@/store/preview'
import { PREVIEW_TILE_PREFIX } from '@/store/preview-explicit'
import { openReview } from '@/store/review'
import { $focusedWorkspaceCwd } from '@/store/session-states'

import { $widthClass } from './breakpoints'
import { prepareDeveloperToolPanel } from './developer-tool-panel'
export interface OverflowTabEntry {
  active: boolean
  closeable: boolean
  icon?: React.ReactNode
  id: string
  label: string
  onClose?: () => void
  onSelect: () => void
}

interface PortalTabOverflowChipProps {
  /** Chat tabs show a search field + Close all footer (Figma F1/G1); side panel tabs omit search (M3). */
  searchable?: boolean
  tabs: readonly OverflowTabEntry[]
  hiddenCount: number
  onCloseAll?: () => void
}

/** `+N ▾` overflow trigger and popover list matching Figma F1 / G1 / M3. */
export function PortalTabOverflowChip({
  hiddenCount,
  onCloseAll,
  searchable = false,
  tabs
}: PortalTabOverflowChipProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [highlight, setHighlight] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()

    return q ? tabs.filter(tab => tab.label.toLowerCase().includes(q)) : tabs
  }, [query, tabs])

  useEffect(() => {
    if (!open) {
      setQuery('')
      setHighlight(0)

      return
    }

    if (searchable) {
      window.setTimeout(() => inputRef.current?.focus(), 0)
    }
  }, [open, searchable])

  useEffect(() => {
    setHighlight(prev => (filtered.length === 0 ? 0 : Math.min(prev, filtered.length - 1)))
  }, [filtered.length])

  if (hiddenCount <= 0) {
    return null
  }

  const pick = (entry: OverflowTabEntry) => {
    entry.onSelect()
    setOpen(false)
  }

  return (
    <DropdownMenu onOpenChange={setOpen} open={open}>
      <DropdownMenuTrigger asChild>
        <button
          aria-expanded={open}
          aria-label={`${hiddenCount} more tabs`}
          className="portal-tab-overflow-chip [-webkit-app-region:no-drag]"
          data-open={open || undefined}
          data-slot="portal-tab-overflow-chip"
          onPointerDown={event => event.stopPropagation()}
          type="button"
        >
          <span>+{hiddenCount}</span>
          <Codicon name="chevron-down" size="0.6875rem" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="portal-tab-overflow-menu"
        onKeyDown={event => {
          if (event.key === 'ArrowDown') {
            event.preventDefault()
            setHighlight(prev => (filtered.length ? (prev + 1) % filtered.length : 0))
          } else if (event.key === 'ArrowUp') {
            event.preventDefault()
            setHighlight(prev => (filtered.length ? (prev - 1 + filtered.length) % filtered.length : 0))
          } else if (event.key === 'Enter' && filtered[highlight]) {
            event.preventDefault()
            pick(filtered[highlight])
          } else if (event.key === 'Escape') {
            setOpen(false)
          }
        }}
        sideOffset={6}
      >
        {searchable && (
          <div className="portal-tab-overflow-search">
            <Codicon name="search" size="0.75rem" />
            <input
              aria-label={`Search ${tabs.length} tabs`}
              onChange={event => setQuery(event.target.value)}
              onKeyDown={event => event.stopPropagation()}
              placeholder={`Search ${tabs.length} tabs`}
              ref={inputRef}
              type="text"
              value={query}
            />
          </div>
        )}
        <div className="portal-tab-overflow-list" role="listbox">
          {filtered.map((entry, idx) => (
            <div
              aria-selected={entry.active}
              className="portal-tab-overflow-row"
              data-active={entry.active || undefined}
              data-highlighted={idx === highlight || undefined}
              key={entry.id}
              onClick={() => pick(entry)}
              onMouseEnter={() => setHighlight(idx)}
              role="option"
            >
              {searchable ? (
                <span className="portal-tab-overflow-dot" data-current={entry.active || undefined} />
              ) : (
                entry.icon && <span className="portal-tab-overflow-icon">{entry.icon}</span>
              )}
              <span className="portal-tab-overflow-name">{entry.label}</span>
              <span className="portal-tab-overflow-actions">
                <span aria-hidden className="portal-tab-overflow-enter">
                  ↵
                </span>
                {entry.closeable && entry.onClose && (
                  <button
                    aria-label={`Close ${entry.label}`}
                    className="portal-tab-overflow-close"
                    onClick={event => {
                      event.stopPropagation()
                      entry.onClose?.()
                    }}
                    type="button"
                  >
                    <Codicon name="close" size="0.6875rem" />
                  </button>
                )}
              </span>
            </div>
          ))}
        </div>
        {searchable && onCloseAll && (
          <>
            <div className="portal-tab-overflow-divider" />
            <button
              className="portal-tab-overflow-close-all"
              onClick={() => {
                onCloseAll()
                setOpen(false)
              }}
              type="button"
            >
              Close all
            </button>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

// Below wide a tool is a sheet, which only the reveal event opens.
function showSheet(paneId: string) {
  if ($narrowViewport.get()) {
    togglePaneReveal(paneId, 'open')
  }
}

/** Engineer-mode `+` button at the far right of the side panel tab row (Figma J4: "Open in this panel"). */
export function PortalPanelAddToolMenu({
  groupId,
  shownPanes = []
}: {
  /** The panel zone the menu stands in; absent in the chat header, where the panel is closed. */
  groupId?: string
  shownPanes?: readonly string[]
}) {
  const { t } = useI18n()
  const compact = useStore($widthClass) === 'compact'
  const hud = canUseHud()
  const closeable = shownPanes.filter(id => id !== OVERVIEW_PANE_ID)
  const filesOpen = useStore($paneVisible('files'))
  const reviewOpen = useStore($paneVisible('review'))
  const terminalOpen = useStore($paneVisible('terminal'))
  const previewTabs = useStore($visiblePreviewTabs)
  const activeTabId = useStore($rightRailActiveTabId)
  const browserTab = browserTabFor(previewTabs, activeTabId)
  const browserPaneId = browserTab ? `${PREVIEW_TILE_PREFIX}:${browserTab.id}` : null
  const browserOpen = useStore($paneVisible(browserPaneId ?? ''))

  const openOrFocus = (paneId: string, alreadyOpen: boolean, openFn: () => void) => {
    if (alreadyOpen && groupId) {
      activateTreePane(groupId, paneId)
    } else {
      if (!alreadyOpen) {
        openFn()
      }

      prepareDeveloperToolPanel(paneId)
      revealTreePane(paneId)
    }

    showSheet(paneId)
  }

  const tools = [
    {
      icon: 'files',
      id: 'files',
      label: t.sidebar.files,
      open: filesOpen,
      onSelect: () => openOrFocus('files', filesOpen, () => setFileBrowserOpen(true))
    },
    {
      icon: 'globe',
      id: 'browser',
      label: 'Browser',
      open: browserOpen,
      onSelect: () => {
        if (groupId && browserPaneId && browserOpen) {
          activateTreePane(groupId, browserPaneId)
          showSheet(browserPaneId)

          return
        }

        openBrowserTab()
        const latest = browserTabFor($visiblePreviewTabs.get(), $rightRailActiveTabId.get())

        if (latest) {
          const paneId = `${PREVIEW_TILE_PREFIX}:${latest.id}`
          prepareDeveloperToolPanel(paneId)
          revealTreePane(paneId)
          showSheet(paneId)
        }
      }
    },
    {
      icon: 'terminal',
      id: 'terminal',
      label: t.sidebar.terminal,
      open: terminalOpen,
      onSelect: () => openOrFocus('terminal', terminalOpen, () => toggleTerminalPane())
    },
    {
      icon: 'git-compare',
      id: 'review',
      label: t.sidebar.review,
      open: reviewOpen,
      onSelect: () => openOrFocus('review', reviewOpen, () => openReview($focusedWorkspaceCwd.get() ?? undefined))
    }
  ]

  return (
    <DropdownMenu>
      <Tip label="Open in this panel" placement="toolbar">
        <DropdownMenuTrigger asChild>
          <Button
            aria-label="Open in this panel"
            className="portal-panel-add-tool portal-chrome-button [-webkit-app-region:no-drag]"
            data-slot="portal-panel-add-tool"
            onPointerDown={event => event.stopPropagation()}
            size="icon-titlebar"
            type="button"
            variant="ghost"
          >
            <Codicon name="add" size="1rem" />
          </Button>
        </DropdownMenuTrigger>
      </Tip>
      <DropdownMenuContent align="end" className="portal-panel-add-menu" sideOffset={6}>
        <DropdownMenuLabel className="normal-case tracking-normal">Open in this panel</DropdownMenuLabel>
        {tools.map(tool => (
          <DropdownMenuItem key={tool.id} onSelect={tool.onSelect}>
            <Codicon name={tool.icon} size="0.875rem" />
            <span className="flex-1">{tool.label}</span>
            {tool.open && <Codicon className="text-(--portal-text-brand)" name="check" size="0.8125rem" />}
          </DropdownMenuItem>
        ))}
        {(closeable.length > 0 || !compact || hud) && <DropdownMenuSeparator />}
        {closeable.length > 0 && (
          <DropdownMenuItem onSelect={() => closeable.forEach(id => closeTabPane(id))}>
            <Codicon name="close-all" size="0.875rem" />
            <span>Close tool tabs</span>
          </DropdownMenuItem>
        )}
        {!compact && (
          <DropdownMenuItem onSelect={() => toggleLayoutEditMode()}>
            <Codicon name="layout" size="0.875rem" />
            <span>{t.titlebar.layoutEditor}</span>
          </DropdownMenuItem>
        )}
        {hud && (
          <DropdownMenuItem onSelect={() => toggleHud(hudTargetSessionId())}>
            <Codicon name="comment-discussion" size="0.875rem" />
            <span>{t.titlebar.enterHud}</span>
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
