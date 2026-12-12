/**
 * For you's right-hand panel: the conversation with the agent about the open item, then the decision. The
 * conversation is the task's own thread (its comments and work events, and the agent's result once it is done),
 * drawn the way the app's chat draws a conversation, with the app's own chat bar (`EmbeddedChatBar`) to write in.
 * A message is a comment on the task, kept with it; the agent reads it when it works on the task. The bar's model
 * menu sets the model the agent uses for this task (the drawer's per-task model).
 */

import {
  cn,
  type EmbeddedChatAttachment,
  EmbeddedChatBar,
  type EmbeddedModel,
  MessageTextContent,
  useQuery,
  useQueryClient,
  useValue
} from '@hermes/plugin-sdk'
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react'

import { $boardSlug, addComment, fetchTask, patchTask, taskKey, uploadAttachment, useKanbanScope } from './api'
import { CHAT } from './chat-copy'
import {
  answerCount,
  answerLine,
  type ChatLine,
  isAnswered,
  isEchoed,
  type Pending,
  STALE_MS,
  threadLines,
  waitingPhase
} from './chat-model'
import { startsGroup, Waiting } from './chat-parts'
import { FOR_YOU } from './inbox-copy'
import type { InboxItem } from './inbox-model'
import { overridePatch } from './model-override'
import type { KanbanTask } from './types'
import { ago, Avatar, errText, useKanban } from './ui'

/** The bar's dock height, so the last message stays clear of it whatever the bar's size. */
function useDockHeight() {
  const box = useRef<HTMLDivElement>(null)
  const [height, setHeight] = useState(0)

  useLayoutEffect(() => {
    const dock = box.current?.querySelector<HTMLElement>('[data-slot="composer-dock"]')

    if (!dock) {
      return
    }

    const observer = new ResizeObserver(() => setHeight(dock.offsetHeight))

    observer.observe(dock)

    return () => observer.disconnect()
  }, [])

  return { box, height }
}

const TEXT = 'wrap-anywhere text-[length:var(--conversation-text-font-size)] leading-(--dt-line-height) text-foreground'

function Message({ head, line }: { head: boolean; line: ChatLine }) {
  const k = useKanban()

  if (line.kind === 'event') {
    return (
      <div className="self-center py-0.5 text-[0.6875rem] text-(--ui-text-quaternary)">
        {k.overview.feed[line.event]} · {ago(line.at)}
      </div>
    )
  }

  if (line.mine) {
    return (
      <div className={cn('flex flex-col items-end gap-1', head && 'mt-2')}>
        <div
          className={cn(
            'standalone-glass w-full rounded-xl border bg-(--dt-user-bubble) px-3 py-2 text-left whitespace-pre-wrap',
            TEXT
          )}
          data-selectable-text="true"
        >
          {line.body}
        </div>
        <span className="text-[0.6875rem] text-(--ui-text-quaternary)">{ago(line.at)}</span>
      </div>
    )
  }

  return (
    <div className={cn('flex flex-col gap-1', head && 'mt-2')}>
      {head && (
        <span className="flex items-center gap-1.5 text-[0.6875rem] text-(--ui-text-tertiary)">
          <Avatar name={line.author} size="1rem" />
          <span className="font-medium text-(--ui-text-secondary)">{line.author}</span>
          <span className="text-(--ui-text-quaternary)">· {ago(line.at)}</span>
        </span>
      )}
      <div
        className={cn(TEXT, '[&_.aui-md>:first-child]:mt-0 [&_.aui-md>:last-child]:mb-0')}
        data-selectable-text="true"
      >
        <MessageTextContent media={false} text={line.body} />
      </div>
    </div>
  )
}

/** What a chip adds to the words: a picked file or link as the chat would write it; an image held in memory goes
 *  up as one of the task's files instead. */
const chipText = (chips: EmbeddedChatAttachment[]) =>
  chips
    .filter(chip => !chip.dataUrl)
    .map(chip => chip.refText || chip.path || '')
    .filter(Boolean)
    .join(' ')

function decodeDataUrl(dataUrl: string): { bytes: ArrayBuffer; type?: string } {
  const [head = '', body = ''] = dataUrl.split(',', 2)
  const raw = head.endsWith(';base64') ? atob(body) : decodeURIComponent(body)

  return { bytes: Uint8Array.from(raw, char => char.charCodeAt(0)).buffer, type: /^data:([^;,]+)/.exec(head)?.[1] }
}

async function uploadImages(taskId: string, chips: EmbeddedChatAttachment[]) {
  for (const chip of chips.filter(entry => entry.dataUrl)) {
    const { bytes, type } = decodeDataUrl(chip.dataUrl!)

    await uploadAttachment(taskId, { bytes, contentType: type, filename: chip.label || 'image.png' })
  }
}

function Conversation({ task }: { task: KanbanTask }) {
  const qc = useQueryClient()
  const scope = useKanbanScope()
  const slug = useValue($boardSlug)
  const { box, height } = useDockHeight()
  const scroller = useRef<HTMLDivElement>(null)
  const [pending, setPending] = useState<Pending[]>([])
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState('')
  const now = Date.now()
  const waitingOn = pending.some(item => now - item.at < STALE_MS)

  const { data } = useQuery({
    queryFn: () => fetchTask(task.id),
    queryKey: taskKey(scope, slug, task.id),
    refetchInterval: waitingOn ? 3000 : 30_000
  })

  const answer = data ? answerLine(task.id, data.task) : null
  const thread = data ? threadLines(task.id, data.comments ?? [], data.events ?? []) : []
  const lines = answer ? [...thread, answer].sort((a, b) => a.at - b.at) : thread
  const open = pending.filter(item => now - item.at < STALE_MS && !isAnswered(item, lines))

  const painted: ChatLine[] = open
    .filter(item => !isEchoed(item, lines))
    .map(item => ({
      at: Math.floor(item.at / 1000),
      author: 'you',
      body: item.text,
      id: `pending:${item.at}`,
      kind: 'message' as const,
      mine: true,
      taskId: task.id
    }))

  const shown = [...lines, ...painted]
  const agent = task.assignee ?? ''

  const phase =
    open.length && agent ? CHAT.phase[waitingPhase(data?.task.status ?? task.status, now - open[0]!.at)](agent) : ''

  // New lines scroll into view, as the chat does. A block body on purpose: an effect's return value is its cleanup.
  useEffect(() => {
    const element = scroller.current

    if (element) {
      element.scrollTop = element.scrollHeight
    }
  }, [shown.length, phase])

  // The per-task model lives on the task's full record (the drawer's), not on the board's card.
  const full = data?.task

  const model: EmbeddedModel | null = full?.model_override
    ? { model: full.model_override, provider: full.provider_override ?? '' }
    : null

  const pickModel = async (next: EmbeddedModel | null) => {
    await patchTask(
      task.id,
      overridePatch({ effort: full?.reasoning_effort ?? '', model: next?.model ?? '', provider: next?.provider ?? '' })
    )
    void qc.invalidateQueries({ queryKey: taskKey(scope, slug, task.id) })
  }

  const send = async (text: string, chips: EmbeddedChatAttachment[]) => {
    const message = [text.trim(), chipText(chips)].filter(Boolean).join(' ')

    if ((!message && !chips.length) || busy) {
      return false
    }

    const at = Date.now()
    setBusy(true)
    setFailed('')

    if (message) {
      setPending(current => [...current, { agent, at, seen: answerCount(lines), taskId: task.id, text: message }])
    }

    try {
      await uploadImages(task.id, chips)

      if (message) {
        await addComment(task.id, message)
      }

      void qc.invalidateQueries({ queryKey: taskKey(scope, slug, task.id) })

      return true
    } catch (error) {
      setPending(current => current.filter(item => item.at !== at))
      setFailed(errText(error))

      return false
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="relative min-h-0 flex-1" data-foryou-conversation={task.id}>
      <div
        className="absolute inset-0 flex flex-col gap-2 overflow-y-auto px-4 pt-4"
        ref={scroller}
        style={{ paddingBottom: height + 16 }}
      >
        {shown.length ? (
          shown.map((line, index) => (
            <Message head={startsGroup(line, shown[index - 1])} key={`${line.taskId}:${line.id}`} line={line} />
          ))
        ) : (
          <p className="m-auto max-w-64 text-center text-[0.8125rem] text-(--ui-text-tertiary)">
            {FOR_YOU.chat.empty(agent || FOR_YOU.chat.theAgent)}
          </p>
        )}
        {phase && <Waiting agent={agent} text={phase} />}
        {failed && <p className="text-[0.75rem] text-(--ui-red)">{failed}</p>}
      </div>
      <div className="pointer-events-none absolute inset-0 z-10" data-nodrag="" ref={box}>
        <div className="pointer-events-auto">
          <EmbeddedChatBar
            busy={busy}
            id={`kanban:foryou:${task.id}`}
            model={model}
            onCancel={() => setBusy(false)}
            onSelectModel={next => void pickModel(next)}
            onSubmit={send}
          />
        </div>
      </div>
    </div>
  )
}

/** The panel: who the conversation is with, the thread and the bar, then the decision with what it does. */
export function AgentChat({ decision, item }: { decision: ReactNode; item: InboxItem }) {
  const agent = item.task?.assignee || item.agent

  return (
    <aside
      className="flex h-full min-h-[34rem] min-w-0 flex-col overflow-hidden rounded-xl border border-(--ui-stroke-tertiary) bg-(--ui-bg-elevated)"
      data-foryou-chat=""
    >
      <header className="flex shrink-0 items-center gap-2.5 border-b border-(--ui-stroke-tertiary) px-4 py-3">
        {agent && <Avatar name={agent} size="1.75rem" />}
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-[0.8125rem] font-semibold text-foreground">
            {FOR_YOU.chat.title(agent || FOR_YOU.chat.theAgent)}
          </span>
          <span className="truncate text-[0.6875rem] text-(--ui-text-tertiary)">
            {item.task ? FOR_YOU.chat.hint : FOR_YOU.chat.noTask}
          </span>
        </span>
      </header>
      {item.task ? <Conversation key={item.task.id} task={item.task} /> : <div className="flex-1" />}
      <footer className="flex shrink-0 flex-col gap-2.5 border-t border-(--ui-stroke-tertiary) px-4 py-3.5">
        {decision}
      </footer>
    </aside>
  )
}
