/**
 * The body of a decision, written for someone seeing it for the first time: the question itself, large, with why
 * it needs you under it; what each way out leads to, side by side; its report (long ones fold, with a button to
 * read them whole) and the files it attached (a PDF downloads with one press). The decision follows under it.
 */

import { Button, cn, Codicon, MessageTextContent, useQuery, useValue } from '@hermes/plugin-sdk'
import { type ReactNode, useState } from 'react'

import { $boardSlug, fetchTask, pluginOs, taskKey, useKanbanScope } from './api'
import { DECISION } from './decision-copy'
import { parseDecision } from './decision-model'
import { KIND_META } from './inbox-card'
import { FOR_YOU, INBOX } from './inbox-copy'
import type { InboxItem } from './inbox-model'
import type { KanbanAttachment } from './types'

/** The kinds that are a task waiting on the owner's word; the rest keep their one-line body. */
export const DECISION_KINDS = new Set(['blocked', 'question', 'review'])

const LABEL = 'text-[0.6875rem] font-semibold tracking-[0.06em] text-(--ui-text-tertiary) uppercase'

/** A titled part of the decision, below the strip. */
function Block({ children, title }: { children: ReactNode; title: string }) {
  return (
    <section className="flex flex-col gap-2.5">
      <h4 className={LABEL}>{title}</h4>
      <div className="min-w-0">{children}</div>
    </section>
  )
}

export interface GlanceCell {
  label: string
  text: string
  /** Takes the whole row: the ask and the reason read as sentences, not as half-width snippets. */
  wide?: boolean
}

/** The decision at a glance: labelled cells in a hairline grid, two to a row when the column has room for it. */
export function Glance({ cells }: { cells: GlanceCell[] }) {
  return (
    <div className="@container">
      <dl
        className={cn('grid gap-2', cells.length > 1 && '@md:grid-cols-2')}
        data-foryou-glance=""
      >
        {cells.map(cell => (
          <div
            className={cn(
              'flex min-w-0 flex-col gap-1.5 rounded-[0.625rem] bg-(--ui-bg-quinary) px-4 py-3',
              (cell.wide || cells.length === 1) && '@md:col-span-2'
            )}
            key={cell.label}
          >
            <dt className={LABEL}>{cell.label}</dt>
            <dd className="line-clamp-5 text-[0.875rem] leading-relaxed whitespace-pre-line text-foreground">
              {cell.text}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

const sizeLabel = (bytes?: null | number) =>
  bytes
    ? bytes >= 1_048_576
      ? `${(bytes / 1_048_576).toFixed(1)} MB`
      : `${Math.max(1, Math.round(bytes / 1024))} KB`
    : ''

function FileRow({
  attachment,
  onDownload
}: {
  attachment: KanbanAttachment
  onDownload: (path: string, name: string) => Promise<void>
}) {
  const path = attachment.stored_path?.trim()
  const pdf = /\.pdf$/i.test(attachment.filename)
  const reveal = pluginOs()?.revealPath

  return (
    <li className="flex items-center gap-2.5 py-2.5">
      <Codicon className="text-(--ui-text-tertiary)" name={pdf ? 'file-pdf' : 'file'} size="1.2rem" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[0.875rem] font-medium text-foreground">{attachment.filename}</span>
        <span className="text-[0.75rem] text-(--ui-text-tertiary)">
          {[pdf ? DECISION.file.pdf : '', sizeLabel(attachment.size)].filter(Boolean).join(' · ')}
        </span>
      </span>
      <Button disabled={!path} onClick={() => void onDownload(path!, attachment.filename)} size="sm" variant="outline">
        <Codicon name="cloud-download" size="0.8rem" />
        {DECISION.file.download}
      </Button>
      {reveal && path && (
        <Button onClick={() => void reveal(path)} size="sm" variant="ghost">
          <Codicon name="folder-opened" size="0.8rem" />
          {DECISION.file.show}
        </Button>
      )}
    </li>
  )
}

/** The files the agent attached to this card; nothing at all when there are none. */
export function DecisionFiles({ taskId }: { taskId: string }) {
  const scope = useKanbanScope()
  const slug = useValue($boardSlug)

  const { data } = useQuery({
    queryFn: () => fetchTask(taskId),
    queryKey: taskKey(scope, slug, taskId),
    refetchInterval: 30_000
  })

  const files = data?.attachments ?? []

  if (!files.length || !data) {
    return null
  }

  return (
    <Block title={INBOX.block.files}>
      <ul className="flex flex-col divide-y divide-(--ui-stroke-tertiary) border-y border-(--ui-stroke-tertiary)">
        {files.map(file => (
          <FileRow attachment={file} key={file.id} onDownload={data.downloadAttachment} />
        ))}
      </ul>
    </Block>
  )
}

/** A long report folds to a few lines with a button to read it whole; a short one is just shown. */
const LONG_REPORT = 320

function Report({ text }: { text: string }) {
  const [open, setOpen] = useState(false)
  const long = text.length > LONG_REPORT || text.split('\n').length > 5

  return (
    <Block title={INBOX.block.report}>
      <div
        className={cn(
          'relative text-[0.9375rem] leading-relaxed text-(--ui-text-secondary) [&_.aui-md>:first-child]:mt-0 [&_.aui-md>:last-child]:mb-0',
          long && !open && 'max-h-44 overflow-hidden'
        )}
        data-selectable-text="true"
      >
        <MessageTextContent media={false} text={text} />
        {long && !open && (
          <span
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-linear-to-t from-(--ui-surface-background) to-transparent"
          />
        )}
      </div>
      {long && (
        <button
          className="mt-2 cursor-pointer text-[0.8125rem] font-medium text-foreground underline-offset-2 hover:underline"
          onClick={() => setOpen(value => !value)}
          type="button"
        >
          {open ? INBOX.hideReport : INBOX.readReport}
        </button>
      )}
    </Block>
  )
}

/** The question at the heart of the decision: what the agent asks, in large type, and why it is yours to settle. */
function Question({ ask, kind, why }: { ask: string; kind: 'blocked' | 'question' | 'review'; why: string }) {
  const meta = KIND_META[kind]

  return (
    <section className="flex flex-col gap-3 rounded-xl bg-(--ui-bg-quinary) px-5 py-4" data-foryou-glance="">
      <h4 className={cn(LABEL, 'flex items-center gap-1.5')}>
        <Codicon name={meta.icon} size="0.75rem" style={{ color: meta.tone }} />
        {FOR_YOU.glance.ask}
      </h4>
      <p className="text-[1.0625rem] leading-relaxed whitespace-pre-line text-foreground" data-selectable-text="true">
        {ask}
      </p>
      <div className="flex flex-col gap-1 border-t border-(--ui-stroke-tertiary) pt-3">
        <h4 className={LABEL}>{FOR_YOU.glance.why}</h4>
        <p className="text-[0.8125rem] leading-relaxed text-(--ui-text-secondary)">{why}</p>
      </div>
    </section>
  )
}

/** The two ways out, side by side: the one the buttons take first, then the other. */
function Outcomes({ cells }: { cells: GlanceCell[] }) {
  return (
    <div className="@container">
      <dl className="grid gap-2 @md:grid-cols-2">
        {cells.map((cell, index) => (
          <div className="flex min-w-0 gap-3 rounded-xl border border-(--ui-stroke-tertiary) px-4 py-3" key={cell.label}>
            <span
              className={cn(
                'mt-0.5 grid size-6 shrink-0 place-items-center rounded-full',
                index === 0 ? 'bg-(--ui-green)/14 text-(--ui-green)' : 'bg-(--ui-bg-quaternary) text-(--ui-text-tertiary)'
              )}
            >
              <Codicon name={index === 0 ? 'check' : 'history'} size="0.75rem" />
            </span>
            <span className="flex min-w-0 flex-col gap-1">
              <dt className={LABEL}>{cell.label}</dt>
              <dd className="text-[0.8125rem] leading-relaxed text-(--ui-text-secondary)">{cell.text}</dd>
            </span>
          </div>
        ))}
      </dl>
    </div>
  )
}

/** What each way out of the decision leads to, in the agent's words when it wrote them. */
function outcomes(kind: 'blocked' | 'question' | 'review', said: { approve: string; decline: string }): GlanceCell[] {
  const g = FOR_YOU.glance

  if (kind === 'review') {
    return [
      { label: g.ifApprove, text: said.approve || INBOX.choice.approve },
      { label: g.ifChanges, text: said.decline || INBOX.choice.changes }
    ]
  }

  return kind === 'question'
    ? [
        { label: g.ifAnswer, text: INBOX.choice.answer },
        { label: g.meanwhile, text: g.waitsQuestion }
      ]
    : [
        { label: g.ifUnblock, text: INBOX.choice.unblock },
        { label: g.meanwhile, text: g.waitsBlocked }
      ]
}

export function DecisionDetails({ item }: { item: InboxItem }) {
  const task = item.task!
  const kind = item.kind as 'blocked' | 'question' | 'review'
  const scope = useKanbanScope()
  const slug = useValue($boardSlug)
  // The board's card carries only the first lines of the summary; the decision reads the whole of it.
  const { data } = useQuery({ queryFn: () => fetchTask(task.id), queryKey: taskKey(scope, slug, task.id) })
  const full = data?.task
  const read = parseDecision(full?.latest_summary || task.latest_summary || full?.body || task.body)
  // A question the agent wrote without labels is the ask itself, not a report.
  const parsed = kind === 'question' && !read.ask ? { ...read, ask: read.report, report: '' } : read
  const why = parsed.why || (item.heldBy ? DECISION.noWhy.heldBy(item.heldBy) : '')
  const fallbackWhy = kind === 'blocked' ? DECISION.noWhy.blocked(task.block_kind) : DECISION.noWhy[kind]

  return (
    <div className="flex flex-col gap-5" data-decision-details="">
      <Question ask={parsed.ask || DECISION.noAsk[kind]} kind={kind} why={why || fallbackWhy} />
      <Outcomes cells={outcomes(kind, parsed)} />
      {parsed.report && <Report text={parsed.report} />}
      <DecisionFiles taskId={task.id} />
    </div>
  )
}
