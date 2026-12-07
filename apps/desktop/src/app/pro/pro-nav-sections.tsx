/**
 * Brain (Pro Mode) in the community (Portal) interface: the left menu split the way Brain's own sidebar is —
 * navigation on top (the community rail's rows), then Projects, Pinned and the chat history, then the rail's foot.
 * Mounted in the rail's Brain slot (simplified-global-nav.tsx `brainSections`), so the community rail itself stays
 * as it ships; with Pro Mode off it renders nothing.
 *
 * The history is Brain's classic sessions section (sessions-section.tsx): the same rows, row menu (pin, unread,
 * branch, archive, delete) and day dividers as the classic sidebar.
 */

import './pro-nav-sections.css'

import { useStore } from '@nanostores/react'
import { useMemo } from 'react'

import { Codicon } from '@/components/ui/codicon'
import type { SessionInfo } from '@/hermes'
import { useI18n } from '@/i18n'
import { $pinnedSessionIds, $sidebarRecentsOpen, pinSession, setSidebarRecentsOpen, unpinSession } from '@/store/layout'
import { notifyError } from '@/store/notifications'
import { useProMode } from '@/store/pro-mode'
import { $projectTree } from '@/store/projects'
import { $sessionProfilesTruncated, $sessions, $sessionsLoading } from '@/store/session'
import { $focusedStoredSessionId } from '@/store/session-focus'
import { $unconfirmedPinWrites } from '@/store/session-pin-sync'
import { markSessionUnread } from '@/store/session-unread-remote'

import { SidebarSectionAddButton } from '../chat/sidebar/chrome'
import { SidebarLoadMoreRow } from '../chat/sidebar/load-more-row'
import { buildSessionByAnyId, resolvePinnedSessions } from '../chat/sidebar/session-index'
import { SidebarSessionsSection } from '../chat/sidebar/sessions-section'
import type { SidebarActions } from '../contrib/types'
import { startProjectChat } from '../project/start-chat'

export interface ProNavSectionsProps {
  actions: SidebarActions
}

export function ProNavSections({ actions }: ProNavSectionsProps) {
  return useProMode() ? <BrainSections actions={actions} /> : null
}

function BrainSections({ actions }: ProNavSectionsProps) {
  const { t } = useI18n()
  const s = t.sidebar
  const sessions = useStore($sessions)
  const pinnedIds = useStore($pinnedSessionIds)
  const unconfirmed = useStore($unconfirmedPinWrites)
  const activeSessionId = useStore($focusedStoredSessionId)
  const recentsOpen = useStore($sidebarRecentsOpen)
  const loading = useStore($sessionsLoading)
  const hasMore = Object.values(useStore($sessionProfilesTruncated)).some(Boolean)
  const projects = useStore($projectTree).filter(project => !project.isAuto && !project.isNoProject)

  const pinned = useMemo(
    () => resolvePinnedSessions(pinnedIds, buildSessionByAnyId(sessions, [], []), sessions, unconfirmed),
    [pinnedIds, sessions, unconfirmed]
  )

  const recents = useMemo(() => {
    const ids = new Set(pinned.flatMap(row => [row.id, row._lineage_root_id].filter(Boolean)))

    return sessions.filter(row => !ids.has(row.id) && !(row._lineage_root_id && ids.has(row._lineage_root_id)))
  }, [pinned, sessions])

  const pinnedSet = new Set(pinned.map(row => row.id))
  const togglePin = (id: string) => (pinnedSet.has(id) || pinnedIds.includes(id) ? unpinSession(id) : pinSession(id))

  const toggleUnread = (id: string) => {
    const row = sessions.find(candidate => candidate.id === id)

    row && markSessionUnread(id, row.unread !== true).catch(err => notifyError(err, s.row.unreadFailed))
  }

  const rowActions = {
    activeSessionId,
    onArchiveSession: (id: string, session?: SessionInfo) => actions.onArchiveSession(id, session),
    onBranchSession: actions.onBranchSession,
    onDeleteSession: (id: string) => actions.onDeleteSession(id),
    onNewSessionInWorkspace: actions.onNewSessionInWorkspace,
    onNewSessionSplit: actions.onNewSessionSplit,
    onResumeSession: (id: string, session?: SessionInfo) => actions.onResumeSession(id, session),
    onTogglePin: togglePin,
    onToggleUnread: toggleUnread
  }

  return (
    <div className="brain-nav-sections" data-slot="brain-nav-sections">
      {projects.length > 0 && (
        <section aria-label={s.projects.sectionLabel} className="brain-nav-projects">
          <h2 className="brain-nav-heading">{s.projects.sectionLabel}</h2>
          {projects.map(project => (
            <button
              className="brain-nav-project"
              key={project.id}
              onClick={() => startProjectChat(project.id)}
              type="button"
            >
              <Codicon
                name={project.icon || 'folder-library'}
                size="0.875rem"
                style={{ color: project.color || 'var(--ui-text-secondary)' }}
              />
              <span className="truncate">{project.label}</span>
            </button>
          ))}
        </section>
      )}

      {pinned.length > 0 && (
        <SidebarSessionsSection
          {...rowActions}
          emptyState={null}
          grouping="none"
          label={s.pinned}
          onToggle={() => undefined}
          open
          pinned
          preserveOrder
          rootClassName="shrink-0 p-0"
          sessions={pinned}
        />
      )}

      <SidebarSessionsSection
        {...rowActions}
        contentClassName="flex min-h-0 flex-1 flex-col gap-px pb-1.75 overflow-y-auto"
        emptyState={<p className="brain-nav-empty">{pinned.length > 0 ? s.allPinned : s.noSessions}</p>}
        footer={
          hasMore ? (
            <SidebarLoadMoreRow loading={loading} onClick={() => void actions.onLoadMoreSessions()} step={0} />
          ) : null
        }
        grouping="date"
        // Brain's "+" beside the history: a new chat (also a drag source onto a chat zone, as in classic).
        headerAction={
          <SidebarSectionAddButton
            ariaLabel={s.nav['new-session']}
            onNewSessionSplit={actions.onNewSessionSplit}
            onPlainClick={() => actions.onNewSessionInWorkspace(null)}
          />
        }
        label={s.sessions}
        onToggle={() => setSidebarRecentsOpen(!recentsOpen)}
        open={recentsOpen}
        pinned={false}
        rootClassName="min-h-0 flex-1 overflow-hidden p-0"
        sessions={recents}
      />
    </div>
  )
}
