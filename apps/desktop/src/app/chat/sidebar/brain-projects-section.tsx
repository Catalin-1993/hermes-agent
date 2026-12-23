/**
 * Brain (Pro Mode): the projects in the left menu — a section like Pinned and Chats under it, one row a project with
 * its own face. The name opens a chat in the project; the face turns into an arrow under the pointer and unfolds the
 * project's chats, folded until asked for. The "+" holds all that is done to the list, and a long list shows its first
 * few until the rest is asked for. The projects, their chats and what is done to them are the classic sidebar's own.
 */

import { useStore } from '@nanostores/react'
import { type PointerEvent, useState } from 'react'

import { startNewProjectDrag } from '@/app/chat/new-session-drag'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { RowButton } from '@/components/ui/row-button'
import { Tip } from '@/components/ui/tooltip'
import type { SessionInfo } from '@/hermes'
import { useI18n } from '@/i18n'
import { Plus } from '@/lib/icons'
import { $brainListsAside, $brainProjectsAll, $brainProjectsOpen, toggleBrainSection } from '@/store/brain-chats'
import { $newProjectDropPlacement, openProjectCreate } from '@/store/projects'
import { sessionPinId } from '@/store/session'

import { FocusedSessionList } from './focused-session-list'
import { mergeVisibleReorder } from './order'
import { PortalSectionHeader } from './portal/portal-section-header'
import type { ProjectsSectionProps } from './projects-section'
import { ProjectOverviewRow, SortableProjectOverviewRow } from './projects/overview-row'
import { ProjectsMenuItems } from './projects/projects-header-menu'
import { ReorderableList } from './reorderable-list'

/** Rows of a long list before the rest is asked for. One more than these is shown as it is. */
const SHOWN = 5

/** A project's chats come from one machine, without the pinned ones: none has a twin, none is pinned. */
const NONE: ReadonlySet<string> = new Set()

export function BrainProjectsSection({
  activeProjectId,
  activeSessionId,
  dndSensors,
  label,
  onArchiveSession,
  onBranchSession,
  onDeleteSession,
  onEnterProject,
  onNewSessionInWorkspace,
  onNewSessionSplit,
  onReorderProjects,
  onResumeSession,
  onTogglePin,
  onToggleUnread,
  projectOverviewHidden,
  projectOverviewPreviews,
  projects,
  scanning
}: ProjectsSectionProps) {
  const p = useI18n().t.pro.projects
  const aside = useStore($brainListsAside)
  const open = useStore($brainProjectsOpen) && !aside
  const every = useStore($brainProjectsAll)
  const listed = projects.filter(project => !project.isNoProject)
  const ids = listed.map(project => project.id)
  const long = listed.length > SHOWN + 1
  const shown = long && !every ? listed.slice(0, SHOWN) : listed
  const movable = shown.length > 1 && Boolean(onReorderProjects)
  const Row = movable ? SortableProjectOverviewRow : ProjectOverviewRow

  const chats = (rows: SessionInfo[]) => (
    <FocusedSessionList
      ambiguousIds={NONE}
      brainRow="name"
      covered={activeSessionId === null}
      onArchiveSession={onArchiveSession}
      onBranchSession={(...args) => onBranchSession?.(...args)}
      onDeleteSession={onDeleteSession}
      onResumeSession={onResumeSession}
      onUpdate={(row, field) => (field === 'pinned' ? onTogglePin(sessionPinId(row)) : onToggleUnread(row.id))}
      pinnedIds={NONE}
      sessions={rows}
    />
  )

  const rows = shown.map(project => (
    <Row
      activeProjectId={activeProjectId}
      brain
      hiddenSessionCount={projectOverviewHidden?.counts[project.id]}
      isSessionHidden={projectOverviewHidden?.isHidden}
      key={project.id}
      onEnter={onEnterProject}
      onNewSession={onNewSessionInWorkspace}
      onNewSessionSplit={onNewSessionSplit}
      previewSessions={projectOverviewPreviews?.[project.id]}
      project={project}
      renderRows={chats}
    />
  ))

  return (
    <div className="portal-sidebar brain-agents brain-projects">
      <section aria-label={label} className="portal-section" data-open={open} data-slot="brain-projects">
        <PortalSectionHeader
          action={
            <div className="brain-section-actions">
              {scanning}
              <ProjectsMenu projectIds={ids} />
            </div>
          }
          label={label}
          onToggle={() => toggleBrainSection($brainProjectsOpen)}
          open={open}
        />
        {open && (
          <div className="portal-section-body">
            {movable && onReorderProjects ? (
              <ReorderableList
                ids={shown.map(project => project.id)}
                onReorder={next => onReorderProjects(mergeVisibleReorder(ids, next))}
                sensors={dndSensors}
              >
                {rows}
              </ReorderableList>
            ) : (
              rows
            )}
            {listed.length === 0 && (
              <RowButton className="brain-quiet-row" onClick={openProjectCreate}>
                {p.none}
              </RowButton>
            )}
            {long && (
              <RowButton
                aria-expanded={every}
                className="brain-quiet-row"
                onClick={() => $brainProjectsAll.set(!every)}
              >
                {every ? p.showFewer : p.more(listed.length - SHOWN)}
              </RowButton>
            )}
          </div>
        )}
      </section>
    </div>
  )
}

function ProjectsMenu({ projectIds }: { projectIds: readonly string[] }) {
  const label = useI18n().t.sidebar.projects.options
  const [open, setOpen] = useState(false)

  // Carried over a chat, the "+" says where the new project starts and the dialog opens there; a press that stays put
  // opens the menu.
  const onPointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    event.preventDefault()
    startNewProjectDrag(placement => $newProjectDropPlacement.set(placement), event, {
      onTap: () => ($newProjectDropPlacement.get() ? openProjectCreate() : setOpen(true))
    })
  }

  return (
    <DropdownMenu onOpenChange={setOpen} open={open}>
      <Tip label={label}>
        <DropdownMenuTrigger asChild>
          <Button
            aria-label={label}
            className="brain-section-action"
            onPointerDown={onPointerDown}
            size="icon-xs"
            type="button"
            variant="ghost"
          >
            <Plus aria-hidden />
          </Button>
        </DropdownMenuTrigger>
      </Tip>
      <DropdownMenuContent align="start" className="min-w-52">
        <ProjectsMenuItems openByDefault={false} projectIds={projectIds} />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
