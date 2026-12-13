/**
 * The line over the chat bar in a project's Lead chat: which project this is, how many agents are working, and what
 * waits on you. Each part opens its page in the project panel (For you for the decisions, the tasks for the work),
 * so the chat and the panel stay one place. Nothing renders in any other chat.
 */

import { cn, Codicon, host, useComposerSession, useQuery, useValue } from '@hermes/plugin-sdk'

import { $boardSlug, $boardView, $inboxSnoozed, boardKey, type BoardView, fetchBoard, useKanbanScope } from './api'
import { useControls, useInboxExtras } from './inbox'
import { buildInbox } from './inbox-model'
import { $leadSessions, leadBoardOf, PROJECT_PANE_ID } from './lead-session'
import { PANEL } from './panel-copy'
import { ProjectMark } from './project-mark'
import { useProjectMeta } from './project-meta'

const t = PANEL.strip

const show = (view: BoardView) => () => {
  $boardView.set(view)
  host.revealPane(PROJECT_PANE_ID)
}

const PART =
  'inline-flex h-6 shrink-0 cursor-pointer items-center gap-1.5 rounded-md px-1.5 transition-colors hover:bg-(--chrome-action-hover)'

function Strip() {
  const scope = useKanbanScope()
  const slug = useValue($boardSlug)
  const meta = useProjectMeta()
  const { data: controls } = useControls()
  const extras = useInboxExtras()
  const snoozed = useValue($inboxSnoozed)

  const { data: board } = useQuery({
    queryFn: () => fetchBoard(false),
    queryKey: boardKey(scope, slug, false),
    refetchInterval: 60_000
  })

  if (!board) {
    return null
  }

  const waiting = buildInbox(board, controls, snoozed, Date.now(), extras).length
  const working = board.columns.find(col => col.name === 'running')?.tasks.length ?? 0
  const name = meta?.name || slug

  return (
    <div
      className="flex min-w-0 items-center gap-1 overflow-hidden px-1 pb-1 text-xs text-(--ui-text-secondary)"
      data-kanban-lead-strip=""
    >
      <button className={cn(PART, 'min-w-0 font-medium text-foreground')} onClick={show('overview')} type="button">
        <ProjectMark name={name} size="1rem" />
        <span className="min-w-0 truncate">{t.lead(name)}</span>
      </button>
      {working > 0 && (
        <button className={PART} onClick={show('board')} type="button">
          <span className="size-1.5 rounded-full bg-(--ui-blue) shadow-[0_0_0_3px_color-mix(in_srgb,var(--ui-blue)_18%,transparent)]" />
          {t.working(working)}
        </button>
      )}
      <button
        className={cn(PART, waiting > 0 ? 'font-medium text-(--kanban-gold)' : 'text-(--ui-text-tertiary)')}
        onClick={show(waiting > 0 ? 'inbox' : 'overview')}
        type="button"
      >
        <Codicon name={waiting > 0 ? 'bell-dot' : 'check'} size="0.75rem" />
        {waiting > 0 ? t.waiting(waiting) : t.calm}
      </button>
      <button
        aria-label={t.show}
        className={cn(PART, 'ml-auto px-1 text-(--ui-text-tertiary)')}
        onClick={show('overview')}
        title={t.show}
        type="button"
      >
        <Codicon name="layout-sidebar-right" size="0.8rem" />
      </button>
    </div>
  )
}

/** Renders only in a Lead chat whose project is the open one. */
export function LeadStrip() {
  const { storedSessionId } = useComposerSession()
  const map = useValue($leadSessions)
  const slug = useValue($boardSlug)
  const lead = leadBoardOf(storedSessionId, map)

  return lead && lead === slug ? <Strip /> : null
}
