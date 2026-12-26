import { useStore } from '@nanostores/react'
import type * as React from 'react'
import { useRef, useState } from 'react'

import { type NewSessionSplitHandler, startNewSessionDrag } from '@/app/chat/new-session-drag'
import { IdleChatGlyphContext } from '@/app/chat/session-status-dot'
import { ProjectTile } from '@/app/project/project-tile'
import { Codicon } from '@/components/ui/codicon'
import { DisclosureCaret } from '@/components/ui/disclosure-caret'
import { Tip } from '@/components/ui/tooltip'
import type { SessionInfo } from '@/hermes'
import { useI18n } from '@/i18n'
import { cn } from '@/lib/utils'
import { $sidebarShowAllSessions } from '@/store/layout'
import type { AgentProfileRoute } from '@/store/profile'
import { fetchProjectSessions, projectProfile } from '@/store/projects'
import {
  $removedSessionIds,
  captureSessionTombstoneGenerations,
  removedFromProjectSnapshot,
  type SessionTombstoneGenerationSnapshot
} from '@/store/session-removal'

import {
  SIDEBAR_LEAD_ICON_SIZE,
  SidebarGroupRow,
  SidebarRowBody,
  SidebarRowLabel,
  SidebarRowLead,
  SidebarRowLeadGlyph,
  SidebarRowLink,
  SidebarRowNest,
  SidebarRowShell
} from '../chrome'
import { shellOwnsPress, useSortableBindings } from '../reorderable-list'

import { ownedNewSessionHandlers } from './gateway-project-rows'
import {
  expandedProjectSessions,
  latestProjectSessions,
  PROJECT_PREVIEW_COUNT,
  PROJECT_SESSION_PAGE,
  useRevealedRows,
  useWorkspaceNodeOpen
} from './model'
import { ProjectContextMenu, ProjectMenu } from './project-menu'
import { excludeProjectSessions, mergePagedProjectTreePage, type SidebarProjectTree } from './workspace-groups'
import { WorkspaceAddButton, WorkspaceShowMoreRow } from './workspace-header'

// A bare color dot (no icon) or an icon glyph — tinted by `color` when set, else
// the lead's default tertiary. The glyph wrapper centers + caps size either way.
// Auto-discovered repos (git lanes Desktop found by scanning disk, not rows in
// projects.db) get the `repo` glyph so a glance tells explicit projects
// (`folder-library`) apart from incidental disk/session findings.
export function projectIcon({ color, icon, isAuto, isNoProject }: SidebarProjectTree) {
  if (color && !icon) {
    return (
      <SidebarRowLeadGlyph>
        <span aria-hidden="true" className="size-1 rounded-full" style={{ backgroundColor: color }} />
      </SidebarRowLeadGlyph>
    )
  }

  return (
    <SidebarRowLeadGlyph style={color ? { color } : undefined}>
      <Codicon
        name={icon || (isNoProject ? 'home' : isAuto ? 'repo' : 'folder-library')}
        size={SIDEBAR_LEAD_ICON_SIZE}
      />
    </SidebarRowLeadGlyph>
  )
}

export function ProjectBackRow({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <SidebarRowShell>
      <SidebarRowBody
        className="group/back w-full text-(--ui-text-tertiary) opacity-40 hover:text-foreground"
        onClick={onClick}
      >
        <SidebarRowLead>
          <SidebarRowLeadGlyph>
            <Codicon name="arrow-left" size={SIDEBAR_LEAD_ICON_SIZE} />
          </SidebarRowLeadGlyph>
        </SidebarRowLead>
        <SidebarRowLabel className="text-xs underline-offset-4 group-hover/back:underline">{label}</SidebarRowLabel>
      </SidebarRowBody>
    </SidebarRowShell>
  )
}

interface ProjectOverviewRowProps {
  /** Brain's left menu (pro/pro-nav-sections.css): the project's face leads the row and turns into the fold's arrow
   *  under the pointer, and its chats stay folded until asked for. */
  brain?: boolean
  project: SidebarProjectTree
  onEnter?: (id: string) => void
  /** `owner` is set for a project another gateway owns: the session starts there. */
  onNewSession?: (path: null | string, owner?: AgentProfileRoute) => void
  /** Drag the project's "+" onto a chat zone: create a new session pinned to
   *  this project's cwd, placed exactly where it's dropped. */
  onNewSessionSplit?: NewSessionSplitHandler
  renderRows?: (sessions: SessionInfo[]) => React.ReactNode
  activeProjectId?: null | string
  previewSessions?: SessionInfo[]
  /** What the project tree drops (pins, filter misses, just-deleted rows) —
   *  the same predicate `previewSessions` was built with, so a "Show all"
   *  hydration can't resurrect them. */
  isSessionHidden?: (session: SessionInfo) => boolean
  /** How many of the backend's `sessionCount` that predicate hides, so
   *  "Show all N" promises only rows the view will actually render. */
  hiddenSessionCount?: number
  reorderable?: boolean
  dragging?: boolean
  dragHandleProps?: React.HTMLAttributes<HTMLElement>
  ref?: React.Ref<HTMLDivElement>
  style?: React.CSSProperties
}

/** What a project's row offers on hover, side by side: the ⋯ menu (which holds "New work tree") and a new chat
 *  outermost — the one you reach for. Home is a bucket, not a record, so it has nothing to rename or delete or branch from, but it
 *  still starts sessions: a null path is the "no folder" chat. */
function ProjectRowActions({
  isActive,
  onNewSession,
  onNewSessionSplit,
  path,
  project,
  rowRef
}: {
  isActive: boolean
  onNewSession?: (path: null | string) => void
  onNewSessionSplit?: NewSessionSplitHandler
  path: null | string | undefined
  project: SidebarProjectTree
  rowRef: React.RefObject<HTMLDivElement | null>
}) {
  const s = useI18n().t.sidebar

  return (
    // No width until the row is hovered, focused or has its menu open: a narrow sidebar gives the name all of it,
    // and the name then ends before the buttons instead of running under them.
    <div className="flex w-0 items-center overflow-hidden [.group\/workspace:has(:focus-visible)_&]:w-auto group-hover/workspace:w-auto has-[[data-state=open]]:w-auto">
      {!project.isNoProject && <ProjectMenu anchorRef={rowRef} isActive={isActive} project={project} />}
      {onNewSession && (
        <WorkspaceAddButton
          icon="edit"
          label={s.newSessionIn(project.label)}
          onClick={() => onNewSession(path ?? null)}
          onPointerDown={
            onNewSessionSplit
              ? event => {
                  // Drag the "+" onto a chat zone: create the session pinned to this project's cwd, exactly where it's
                  // dropped. A sub-threshold release falls through to the onClick above (ordinary new session in main).
                  startNewSessionDrag(
                    placement => {
                      onNewSessionSplit(placement.dir, {
                        anchor: placement.anchor,
                        before: placement.before,
                        cwd: path
                      })
                    },
                    event,
                    { cwd: path, label: s.newSessionIn(project.label) }
                  )
                }
              : undefined
          }
        />
      )}
    </div>
  )
}

/** The caret leads the row; a project keeps a glyph only if someone gave it its own look. The row reorders by dragging
 *  its name; the keyboard reaches the same handle through a focusable that stays out of sight. */
function ProjectRowLead({
  brain,
  dragHandleProps,
  onToggle,
  open,
  project
}: {
  brain: boolean
  dragHandleProps?: React.HTMLAttributes<HTMLElement>
  onToggle: () => void
  open: boolean
  project: SidebarProjectTree
}) {
  const s = useI18n().t.sidebar
  const label = s.projects.toggle(project.label, !open)
  const { onPointerDown: _pointer, ...keyboardHandle } = dragHandleProps ?? {}

  return (
    <>
      <SidebarRowLead>
        <Tip label={label}>
          <button
            aria-expanded={open}
            aria-label={label}
            className="grid size-full cursor-pointer place-items-center bg-transparent p-0 text-(--ui-text-tertiary) hover:text-foreground"
            data-row-actions
            onClick={onToggle}
            type="button"
          >
            {brain && <ProjectTile project={project} />}
            <DisclosureCaret open={open} />
          </button>
        </Tip>
      </SidebarRowLead>
      {dragHandleProps && (
        <span
          {...keyboardHandle}
          aria-label={s.projects.reorder(project.label)}
          className="sr-only"
          data-reorder-handle
        />
      )}
      {!brain && (project.color || project.icon) && <SidebarRowLead>{projectIcon(project)}</SidebarRowLead>}
    </>
  )
}

function useOverviewProjectExpansion(
  project: SidebarProjectTree,
  showAllSessions: boolean,
  onEnter?: (id: string) => void
) {
  const [expansion, setExpansion] = useState<{
    tree: SidebarProjectTree
    removalSnapshot: SessionTombstoneGenerationSnapshot
  } | null>(null)
  const expanded = expansion?.tree ?? null
  const [expanding, setExpanding] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const activeCursor = expanded
    ? expanded.hasMore
      ? expanded.nextCursor
      : null
    : showAllSessions && project.hasMore
      ? project.nextCursor
      : null

  const showAll = () => {
    if (!projectProfile()) {
      onEnter?.(project.id)

      return
    }

    const removalSnapshot = captureSessionTombstoneGenerations()
    setExpanding(true)
    fetchProjectSessions(project.id, { supersedable: false })
      .then(tree => void (tree && setExpansion({ tree, removalSnapshot })))
      .catch(() => onEnter?.(project.id))
      .finally(() => setExpanding(false))
  }

  const loadOlder = () => {
    if (!activeCursor || loadingMore || !projectProfile()) {
      return
    }

    const removalSnapshot = captureSessionTombstoneGenerations()
    setLoadingMore(true)
    fetchProjectSessions(project.id, { cursor: activeCursor, supersedable: false })
      .then(nextPage => {
        if (nextPage) {
          setExpansion(current => ({
            tree: mergePagedProjectTreePage(current?.tree ?? project, nextPage),
            removalSnapshot: current?.removalSnapshot ?? removalSnapshot
          }))
        }
      })
      .catch(() => undefined)
      .finally(() => setLoadingMore(false))
  }

  return { activeCursor, expansion, expanding, loadingMore, loadOlder, showAll }
}

function OverviewLoadOlderRow({
  activeCursor,
  expanded,
  loadingMore,
  loadingLabel,
  loadOlderLabel,
  onLoadOlder,
  pageMore
}: {
  activeCursor: null | string | undefined
  expanded: SidebarProjectTree | null
  loadingMore: boolean
  loadingLabel: string
  loadOlderLabel: string
  onLoadOlder: () => void
  pageMore: number
}) {
  if (!activeCursor || (expanded && pageMore > 0)) {
    return null
  }

  return (
    <WorkspaceShowMoreRow
      disabled={loadingMore}
      label={loadingMore ? loadingLabel : loadOlderLabel}
      onClick={onLoadOlder}
    />
  )
}

const chatsClass = (brain: boolean, plain?: string) => (brain ? 'brain-project-chats' : plain)

export function ProjectOverviewRow({
  brain = false,
  project,
  onEnter,
  onNewSession: onNewSessionIn,
  onNewSessionSplit: onNewSessionSplitIn,
  renderRows,
  activeProjectId,
  previewSessions,
  isSessionHidden,
  hiddenSessionCount = 0,
  reorderable = false,
  dragging = false,
  dragHandleProps,
  ref,
  style
}: ProjectOverviewRowProps) {
  const { t } = useI18n()
  const s = t.sidebar
  const isActive = project.id === activeProjectId
  const { onNewSession, onNewSessionSplit } = ownedNewSessionHandlers(project, onNewSessionIn, onNewSessionSplitIn)
  const [open, toggleOpen] = useWorkspaceNodeOpen(project.id, !brain)
  // The appearance popover anchors here (the full row) so it opens flush with
  // the sidebar's content edge regardless of which side the sidebar is on.
  const rowRef = useRef<HTMLDivElement>(null)
  const showAllSessions = useStore($sidebarShowAllSessions)

  // The tree payload previews only the most-recent few sessions per project
  // (kept light on purpose); "Show all" hydrates THIS project's lanes on demand
  // rather than widening every project's preview window.
  const { activeCursor, expansion, expanding, loadingMore, loadOlder, showAll } = useOverviewProjectExpansion(
    project,
    showAllSessions,
    onEnter
  )
  const expanded = expansion?.tree ?? null
  const removed = useStore($removedSessionIds)
  const limit = showAllSessions || expanded ? Infinity : PROJECT_PREVIEW_COUNT
  const fetched = (previewSessions ?? []).slice(0, limit)
  const recent = fetched.length ? fetched : latestProjectSessions(project, limit)

  // The hydrated lanes come straight from the backend, so — like the drill-in
  // (index.tsx) — they haven't been through the tree's exclusion filter yet.
  // A successful tree refresh prunes optimistic tombstones. The hydrated
  // cache still predates that archive, so retain its removal generation too.
  const visible = expansion
    ? excludeProjectSessions(
        expansion.tree,
        session =>
          Boolean(isSessionHidden?.(session)) || removedFromProjectSnapshot(session, expansion.removalSnapshot, removed)
      )
    : null

  const preview = renderRows ? (visible ? expandedProjectSessions(recent, visible) : recent) : []
  // Once hydrated, the whole project is reachable but mounts a page at a time
  // (a project can hold thousands of chats; the collapsed preview stays 3).
  const page = useRevealedRows(preview, PROJECT_SESSION_PAGE)
  const rows = expanded ? page.shown : preview
  const total = project.sessionCount - hiddenSessionCount
  const hiddenCount = total - preview.length
  const offerShowAll = !showAllSessions && !expanded && preview.length > 0 && hiddenCount > 0

  // #124808: a path-less explicit project (multi-folder, never assigned a
  // primary_path) still carries repo roots. Its trunk "+" must anchor at
  // the first repo root — passing the null wire path through would take the
  // reserved Home/detached branch downstream and silently create a global
  // session. Home itself keeps null ("no folder" is its contract).
  const newSessionPath =
    !project.isNoProject && !(project.path ?? '').trim()
      ? ((project.repos ?? []).map(repo => repo.path).find(root => (root ?? '').trim()) ?? project.path)
      : project.path

  const lead = (
    <ProjectRowLead
      brain={brain}
      dragHandleProps={reorderable ? dragHandleProps : undefined}
      onToggle={toggleOpen}
      open={open}
      project={project}
    />
  )

  const labelLink = (
    <SidebarRowLink
      // The glyph is aria-hidden and the tooltip only speaks on hover, so the
      // link's own name carries the auto cue — screen readers get it too.
      aria-label={
        project.isAuto
          ? `${s.projects.enter(project.label)} (${s.projects.autoDiscovered})`
          : s.projects.enter(project.label)
      }
      labelClassName="text-foreground"
      // A click opens the project's own page; the caret on the row folds or unfolds its chats right here in the list.
      onClick={() => onEnter?.(project.id)}
    >
      {project.label}
    </SidebarRowLink>
  )

  const shell = (
    <SidebarGroupRow
      actions={
        <ProjectRowActions
          isActive={isActive}
          onNewSession={onNewSession}
          onNewSessionSplit={onNewSessionSplit}
          path={newSessionPath}
          project={project}
          rowRef={rowRef}
        />
      }
      className={cn(
        'hover:bg-(--ui-row-hover-background)',
        dragging && 'cursor-grabbing bg-(--ui-sidebar-surface-background)'
      )}
      data-glass-opaque={dragging ? '' : undefined}
      label={project.isAuto ? <Tip label={s.projects.autoDiscovered}>{labelLink}</Tip> : labelLink}
      lead={lead}
      // The label is grab surface too, not just the lead's grabber — the
      // pointer activator only (the full handle stays on the grabber, see
      // useSortableBindings), minus the controls that keep their own gestures.
      // A project row has no rival drag (its title navigates on CLICK), so the
      // sortable owns the press outright.
      onPointerDown={event => {
        // The project row's ⋯ menu and its confirm dialog portal out of this
        // row's React subtree — a press on either arrives with a target outside
        // the row, so gate the shell on presses that started inside it.
        if (!shellOwnsPress(event)) {
          return
        }

        if ((event.target as HTMLElement).closest('[data-reorder-handle], [data-row-actions]')) {
          return
        }

        dragHandleProps?.onPointerDown?.(event)
      }}
      ref={rowRef}
      totals={{ costUsd: project.totalCostUsd ?? 0, tokens: project.totalTokens ?? 0 }}
    />
  )

  return (
    // Tag each project sibling with its id so a custom skin can target one
    // project in the overview — the parallel to the entered-project wrapper's
    // `data-sessions-project` (index.tsx), which only fires once you've drilled
    // in. Here it's present on every row of the list.
    <div
      className={cn(
        dragging && 'relative z-10',
        // Painted imperatively by session-drag.ts while a dragged session
        // hovers this row — a live "drop here to move" cue, not React state
        // (it must not repaint the sidebar on every pixel of pointer travel).
        'rounded-[6px] data-[session-drop-hover=true]:outline-2 data-[session-drop-hover=true]:-outline-offset-2 data-[session-drop-hover=true]:outline-sidebar-ring'
      )}
      data-sessions-project={project.id}
      ref={ref}
      style={style}
    >
      {/* Home has no per-project actions, so it gets no right-click menu. */}
      {project.isNoProject ? (
        shell
      ) : (
        <ProjectContextMenu isActive={isActive} project={project}>
          {shell}
        </ProjectContextMenu>
      )}
      {open && preview.length === 0 && onNewSession && (
        <SidebarRowNest className={chatsClass(brain)}>
          <WorkspaceShowMoreRow label={s.newSessionIn(project.label)} onClick={() => onNewSession(newSessionPath)} />
        </SidebarRowNest>
      )}
      {open && preview.length > 0 && (
        <SidebarRowNest className={chatsClass(brain, 'pl-3')}>
          <IdleChatGlyphContext value>{renderRows?.(rows)}</IdleChatGlyphContext>
          {offerShowAll && (
            <WorkspaceShowMoreRow disabled={expanding} label={s.projects.showAllCount(total)} onClick={showAll} />
          )}
          {expanded && page.more > 0 && (
            <WorkspaceShowMoreRow label={s.showMoreIn(page.more, project.label)} onClick={page.showMore} />
          )}
          <OverviewLoadOlderRow
            activeCursor={activeCursor}
            expanded={expanded}
            loadingLabel={s.loading}
            loadingMore={loadingMore}
            loadOlderLabel={s.loadOlder}
            onLoadOlder={loadOlder}
            pageMore={page.more}
          />
        </SidebarRowNest>
      )}
    </div>
  )
}

export function SortableProjectOverviewRow(props: ProjectOverviewRowProps) {
  return <ProjectOverviewRow {...props} {...useSortableBindings(props.project.id)} />
}
