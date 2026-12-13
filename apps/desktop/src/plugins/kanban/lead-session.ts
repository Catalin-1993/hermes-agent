/**
 * The project's Lead: one ordinary Hermes chat per project, run by the board's orchestrator profile. It is the
 * same chat and the same composer as any new conversation; the only thing that makes it the project's is its
 * working folder, whose `.hermes.md` (the brief, written once when the chat is made) Hermes loads into the system
 * prompt as project context, so the chat starts empty and its cached prefix never moves. The board → session map lives in the plugin's storage, per
 * connection, so the Projects entry always reopens the same conversation.
 */

import { atom, host, type PluginStorage, queryClient } from '@hermes/plugin-sdk'

import {
  $boardSlug,
  $boardView,
  boardsKey,
  fetchBoards,
  fetchOrchestration,
  kanbanConnectionScope,
  orchestrationKey,
  writeLeadBrief
} from './api'

const STORAGE_KEY = 'leadSessions'

/** `${connection scope}::${board slug}` → stored session id. */
export const $leadSessions = atom<Record<string, string>>({})

let store: null | PluginStorage = null

export function bindLeadSessions(storage: PluginStorage): () => void {
  store = storage
  const saved = storage.get<unknown>(STORAGE_KEY, {})
  $leadSessions.set(saved && typeof saved === 'object' ? (saved as Record<string, string>) : {})
  const stop = $leadSessions.listen(map => storage.set(STORAGE_KEY, map))

  return () => {
    stop()
    store = null
  }
}

const leadKey = (slug: string) => `${kanbanConnectionScope()}::${slug}`

function remember(slug: string, storedId: null | string) {
  const next = { ...$leadSessions.get() }

  if (storedId) {
    next[leadKey(slug)] = storedId
  } else {
    delete next[leadKey(slug)]
  }

  $leadSessions.set(next)
}

/** The board a stored session leads, or null when it is not a project's Lead. */
export function leadBoardOf(storedId: null | string, map = $leadSessions.get()): null | string {
  if (!storedId) {
    return null
  }

  const prefix = `${kanbanConnectionScope()}::`

  for (const [key, id] of Object.entries(map)) {
    if (id === storedId && key.startsWith(prefix)) {
      return key.slice(prefix.length)
    }
  }

  return null
}

export interface LeadProject {
  description?: string
  name: string
  slug: string
}

export const leadTitle = (project: LeadProject) => `${project.name} · Lead`

/** What the Lead is told once, before the first word: model-facing, never painted. */
export function leadBrief(project: LeadProject): string {
  const about = project.description?.trim()

  return [
    `You are the Lead of the project "${project.name}". Its Kanban board slug is "${project.slug}".`,
    `Pass board="${project.slug}" on every kanban tool call you make in this conversation.`,
    'The user runs the whole project from this chat. Turn what they ask into tasks for the right team member,',
    'route instructions to the task they belong to (a comment on it), answer questions from the board, and say',
    'plainly what you did. Decisions an agent is waiting on, the progress, the active tasks, the context files,',
    'the rules, the budget, the journal and the automations are all on the project panel beside this chat:',
    'point there instead of repeating long lists. When the user asks for something recurring, offer to set it up',
    `as an automation (a scheduled job) whose name starts with "${project.name} · ".`,
    'Reply in the language the user writes in.',
    about ? `About the project: ${about}` : ''
  ]
    .filter(Boolean)
    .join('\n')
}

interface CreateResult {
  session_id?: string
  stored_session_id?: string
}

async function create(project: LeadProject, profile: string): Promise<string> {
  const { cwd } = await writeLeadBrief(project.slug, `# Project Lead\n\n${leadBrief(project)}\n`)

  const res = await host.request<CreateResult>('session.create', {
    cwd,
    cwd_explicit: true,
    follow_profile_config: true,
    profile,
    title: leadTitle(project)
  })

  const id = String(res?.stored_session_id || '')

  if (!id) {
    throw new Error('The project chat could not be created.')
  }

  // session.create is lazy: the title write makes the row now, so the chat opens instead of 404-ing.
  if (res.session_id) {
    await host.request('session.title', { session_id: res.session_id, title: leadTitle(project) })
  }

  remember(project.slug, id)

  return id
}

/** Open the project's Lead chat, creating it the first time. A remembered chat that no longer opens is replaced. */
export async function openLead(project: LeadProject, profile: string): Promise<void> {
  const known = $leadSessions.get()[leadKey(project.slug)]
  const options = { profile, tabTitle: leadTitle(project) }

  if (known) {
    try {
      await host.openSession(known, options)

      return
    } catch {
      remember(project.slug, null)
    }
  }

  await host.openSession(await create(project, profile), options)
}

/** The side panel's pane id (the plugin's `project` pane, prefixed by `register`). */
export const PROJECT_PANE_ID = 'kanban:project'

let inflight: null | { key: string; run: Promise<LeadProject | null> } = null

/** Open the Lead of a project (the open one when no slug is given), run by the board's orchestrator, and show the
 *  project panel beside it. Null when there is no project yet. One call
 *  per project is in flight at a time. */
export function openLeadFor(slug?: string): Promise<LeadProject | null> {
  const key = slug ?? ''

  if (inflight?.key !== key) {
    const run = resolveAndOpen(slug).finally(() => {
      if (inflight?.run === run) {
        inflight = null
      }
    })

    inflight = { key, run }
  }

  return inflight.run
}

async function resolveAndOpen(slug?: string): Promise<LeadProject | null> {
  const scope = kanbanConnectionScope()
  const boards = await queryClient.fetchQuery({ queryFn: fetchBoards, queryKey: boardsKey(scope), staleTime: 10_000 })
  const wanted = slug || $boardSlug.get() || boards.current
  const meta = boards.boards.find(board => board.slug === wanted) ?? boards.boards[0]

  if (!meta) {
    return null
  }

  $boardSlug.set(meta.slug)
  // Opening a project starts on its Home, wherever the panel was left.
  $boardView.set('overview')

  const orchestration = await queryClient.fetchQuery({
    queryFn: fetchOrchestration,
    queryKey: orchestrationKey(scope),
    staleTime: 30_000
  })

  const project = { description: meta.description ?? '', name: meta.name || meta.slug, slug: meta.slug }
  await openLead(project, orchestration.resolved_orchestrator_profile || host.state.profile.get())
  host.revealPane(PROJECT_PANE_ID)

  return project
}

/** Forget a project's Lead (the project was deleted). The chat itself stays in the history. */
export function forgetLead(slug: string) {
  if (store) {
    remember(slug, null)
  }
}
