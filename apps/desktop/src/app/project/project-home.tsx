/**
 * A project's page: what an empty chat in the project shows. It looks like any new chat (the project's name is already
 * in the window's top row), with the project's cards beside it, so writing there starts a new conversation in the
 * project.
 */

import { useStore } from '@nanostores/react'
import { atom } from 'nanostores'
import type { ReactNode } from 'react'
import { useNavigate } from 'react-router'

import { type ComposerTarget, requestComposerInsert } from '@/app/chat/composer/focus'
import { latestProjectSessions } from '@/app/chat/sidebar/projects/model'
import { sessionRecency, type SidebarProjectTree } from '@/app/chat/sidebar/projects/workspace-groups'
import { useEnteredProjectSessions } from '@/app/chat/sidebar/use-entered-project-sessions'
import { Codicon } from '@/components/ui/codicon'
import { PROJECT_PANEL_AREA } from '@/contrib/project-panel'
import { useContributions } from '@/contrib/react/use-contributions'
import { sessionTitle } from '@/lib/chat-runtime'
import { $projectTree, projectIdForCwd, projectRootCwd } from '@/store/projects'
import { $companionChats } from '@/store/side-chat'
import { isAuxiliaryWindow } from '@/store/windows'

import { openSession } from '../open-session'

import { PROJECT } from './copy'
import { type ProjectPanelTab, ProjectPanelTabs, ProjectSetup } from './project-setup'

const H = PROJECT.home

/** The project an empty chat should show as its page, if any: a named project, in a chat that has no messages and is
 *  not still loading them. A chat beside a page is too narrow for it and is about that page. */
export function useProjectPage(input: {
  cwd: string
  loading: boolean
  messagesEmpty: boolean
  routeMismatch: boolean
  storedSessionId: null | string
}): null | SidebarProjectTree {
  const tree = useStore($projectTree)
  const companions = useStore($companionChats)
  const empty = input.messagesEmpty && !input.loading && !input.routeMismatch && !isAuxiliaryWindow()

  if (!empty || (input.storedSessionId && companions.includes(input.storedSessionId))) {
    return null
  }

  const id = projectIdForCwd(input.cwd || '')
  const project = tree.find(node => node.id === id)

  return project && !project.isAuto && !project.isNoProject ? project : null
}

const dayFormat = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' })
const timeFormat = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' })

/** A time today, a date before that. */
export function recentStamp(seconds: number, now = new Date()): string {
  const when = new Date(seconds * 1000)

  return when.toDateString() === now.toDateString() ? timeFormat.format(when) : dayFormat.format(when)
}

function RecentList({
  compact = false,
  project,
  storedSessionId
}: {
  compact?: boolean
  project: SidebarProjectTree
  storedSessionId: null | string
}) {
  const navigate = useNavigate()
  const tree = useStore($projectTree)
  const loaded = useEnteredProjectSessions(project.id, true, tree, 'project-page').project

  const source = loaded
    ? latestProjectSessions(loaded, 30)
    : (project.previewSessions ?? latestProjectSessions(project, 30))

  const rows = source.filter(session => session.id !== storedSessionId && (session.message_count ?? 1) > 0)

  return (
    <section className={compact ? 'px-1' : 'mt-7'}>
      <h2 className="text-[0.8125rem] text-(--ui-text-tertiary)">{H.recent}</h2>
      {rows.length === 0 ? (
        <p className="mt-3 text-[0.8125rem] text-(--ui-text-tertiary)">{H.noRecent}</p>
      ) : (
        <ul className="mt-1.5 flex flex-col">
          {rows.map(session => (
            <li className="border-b border-(--ui-stroke-tertiary)" key={session.id}>
              <button
                className="flex w-full cursor-pointer items-center gap-2.5 rounded-md px-1 py-2.5 text-left transition-colors hover:bg-(--chrome-action-hover)"
                onClick={() => openSession(session.id, navigate)}
                type="button"
              >
                <Codicon className="shrink-0 text-(--ui-text-tertiary)" name="comment-discussion" size="0.875rem" />
                <span className="min-w-0 flex-1 truncate text-[0.875rem] text-foreground">{sessionTitle(session)}</span>
                <span className="shrink-0 text-[0.75rem] text-(--ui-text-tertiary)">
                  {recentStamp(sessionRecency(session))}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/** Holds the chat's thread and composer, with the project's cards at their right on a project's page. Always the same
 *  two boxes, so the thread and the composer are never remounted when a chat stops being empty. */
export function ProjectPageFrame({
  children,
  composerTarget,
  project
}: {
  children: ReactNode
  composerTarget: ComposerTarget
  project: null | SidebarProjectTree
}) {
  // A plugin drawing the project's panel in the side panel takes the rail's place.
  const rail = useContributions(PROJECT_PANEL_AREA).length === 0

  return (
    <div className="@container/project flex min-h-0 max-w-full flex-1">
      <div className="relative flex min-h-0 min-w-0 flex-1 flex-col">{children}</div>
      {project && rail && (
        <aside
          aria-label={PROJECT.hub}
          className="hidden w-84 shrink-0 overflow-y-auto pt-2 pr-4 pb-4 @[50rem]/project:block"
          data-project-rail={project.id}
        >
          <ProjectSidePanel
            onDraft={draft => requestComposerInsert(draft, { target: composerTarget })}
            project={project}
            storedSessionId={null}
          />
        </aside>
      )}
    </div>
  )
}

/** Opens on Setup: the page's left already lists the recent chats. Kept while the app runs, for every project. */
const $panelTab = atom<ProjectPanelTab>('setup')

/** The project's panel, beside its page or hanging from the project bar: Overview (its recent chats) and Setup. */
export function ProjectSidePanel({
  onDraft,
  project,
  storedSessionId
}: {
  onDraft: (draft: string) => void
  project: SidebarProjectTree
  storedSessionId: null | string
}) {
  const tab = useStore($panelTab)

  return (
    <div className="flex flex-col gap-3" data-project-panel="">
      <ProjectPanelTabs onChange={next => $panelTab.set(next)} value={tab} />
      {tab === 'overview' ? (
        <RecentList compact project={project} storedSessionId={storedSessionId} />
      ) : (
        <ProjectSetup folder={projectRootCwd(project) || null} onDraft={onDraft} />
      )}
    </div>
  )
}
