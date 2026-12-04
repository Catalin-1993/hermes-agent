/**
 * The Automations chat bar: the owner says what they want and how, and the active model makes it — a simple
 * scheduled job or a full workflow, or a change to the workflow open on the page. It is the app's own chat bar,
 * as Ideas (Whiteboard) and Kanban's Chat draw it: the choices sit quietly above it (Let it choose · Scheduled job
 * · Full workflow), and the bar's row is + (files, images), the words, the mic and send. While the model works,
 * the row says so and offers Stop.
 *
 * A new automation is created and opened; a change to the open one is one undoable edit, saved like any other.
 * The conversation (`$history`) lasts while the app is open, so "make it 8 instead" follows what came before,
 * also across the step from the empty page to the first workflow.
 */

import {
  atom,
  cn,
  Codicon,
  host,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Textarea,
  Tip,
  useValue
} from '@hermes/plugin-sdk'
import { type ChangeEvent, useRef, useState } from 'react'

import { MenuItem } from './add-menu'
import {
  assist,
  type AssistMode,
  type AssistResult,
  type AssistTurn,
  createWorkflowFrom,
  type WorkflowDetail,
  type WorkflowDoc
} from './api'
import { COPY, useWorkflowsLanguage } from './copy'
import { canDictate, DictationBar, MicButton, useDictation } from './dictation'

const MODES: readonly AssistMode[] = ['auto', 'job', 'workflow']
const MAX_FILES = 8
const MAX_BYTES = 8 * 1024 * 1024
const HISTORY = 12

interface Attached {
  data_url: string
  image: boolean
  name: string
}

/** The words exchanged with the bar, oldest first. */
const $history = atom<AssistTurn[]>([])
/** The bar's last answer, shown above it until the owner dismisses it or asks again. */
const $reply = atom<null | { error: boolean; text: string }>(null)
const $mode = atom<AssistMode>('auto')

const SOFT_ROUND =
  'grid size-7 shrink-0 cursor-pointer place-items-center rounded-full text-(--ui-text-tertiary) transition-colors hover:bg-(--chrome-action-hover) hover:text-foreground disabled:cursor-default disabled:opacity-40'

const errorText = (error: unknown) => (error instanceof Error ? error.message : String(error))

const readDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error ?? new Error('read'))
    reader.readAsDataURL(file)
  })

function Choices() {
  const mode = useValue($mode)
  const texts = COPY.automations.chat

  return (
    <div className="flex min-w-0 items-center gap-0.5 px-1.5" role="radiogroup">
      {MODES.map(id => (
        <button
          aria-checked={mode === id}
          className={cn(
            'h-5 shrink-0 cursor-pointer rounded-full px-2 text-[0.65625rem] transition-colors',
            mode === id
              ? 'bg-[color-mix(in_srgb,var(--ui-text-primary)_10%,transparent)] text-(--ui-text-primary)'
              : 'text-(--ui-text-tertiary) hover:bg-[color-mix(in_srgb,var(--ui-text-primary)_6%,transparent)] hover:text-(--ui-text-primary)'
          )}
          key={id}
          onClick={() => $mode.set(id)}
          role="radio"
          type="button"
        >
          {texts.modes[id]}
        </button>
      ))}
      <span className="ml-1 truncate text-[0.65625rem] text-(--ui-text-quaternary)">{texts.enterHint}</span>
    </div>
  )
}

function Reply() {
  const reply = useValue($reply)

  if (!reply) {
    return null
  }

  return (
    <div
      aria-live="polite"
      className={cn(
        'mx-1 flex items-start gap-2 rounded-[10px] border px-3 py-2 text-[0.78125rem] leading-relaxed',
        reply.error
          ? 'border-[color-mix(in_srgb,var(--ui-red)_35%,transparent)] text-(--ui-text-primary)'
          : 'border-(--card-stroke) bg-(--card-surface) text-(--ui-text-secondary)'
      )}
      role="status"
    >
      <Codicon
        className={cn('mt-0.5 shrink-0', reply.error ? 'text-(--ui-red)' : 'text-(--ui-text-tertiary)')}
        name={reply.error ? 'error' : 'sparkle'}
        size="0.8125rem"
      />
      <span className="min-w-0 flex-1 whitespace-pre-wrap">{reply.text}</span>
      <button
        aria-label={COPY.automations.chat.dismiss}
        className="grid size-5 shrink-0 cursor-pointer place-items-center rounded-full text-(--ui-text-tertiary) hover:bg-(--chrome-action-hover) hover:text-foreground"
        onClick={() => $reply.set(null)}
        type="button"
      >
        <Codicon name="close" size="0.6875rem" />
      </button>
    </div>
  )
}

function Files({ files, onRemove }: { files: Attached[]; onRemove: (index: number) => void }) {
  return (
    <div className="flex flex-wrap gap-1 pb-1">
      {files.map((file, index) => (
        <span
          className="inline-flex h-6 max-w-48 items-center gap-1 rounded-full bg-(--chrome-action-hover) pr-0.5 pl-2 text-[0.6875rem] text-(--ui-text-secondary)"
          key={`${file.name}:${index}`}
        >
          <Codicon className="shrink-0" name={file.image ? 'file-media' : 'file'} size="0.6875rem" />
          <span className="truncate">{file.name}</span>
          <button
            aria-label={COPY.automations.chat.remove(file.name)}
            className="grid size-5 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-(--card-well) hover:text-foreground"
            onClick={() => onRemove(index)}
            type="button"
          >
            <Codicon name="close" size="0.625rem" />
          </button>
        </span>
      ))}
    </div>
  )
}

export function AssistBar({
  current,
  onCreated,
  onUpdated
}: {
  /** The workflow open on the page, which a request may change; null on the empty page. */
  current: null | WorkflowDoc
  onCreated: (detail: WorkflowDetail) => void
  onUpdated?: (doc: WorkflowDoc) => void
}) {
  const language = useWorkflowsLanguage()
  const texts = COPY.automations.chat
  const [text, setText] = useState('')
  const [files, setFiles] = useState<Attached[]>([])
  const [busy, setBusy] = useState(false)
  const [menu, setMenu] = useState(false)
  const field = useRef<HTMLTextAreaElement>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const imageInput = useRef<HTMLInputElement>(null)
  // A request the owner stopped is let go: its answer, when it comes, changes nothing.
  const generation = useRef(0)
  const textRef = useRef(text)

  textRef.current = text
  const ready = Boolean(text.trim()) && !busy

  const apply = async (result: AssistResult) => {
    if (result.action === 'create' && result.workflow) {
      onCreated(await createWorkflowFrom(result.workflow))

      return texts.created(result.workflow.name)
    }

    if (result.action === 'update' && result.workflow) {
      if (onUpdated) {
        onUpdated(result.workflow)
      } else {
        onCreated(await createWorkflowFrom(result.workflow))
      }

      return texts.updated(result.workflow.name)
    }

    return ''
  }

  const send = async (value = text) => {
    const message = value.trim()

    if (!message || busy) {
      return
    }

    const mine = ++generation.current
    const history = $history.get()

    setBusy(true)
    $reply.set(null)

    try {
      const result = await assist({
        files: files.map(({ data_url, name }) => ({ data_url, name })),
        history,
        language,
        message,
        mode: $mode.get(),
        workflow: current
      })

      if (mine !== generation.current) {
        return
      }

      const done = await apply(result)
      const answer = [result.reply, done && !result.reply ? done : ''].filter(Boolean).join(' ') || texts.noAnswer

      $history.set(
        [...history, { role: 'owner' as const, text: message }, { role: 'assistant' as const, text: answer }].slice(
          -HISTORY
        )
      )
      $reply.set({ error: false, text: answer })
      setText('')
      setFiles([])
    } catch (error) {
      if (mine === generation.current) {
        $reply.set({ error: true, text: `${texts.failed} ${errorText(error)}`.trim() })
      }
    } finally {
      if (mine === generation.current) {
        setBusy(false)
        requestAnimationFrame(() => field.current?.focus())
      }
    }
  }

  const stop = () => {
    generation.current += 1
    setBusy(false)
  }

  const dictation = useDictation((words, andSend) => {
    const joined = textRef.current.trim() ? `${textRef.current.trimEnd()} ${words}` : words

    setText(joined)

    if (andSend) {
      void send(joined)
    }
  })

  const dictating = dictation.status !== 'idle'

  const addFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const picked = [...(event.target.files ?? [])].filter(file => file.size <= MAX_BYTES)

    event.target.value = ''

    try {
      const read = await Promise.all(
        picked.map(async file => ({
          data_url: await readDataUrl(file),
          image: file.type.startsWith('image/'),
          name: file.name
        }))
      )

      setFiles(now => [...now, ...read].slice(0, MAX_FILES))
    } catch (error) {
      host.notify({ kind: 'error', message: errorText(error) })
    }
  }

  const pick = (input: HTMLInputElement | null) => {
    setMenu(false)
    input?.click()
  }

  return (
    <div className="wf-assist flex w-full flex-col gap-1.5" data-nodrag="">
      <Reply />
      {!busy && <Choices />}
      <div
        className="flex flex-col rounded-(--composer-radius) border border-(--composer-stroke) bg-[var(--brain-bar-fill,var(--composer-fill))] p-[5px] pl-1.5 shadow-(--composer-float-shadow)"
        data-chat-bar=""
      >
        {busy ? (
          <div aria-live="polite" className="flex h-7 items-center gap-2 pl-2" role="status">
            <Codicon className="animate-spin text-(--ui-text-tertiary)" name="loading" size="0.875rem" />
            <span className="shimmer min-w-0 flex-1 truncate text-[0.8125rem] text-foreground/65">{texts.working}</span>
            <button
              className="h-7 shrink-0 cursor-pointer rounded-full px-3 text-[0.75rem] text-(--ui-text-secondary) hover:bg-(--chrome-action-hover) hover:text-foreground"
              onClick={stop}
              type="button"
            >
              {texts.stop}
            </button>
          </div>
        ) : (
          <>
            {files.length > 0 && <Files files={files} onRemove={index => setFiles(now => now.filter((_, at) => at !== index))} />}
            <div className="flex items-end gap-1">
              <Popover onOpenChange={setMenu} open={menu}>
                <Tip label={texts.attach}>
                  <PopoverTrigger asChild>
                    <button
                      aria-label={texts.attach}
                      className={SOFT_ROUND}
                      disabled={files.length >= MAX_FILES}
                      type="button"
                    >
                      <Codicon name="add" size="1rem" />
                    </button>
                  </PopoverTrigger>
                </Tip>
                <PopoverContent align="start" className="w-44 p-1" side="top">
                  <MenuItem icon={<Codicon name="file" size="0.875rem" />} onClick={() => pick(fileInput.current)}>
                    {texts.files}
                  </MenuItem>
                  <MenuItem
                    icon={<Codicon name="file-media" size="0.875rem" />}
                    onClick={() => pick(imageInput.current)}
                  >
                    {texts.images}
                  </MenuItem>
                </PopoverContent>
              </Popover>
              <Textarea
                aria-label={current ? texts.placeholderOpen : texts.placeholder}
                className="field-sizing-content max-h-40 min-h-7 min-w-0 flex-1 resize-none border-0 bg-transparent p-0 px-0.5 py-1 text-[length:var(--conversation-text-font-size,0.875rem)] leading-5 shadow-none focus-visible:ring-0"
                onChange={event => setText(event.target.value)}
                onKeyDown={event => {
                  event.stopPropagation()

                  if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                    event.preventDefault()
                    void send()
                  }
                }}
                placeholder={current ? texts.placeholderOpen : texts.placeholder}
                ref={field}
                rows={1}
                value={text}
              />
              {dictating ? (
                <DictationBar
                  dictation={dictation}
                  labels={{
                    cancel: texts.voiceCancel,
                    finish: texts.voiceFinish,
                    send: texts.voiceSend,
                    transcribing: texts.voiceBusy
                  }}
                />
              ) : (
                <>
                  {canDictate() && <MicButton dictation={dictation} label={texts.voice} />}
                  <button
                    aria-label={texts.send}
                    className="grid size-7 shrink-0 cursor-pointer place-items-center rounded-full bg-foreground text-background transition-colors hover:bg-foreground/90 disabled:cursor-default disabled:bg-foreground/30"
                    disabled={!ready}
                    onClick={() => void send()}
                    type="button"
                  >
                    <Codicon name="arrow-up" size="0.875rem" />
                  </button>
                </>
              )}
            </div>
          </>
        )}
      </div>
      <input
        aria-hidden
        className="hidden"
        multiple
        onChange={event => void addFiles(event)}
        ref={fileInput}
        tabIndex={-1}
        type="file"
      />
      <input
        accept="image/*"
        aria-hidden
        className="hidden"
        multiple
        onChange={event => void addFiles(event)}
        ref={imageInput}
        tabIndex={-1}
        type="file"
      />
    </div>
  )
}
