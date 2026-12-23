/**
 * Home's last row: the journal's newest entries (each opens in the Journal) beside the recent moments of work
 * (each opens its task). Quiet on purpose — the history, below the things to act on.
 */

import { Codicon, useQuery, useValue } from '@hermes/plugin-sdk'

import { $boardSlug, $boardView, $journalFocus, fetchJournal, journalKey, useKanbanScope } from './api'
import { HOME } from './home-copy'
import { MoreLink, Panel } from './home-ui'
import { outcomeLabel, TYPE_META } from './journal-report'
import type { JournalEntry, KanbanActivity } from './types'
import { ago, Avatar, type KanbanText, useKanban, useNameOf } from './ui'

const ROWS = 4

const ROW =
  '-mx-2 flex w-[calc(100%+1rem)] cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-(--chrome-action-hover)'

const openEntry = (entry: JournalEntry | null) => {
  $journalFocus.set(entry?.path ?? null)
  $boardView.set('journal')
}

const when = (iso: string) => ago(Math.floor(new Date(iso).getTime() / 1000))

function JournalPanel() {
  const scope = useKanbanScope()
  const slug = useValue($boardSlug)
  const { data } = useQuery({ queryFn: fetchJournal, queryKey: journalKey(scope, slug), refetchInterval: 60_000 })
  const entries = data?.entries ?? []

  return (
    <Panel
      action={<MoreLink label={HOME.journal.open} onClick={() => openEntry(null)} />}
      data-home-journal=""
      icon="book"
      title={HOME.journal.title}
    >
      {entries.length ? (
        <ul className="-my-1.5 flex flex-col">
          {entries.slice(0, ROWS).map(entry => {
            const meta = TYPE_META[entry.type] ?? TYPE_META.report!

            return (
              <li key={entry.path}>
                <button className={ROW} onClick={() => openEntry(entry)} type="button">
                  <Codicon className="shrink-0" name={meta.icon} size="0.875rem" style={{ color: meta.tone }} />
                  <span className="min-w-0 flex-1 truncate text-[0.8125rem] text-foreground">{entry.title}</span>
                  {entry.outcome && (
                    <span className="shrink-0 text-[0.6875rem] text-(--ui-text-tertiary)">
                      {outcomeLabel(entry.outcome)}
                    </span>
                  )}
                  <span className="w-16 shrink-0 text-right text-[0.6875rem] text-(--ui-text-quaternary)">
                    {when(entry.date)}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="text-[0.8125rem] text-(--ui-text-tertiary)">{HOME.journal.empty}</p>
      )}
    </Panel>
  )
}

function RecentPanel({ activity, onOpen }: { activity?: KanbanActivity; onOpen: (id: string) => void }) {
  const k = useKanban()
  const nameOf = useNameOf()
  const events = activity?.events ?? []
  const verb = (kind: string) => k.overview.feed[kind as keyof KanbanText['overview']['feed']] ?? kind

  return (
    <Panel data-home-recent="" icon="history" title={HOME.recent.title}>
      {events.length ? (
        <ul className="-my-1.5 flex flex-col">
          {events.slice(0, ROWS).map(event => (
            <li key={event.id}>
              <button className={ROW} onClick={() => onOpen(event.task_id)} type="button">
                {event.actor ? (
                  <Avatar name={event.actor} size="1.125rem" />
                ) : (
                  <Codicon className="shrink-0 text-(--ui-text-tertiary)" name="pulse" size="0.875rem" />
                )}
                <span className="min-w-0 flex-1 truncate text-[0.8125rem] text-(--ui-text-tertiary)">
                  <span className="text-(--ui-text-secondary)">
                    {event.actor ? nameOf(event.actor) : k.overview.someone}
                  </span>{' '}
                  {verb(event.kind)} <span className="text-foreground">{event.task_title}</span>
                </span>
                <span className="w-16 shrink-0 text-right text-[0.6875rem] text-(--ui-text-quaternary)">
                  {ago(event.created_at)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[0.8125rem] text-(--ui-text-tertiary)">{k.overview.feedEmpty}</p>
      )}
    </Panel>
  )
}

export function HistoryRow({ activity, onOpen }: { activity?: KanbanActivity; onOpen: (id: string) => void }) {
  return (
    <div className="grid gap-3 @3xl:grid-cols-2">
      <JournalPanel />
      <RecentPanel activity={activity} onOpen={onOpen} />
    </div>
  )
}
