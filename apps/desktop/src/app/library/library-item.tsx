import { useStore } from '@nanostores/react'
import { lazy, type ReactNode, Suspense, useCallback, useContext, useEffect, useRef, useState } from 'react'

import { WorkspacePageHeaderControl, WorkspacePageHeaderHostContext } from '@/app/contrib/workspace-page-header'
import { Button } from '@/components/ui/button'
import { Codicon } from '@/components/ui/codicon'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Loader } from '@/components/ui/loader'
import { Tip } from '@/components/ui/tooltip'
import { useI18n } from '@/i18n'
import { copyTextToClipboard, isDesktopFsRemoteMode } from '@/lib/desktop-fs'
import { openExternalLink } from '@/lib/external-link'
import { relativeTime } from '@/lib/time'
import { cn } from '@/lib/utils'
import { copyFilePath, downloadRemoteFile, revealFile } from '@/store/file-actions'
import { $librarySnapshot } from '@/store/library-snapshot'
import { notify, notifyError } from '@/store/notifications'

import { AccessMenu } from './access-menu'
import { openHermesBeside } from './chat-bridge'
import {
  $libraryRevision,
  bumpLibraryRevision,
  copyLibraryItems,
  getLibraryItem,
  type LibraryItem,
  type LibraryPatch,
  listLibraryVersions,
  restoreLibraryVersion,
  trashLibraryItem,
  updateLibraryItem
} from './data'
import { changedSlides, isDeck } from './deck'
import { DeckEditor } from './deck-editor'
import { ExportSubmenu } from './export-menu'
import { LibraryFileView } from './file-view'
import { $pageLayoutPrefs, setPageLayoutPrefs } from './library-prefs'
import { merge3 } from './merge3'
import { MoveDialog } from './move-dialog'
import { $organizeDialog } from './organize'
import { TagSubmenu } from './organize-ui'
import type { PageEditorChange } from './page-editor'
import { PageCoverBand, PageHeadLook } from './page-look'
import { PageRail } from './page-rail'
import { PageStart } from './page-start'
import { rasterizeElement } from './rasterize'
import { NotebookBadge } from './space-switch'
import { clearLibraryView, setLibraryView } from './view-context'
import { type AgentEdit, AgentEditNote, HermesButton } from './with-hermes'

// The block editor (ProseMirror + menus) is its own chunk: the Library list never pays for it.
const PageEditor = lazy(() => import('./page-editor'))

const SAVE_DEBOUNCE_MS = 700

// Each open item as the server last had it: what an edit made here was made from, and so what to merge
// back from when Hermes changed it meanwhile.
const known = new Map<string, LibraryItem>()

type SaveState = 'error' | 'idle' | 'saved' | 'saving'

interface LibraryItemViewProps {
  itemId: string
  onBack: () => void
  /** Open a folder from the breadcrumb (`null` = the Library's root). */
  onNavigate: (folderId: null | string) => void
  /** Open another item: a parent page from the breadcrumb, a sub-page from its block. */
  onOpenItem: (id: string) => void
}

/** Words in a page's Markdown: runs of letters or digits, whatever the script. */
const countWords = (markdown: string) => markdown.match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu)?.length ?? 0

/** One opened item: a page in the block editor, or a saved file shown as itself, under the path to
 *  it. Edits save on their own a moment after typing stops, and again when the view closes. */
export function LibraryItemView({ itemId, onBack, onNavigate, onOpenItem }: LibraryItemViewProps) {
  const { t } = useI18n()
  const copy = t.library
  const [item, setItem] = useState<LibraryItem | null>(null)
  const [moving, setMoving] = useState(false)
  const [failed, setFailed] = useState(false)
  const [title, setTitle] = useState('')
  const [saveState, setSaveState] = useState<SaveState>('idle')
  const [editorRound, setEditorRound] = useState(0)
  // The last change Hermes made to this page while it was open, until reviewed, undone or dismissed.
  const [agentEdit, setAgentEdit] = useState<AgentEdit | null>(null)
  const pending = useRef<LibraryPatch>({})
  const titleField = useRef<HTMLInputElement | null>(null)
  const pageScroller = useRef<HTMLDivElement | null>(null)
  const [fullscreen, setFullscreen] = useState(false)
  const remote = isDesktopFsRemoteMode()
  const layout = useStore($pageLayoutPrefs)[itemId] ?? {}
  // The page's words as last typed (the item keeps what was loaded): the menu counts and copies these.
  /** The page as last typed here; null until then. */
  const [written, setWritten] = useState<null | PageEditorChange>(null)

  useEffect(() => {
    const sync = () =>
      setFullscreen(document.fullscreenElement !== null && document.fullscreenElement === pageScroller.current)

    document.addEventListener('fullscreenchange', sync)

    return () => document.removeEventListener('fullscreenchange', sync)
  }, [])
  const timer = useRef<number | null>(null)

  useEffect(() => {
    let live = true

    setItem(null)
    setFailed(false)
    setAgentEdit(null)
    getLibraryItem(itemId).then(
      next => {
        if (live) {
          known.set(next.item.id, next.item)
          setItem(next.item)
          setTitle(next.item.title)
        }
      },
      () => live && setFailed(true)
    )

    return () => {
      live = false
    }
  }, [itemId])

  // A file opened in its own app may come back edited: on returning to the window, look again (the
  // backend takes the edit in and reprocesses it). Pages are edited here, so they stay as they are.
  const fileId = item?.kind === 'file' ? item.id : null
  const fileVersion = item?.updated_at

  useEffect(() => {
    if (!fileId) {
      return
    }

    const look = () =>
      getLibraryItem(fileId).then(
        next => next.item.updated_at !== fileVersion && setItem(next.item),
        () => undefined
      )

    window.addEventListener('focus', look)

    return () => window.removeEventListener('focus', look)
  }, [fileId, fileVersion])

  // Hermes may change an open page (adding a block): when it did, and nothing of the owner's is
  // waiting to be saved, the editor starts afresh from the page as it is now.
  const revision = useStore($libraryRevision)
  const pageId = item?.kind === 'page' ? item.id : null
  const pageVersion = item?.updated_at

  useEffect(() => {
    if (!pageId || pageVersion === undefined) {
      return
    }

    let live = true

    getLibraryItem(pageId).then(
      next => {
        if (live && next.item.updated_at > pageVersion && Object.keys(pending.current).length === 0) {
          const after = next.item.markdown ?? ''

          known.set(next.item.id, next.item)
          setItem(current => {
            if (current && (current.markdown ?? '') !== after) {
              setAgentEdit({ after, before: current.markdown ?? '' })
            }

            return next.item
          })
          setTitle(next.item.title)
          setEditorRound(n => n + 1)
        }
      },
      () => undefined
    )

    return () => {
      live = false
    }
  }, [pageId, pageVersion, revision])

  const flush = useCallback(async () => {
    if (timer.current !== null) {
      window.clearTimeout(timer.current)
      timer.current = null
    }

    let patch = pending.current

    if (Object.keys(patch).length === 0) {
      return
    }

    pending.current = {}
    setSaveState('saving')

    try {
      // A presentation is only its Markdown, so when Hermes changed it while the owner was typing, the
      // two edits are merged line by line instead of the later save wiping out the earlier one.
      const base = known.get(itemId)
      let merged: null | { before: string; conflicts: number; text: string } = null

      if (patch.markdown !== undefined && base && isDeck(base.markdown)) {
        const latest = (await getLibraryItem(itemId)).item

        if (latest.updated_at > base.updated_at && (latest.markdown ?? '') !== (base.markdown ?? '')) {
          const result = merge3(base.markdown ?? '', patch.markdown, latest.markdown ?? '')

          merged = { before: patch.markdown, conflicts: result.conflicts, text: result.text }
          patch = { ...patch, markdown: result.text }
        }
      }

      const saved = await updateLibraryItem(itemId, patch)

      known.set(itemId, { ...(known.get(itemId) ?? saved), ...saved })

      if (merged && merged.text !== merged.before) {
        // Show the merged deck, and what Hermes's part of it did.
        setAgentEdit({ after: merged.text, before: merged.before })
        setEditorRound(n => n + 1)

        if (merged.conflicts > 0) {
          notify({ durationMs: 4500, kind: 'info', message: copy.withHermes.keptYours })
        }
      }

      // Keep the editor's own document; only the metadata the header shows comes back.
      setItem(current => (current ? { ...current, ...saved, content: current.content } : saved))
      setSaveState('saved')
      bumpLibraryRevision()
    } catch (error) {
      setSaveState('error')
      notifyError(error, copy.errors.save)
    }
  }, [copy.errors.save, copy.withHermes.keptYours, itemId])

  const queue = useCallback(
    (patch: LibraryPatch) => {
      pending.current = { ...pending.current, ...patch }

      if (timer.current !== null) {
        window.clearTimeout(timer.current)
      }

      timer.current = window.setTimeout(() => void flush(), SAVE_DEBOUNCE_MS)
    },
    [flush]
  )

  // Icon and cover land at once: they are one click, not typing.
  const changeLook = useCallback(
    (patch: Pick<LibraryPatch, 'cover' | 'icon'>) => {
      setItem(current => (current ? { ...current, ...patch } : current))
      queue(patch)
      void flush()
    },
    [flush, queue]
  )

  // A fresh, untitled page starts with its name — also when it was opened from another page's
  // editor, which lets go of focus only as it unmounts (so after the field's own autofocus).
  const loadedId = item?.id
  const startsUntitled = item?.kind === 'page' && !item.title

  useEffect(() => {
    if (!loadedId || !startsUntitled) {
      return
    }

    const frame = requestAnimationFrame(() => titleField.current?.focus())

    return () => cancelAnimationFrame(frame)
  }, [loadedId, startsUntitled])

  // Hermes can ask what is open.
  useEffect(() => {
    setLibraryView({ itemId })

    return clearLibraryView
  }, [itemId])

  // A page is drawn from the app's own look; a presentation draws itself (see DeckEditor).
  const drawnAsPage = item?.kind === 'page' && !isDeck(item.markdown)

  useEffect(() => {
    if (!drawnAsPage) {
      return
    }

    $librarySnapshot.set({
      itemId,
      take: async () =>
        pageScroller.current
          ? rasterizeElement(pageScroller.current, {
              styled: true,
              without: '.bn-side-menu, .bn-formatting-toolbar, .bn-suggestion-menu, [data-block-tools]'
            })
          : null
    })

    return () => $librarySnapshot.set(null)
  }, [drawnAsPage, itemId])

  // Leaving the page (back, another item, closing the view) writes what is still pending.
  useEffect(() => () => void flush(), [flush])

  /** Show the page as it was just stored elsewhere. The editor seeds from its first content only: it starts afresh. */
  const adopt = (saved: LibraryItem) => {
    known.set(saved.id, saved)
    setWritten(null)
    setItem(saved)
    setTitle(saved.title)
    setEditorRound(n => n + 1)
  }

  // One step back: Hermes's tool keeps the page exactly as it was before each edit (see
  // tools/library_tool.py), so the newest version is what the owner had.
  const undoAgentEdit = async () => {
    try {
      const [previous] = await listLibraryVersions(itemId)

      if (!previous) {
        return
      }

      const restored = await restoreLibraryVersion(itemId, previous.id)

      adopt(restored)
      setAgentEdit(null)
      bumpLibraryRevision()
      notify({ durationMs: 3000, kind: 'info', message: copy.withHermes.undone })
    } catch (error) {
      notifyError(error, copy.withHermes.undoFailed)
    }
  }

  const patchNow = async (patch: LibraryPatch) => {
    try {
      const saved = await updateLibraryItem(itemId, patch)

      known.set(itemId, { ...(known.get(itemId) ?? saved), ...saved })
      setItem(current => (current ? { ...current, ...saved, content: current.content } : saved))
      bumpLibraryRevision()
    } catch (error) {
      notifyError(error, copy.errors.save)
    }
  }

  // After a move only the path changes; the editor keeps what it holds.
  const reloadTrail = () =>
    getLibraryItem(itemId).then(
      next => {
        setItem(current => (current ? { ...current, parent_id: next.item.parent_id } : current))
      },
      () => undefined
    )

  const duplicate = async () => {
    try {
      await flush()
      const [copied] = await copyLibraryItems([itemId], { inPlace: true })

      bumpLibraryRevision()

      if (copied) {
        onOpenItem(copied.id)
      }
    } catch (error) {
      notifyError(error, copy.errors.save)
    }
  }

  const pageMarkdown = () => written?.markdown ?? item?.markdown ?? ''

  const copyMarkdown = async () => {
    try {
      const body = pageMarkdown().trim()

      await copyTextToClipboard(title ? `# ${title}\n\n${body}` : body)
      notify({ durationMs: 1500, kind: 'info', message: t.common.copied })
    } catch (error) {
      notifyError(error, t.common.copyFailed)
    }
  }

  const moveToTrash = async () => {
    try {
      await flush()
      await trashLibraryItem(itemId)
      bumpLibraryRevision()
      onBack()
    } catch (error) {
      notifyError(error, copy.errors.save)
    }
  }

  if (failed) {
    return (
      <div className="grid h-full place-items-center text-sm text-(--ui-text-tertiary)">
        <div className="flex flex-col items-center gap-3">
          {copy.errors.load}
          <Button onClick={onBack} size="sm" variant="secondary">
            {copy.actions.back}
          </Button>
        </div>
      </div>
    )
  }

  if (!item) {
    return (
      <div className="grid h-full place-items-center">
        <Loader />
      </div>
    )
  }

  const isPage = item.kind === 'page'
  const deck = isPage && isDeck(item.markdown)

  const toggleFullscreen = () =>
    void (fullscreen ? document.exitFullscreen() : pageScroller.current?.requestFullscreen())

  const status =
    saveState === 'saving'
      ? copy.saving
      : saveState === 'saved'
        ? copy.saved
        : copy.edited(relativeTime(item.updated_at * 1000))

  return (
    <div className="relative flex h-full min-h-0 flex-col overflow-hidden" data-library-item={item.id}>
      <PageActionsRow>
        <NotebookBadge item={item} />
        <AccessMenu onChange={visibility => void patchNow({ visibility })} size="button" visibility={item.visibility} />
        <Tip label={item.favorite ? copy.actions.unfavorite : copy.actions.favorite}>
          <Button
            aria-label={item.favorite ? copy.actions.unfavorite : copy.actions.favorite}
            aria-pressed={item.favorite}
            className={cn(item.favorite && 'text-[color-mix(in_srgb,var(--ui-yellow)_85%,var(--ui-text-primary))]')}
            onClick={() => void patchNow({ favorite: !item.favorite })}
            size="icon-sm"
            variant="ghost"
          >
            <Codicon name={item.favorite ? 'star-full' : 'star-empty'} size="0.9375rem" />
          </Button>
        </Tip>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button aria-label={copy.actions.more} size="icon-sm" variant="ghost">
              <Codicon name="kebab-vertical" size="0.9375rem" />
            </Button>
          </DropdownMenuTrigger>
          {/* Grouped by what each part is for, in Notion's order: how the page looks, the page itself,
              working on it, its history and copies, then the file behind it, and last, putting it away. */}
          <DropdownMenuContent align="end" className="w-60">
            <DropdownMenuLabel
              className="flex items-center gap-2 py-1 text-[0.6875rem] font-normal text-(--ui-text-tertiary)"
              data-save-state={saveState}
            >
              <Codicon name="history" size="0.75rem" />
              {status}
            </DropdownMenuLabel>
            {isPage && !deck && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuCheckboxItem
                  checked={Boolean(layout.wide)}
                  onCheckedChange={wide => setPageLayoutPrefs(item.id, { wide })}
                  onSelect={event => event.preventDefault()}
                >
                  <Codicon name="arrow-both" size="0.8125rem" />
                  {copy.actions.fullWidth}
                </DropdownMenuCheckboxItem>
                <DropdownMenuCheckboxItem
                  checked={Boolean(layout.small)}
                  onCheckedChange={small => setPageLayoutPrefs(item.id, { small })}
                  onSelect={event => event.preventDefault()}
                >
                  <Codicon name="text-size" size="0.8125rem" />
                  {copy.actions.smallText}
                </DropdownMenuCheckboxItem>
              </>
            )}
            {isPage && (
              <DropdownMenuItem onSelect={toggleFullscreen}>
                <Codicon name={fullscreen ? 'screen-normal' : 'screen-full'} size="0.8125rem" />
                {fullscreen ? copy.preview.exitFullscreen : copy.preview.fullscreen}
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => void duplicate()}>
              <Codicon name="copy" size="0.8125rem" />
              {copy.explorer.duplicate}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setMoving(true)}>
              <Codicon name="arrow-swap" size="0.8125rem" />
              {copy.workspace.moveTo}
            </DropdownMenuItem>
            <TagSubmenu items={[item]} />
            {isPage && (
              <DropdownMenuItem onSelect={() => void copyMarkdown()}>
                <Codicon name="markdown" size="0.8125rem" />
                {copy.actions.copyMarkdown}
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => void flush().then(() => openHermesBeside(item))}>
              <Codicon name="sparkle" size="0.8125rem" />
              {copy.withHermes.openTip}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={() =>
                void flush().then(() =>
                  $organizeDialog.set({
                    item,
                    kind: 'versions',
                    onRestored: adopt
                  })
                )
              }
            >
              <Codicon name="history" size="0.8125rem" />
              {copy.organize.versionHistory}
            </DropdownMenuItem>
            <ExportSubmenu before={flush} item={item} />
            {item.path && (
              <>
                <DropdownMenuSeparator />
                {remote ? (
                  <DropdownMenuItem onSelect={() => void downloadRemoteFile(item.path!)}>
                    <Codicon name="cloud-download" size="0.8125rem" />
                    {copy.actions.download}
                  </DropdownMenuItem>
                ) : (
                  <>
                    <DropdownMenuItem onSelect={() => openExternalLink(item.path!)}>
                      <Codicon name="link-external" size="0.8125rem" />
                      {copy.preview.openInApp}
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => void revealFile(item.path!)}>
                      <Codicon name="folder-opened" size="0.8125rem" />
                      {copy.actions.download}
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => void copyFilePath(item.path!)}>
                      <Codicon name="clippy" size="0.8125rem" />
                      {copy.explorer.copyPath}
                    </DropdownMenuItem>
                  </>
                )}
              </>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => void moveToTrash()} variant="destructive">
              <Codicon name="trash" size="0.8125rem" />
              {copy.actions.trash}
            </DropdownMenuItem>
            {isPage && (
              <>
                <DropdownMenuSeparator />
                <PageFacts created={item.created_at} markdown={pageMarkdown()} />
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </PageActionsRow>

      <div
        className="library-page-scroll min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain [&:fullscreen]:bg-(--ui-surface-background)"
        ref={pageScroller}
      >
        {agentEdit && <AgentEditNote edit={agentEdit} onDismiss={() => setAgentEdit(null)} onUndo={undoAgentEdit} />}
        {isPage && <PageCoverBand item={item} onChange={changeLook} />}
        <article
          className={cn(
            // px-12: the editor reaches 3rem out for its + and ⠿ handles, so they stay inside the page's own edge
            // even when a docked chat leaves it narrow, never under the menu beside it.
            'mx-auto flex w-full flex-col px-12 pt-8',
            deck
              ? 'max-w-5xl pb-24'
              : isPage
                ? layout.wide
                  ? 'max-w-6xl pb-24'
                  : 'max-w-3xl pb-24'
                : 'h-full max-w-6xl pb-6',
            'transition-[max-width] duration-300 ease-out'
          )}
          data-page-small={isPage && !deck && layout.small ? '' : undefined}
        >
          <div className="group/head flex flex-col">
            {isPage ? (
              <PageHeadLook item={item} onChange={changeLook} />
            ) : (
              item.icon && <div className="mb-2 text-5xl leading-none">{item.icon}</div>
            )}
            <input
              aria-label={copy.columns.name}
              className="library-title w-full border-0 bg-transparent p-0 text-[2rem] font-bold leading-tight tracking-tight text-(--ui-text-primary) outline-none placeholder:text-(--ui-text-quaternary)"
              onBlur={() => void flush()}
              onChange={event => {
                setTitle(event.target.value)
                queue({ title: event.target.value })
              }}
              placeholder={copy.untitled}
              ref={titleField}
              value={title}
            />
            <p className="mb-6 mt-2 flex items-center gap-2 text-xs text-(--ui-text-tertiary)">
              {copy.edited(relativeTime(item.updated_at * 1000))}
              {item.created_by === 'agent' && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[color-mix(in_srgb,var(--ui-accent)_10%,transparent)] px-2 py-0.5 text-(--ui-accent)">
                  <Codicon name="robot" size="0.6875rem" />
                  {copy.createdByHermes}
                </span>
              )}
            </p>
          </div>
          {deck ? (
            <DeckEditor
              beforeExport={flush}
              changed={agentEdit ? changedSlides(agentEdit.before, agentEdit.after) : []}
              itemId={item.id}
              key={`${item.id}:${editorRound}`}
              markdown={item.markdown ?? ''}
              onChange={markdown => queue({ markdown })}
              title={title || copy.untitled}
            />
          ) : isPage ? (
            <Suspense fallback={<Loader />}>
              <div className="-mx-12">
                <PageEditor
                  content={item.content ?? null}
                  key={`${item.id}:${editorRound}`}
                  markdown={item.markdown ?? ''}
                  onChange={(change: PageEditorChange) => {
                    setWritten(change)
                    queue(change)
                  }}
                  onOpenPage={onOpenItem}
                  pageId={item.id}
                  title={item.title}
                />
              </div>
              <PageStart before={flush} item={item} onStarted={adopt} title={title} written={written} />
            </Suspense>
          ) : (
            <LibraryFileView
              item={item}
              onOpenFolder={onNavigate}
              onSaved={saved => setItem(current => (current ? { ...current, ...saved } : saved))}
            />
          )}
        </article>
      </div>
      {isPage && !deck && <PageRail scroller={pageScroller} />}
      <HermesButton
        item={item}
        onAllow={() => patchNow({ visibility: 'ask' })}
        onOpen={() => void flush().then(() => openHermesBeside(item))}
      />
      <MoveDialog
        items={[item]}
        onClose={() => {
          setMoving(false)
          void reloadTrail()
        }}
        open={moving}
      />
    </div>
  )
}

/** The foot of a page's ⋯ menu: how long it is and since when. */
function PageFacts({ created, markdown }: { created: number; markdown: string }) {
  const { locale, t } = useI18n()

  return (
    <div className="flex flex-col gap-0.5 px-2 pt-1 pb-1.5 text-[0.6875rem] leading-snug text-(--ui-text-quaternary)">
      <span>{t.library.actions.words(countWords(markdown))}</span>
      <span>
        {t.library.explorer.created} {new Date(created * 1000).toLocaleDateString(locale)}
      </span>
    </div>
  )
}

/** The page's access, favorite and ⋯ menu. Where the window's top row holds the Library's tabs they stand on
 *  that row, at its end, so the page keeps no header of its own; anywhere else they head the page. */
function PageActionsRow({ children }: { children: ReactNode }) {
  const inTitlebar = useContext(WorkspacePageHeaderHostContext)

  return inTitlebar ? (
    <WorkspacePageHeaderControl bare id="library:page-actions">
      <div
        className="ms-auto flex shrink-0 items-center gap-1 self-center pe-3 [-webkit-app-region:no-drag]"
        data-slot="library-page-actions"
      >
        {children}
      </div>
    </WorkspacePageHeaderControl>
  ) : (
    <header className="flex shrink-0 items-center justify-end gap-2 px-4 py-2.5">{children}</header>
  )
}
