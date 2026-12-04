/**
 * The Automations chat bar: the owner says what they want and how, and the active model makes it — a simple
 * scheduled job or a full workflow, or a change to the workflow open on the page. It is the app's own chat bar,
 * built from the main composer's pieces (the SDK's ring, fill layer and icon buttons, the same padding and control
 * variables): + (files, images, a pasted image) on the left, the words, then on the right what to make (a pill
 * like the composer's approval pill), the mic and the round send, which turns into Stop while the model works.
 *
 * A new automation is created and opened; a change to the open one is one undoable edit, saved like any other.
 * The conversation (`$history`) lasts while the app is open, so "make it 8 instead" follows what came before,
 * also across the step from the empty page to the first workflow.
 */

import {
  atom,
  Button,
  cn,
  Codicon,
  composerInputBacking,
  composerSurfaceRing,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  GHOST_ICON_BTN,
  host,
  PRIMARY_ICON_BTN,
  Textarea,
  Tip,
  useValue
} from '@hermes/plugin-sdk'
import { type ChangeEvent, useRef, useState } from 'react'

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

/** The composer's approval pill: what the bar makes sits where the chat shows how free the agent is. */
const PILL =
  'h-(--composer-control-size) shrink-0 gap-1 rounded-md px-1.5 text-xs font-normal text-(--ui-text-tertiary) hover:bg-(--chrome-action-hover) hover:text-foreground data-[state=open]:bg-(--chrome-action-hover) data-[state=open]:text-foreground'

/** A row of the composer's + menu. */
const MENU_ROW = "gap-2.5 px-2 py-1.5 text-[0.8125rem] [&_svg:not([class*='size-'])]:size-4"

const MODE_ICON: Record<AssistMode, string> = { auto: 'sparkle', job: 'clock', workflow: 'type-hierarchy-sub' }

const errorText = (error: unknown) => (error instanceof Error ? error.message : String(error))

const readDataUrl = (file: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error ?? new Error('read'))
    reader.readAsDataURL(file)
  })

function ModePill({ disabled }: { disabled: boolean }) {
  const mode = useValue($mode)
  const texts = COPY.automations.chat

  return (
    <DropdownMenu>
      <Tip label={texts.modeTitle}>
        <DropdownMenuTrigger asChild>
          <Button aria-label={texts.modeTitle} className={PILL} disabled={disabled} type="button" variant="ghost">
            <Codicon name={MODE_ICON[mode]} size="0.875rem" />
            <span>{texts.modes[mode]}</span>
          </Button>
        </DropdownMenuTrigger>
      </Tip>
      <DropdownMenuContent align="end" className="w-56 p-1" side="top" sideOffset={8}>
        {MODES.map(id => (
          <DropdownMenuItem className={MENU_ROW} key={id} onSelect={() => $mode.set(id)}>
            <Codicon name={MODE_ICON[id]} size="1rem" />
            <span className="flex-1">{texts.modes[id]}</span>
            {mode === id && <Codicon className="text-(--ui-text-tertiary)" name="check" size="0.875rem" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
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

  const attach = async (blobs: { blob: Blob; name: string }[]) => {
    try {
      const read = await Promise.all(
        blobs
          .filter(({ blob }) => blob.size <= MAX_BYTES)
          .map(async ({ blob, name }) => ({
            data_url: await readDataUrl(blob),
            image: blob.type.startsWith('image/'),
            name
          }))
      )

      setFiles(now => [...now, ...read].slice(0, MAX_FILES))
    } catch (error) {
      host.notify({ kind: 'error', message: errorText(error) })
    }
  }

  const addFiles = (event: ChangeEvent<HTMLInputElement>) => {
    const picked = [...(event.target.files ?? [])].map(file => ({ blob: file, name: file.name }))

    event.target.value = ''
    void attach(picked)
  }

  const pasteImage = async () => {
    try {
      const items = await navigator.clipboard.read()
      const images: { blob: Blob; name: string }[] = []

      for (const item of items) {
        const type = item.types.find(kind => kind.startsWith('image/'))

        if (type) {
          images.push({ blob: await item.getType(type), name: `${texts.pastedImage}.${type.split('/')[1] ?? 'png'}` })
        }
      }

      if (images.length) {
        void attach(images)
      } else {
        host.notify({ kind: 'info', message: texts.noImage })
      }
    } catch (error) {
      host.notify({ kind: 'error', message: errorText(error) })
    }
  }

  const full = files.length >= MAX_FILES

  return (
    <div className="wf-chat flex w-full flex-col gap-1.5" data-nodrag="">
      <Reply />
      {busy && (
        <div aria-live="polite" className="flex items-center gap-2 px-2" role="status">
          <Codicon className="animate-spin text-(--ui-text-tertiary)" name="loading" size="0.8125rem" />
          <span className="shimmer min-w-0 truncate text-[0.78125rem] text-foreground/65">{texts.working}</span>
        </div>
      )}
      <div
        className={cn(
          'relative isolate grid grid-cols-[minmax(0,1fr)] overflow-hidden rounded-(--composer-radius) shadow-(--composer-float-shadow)',
          composerSurfaceRing
        )}
        data-slot="wf-chat-surface"
      >
        <div aria-hidden className={composerInputBacking} />
        <div className="relative z-1 flex w-full min-w-0 flex-col gap-(--composer-row-gap) px-(--composer-surface-pad-x) py-(--composer-surface-pad-y)">
          {files.length > 0 && (
            <Files files={files} onRemove={index => setFiles(now => now.filter((_, at) => at !== index))} />
          )}
          <div className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-(--composer-control-gap) [grid-template-areas:'menu_input_controls']">
            <div className="flex translate-y-[3px] items-start gap-(--composer-control-gap) self-start [grid-area:menu]">
              <DropdownMenu>
                <Tip label={texts.attach}>
                  <DropdownMenuTrigger asChild>
                    <Button
                      aria-label={texts.attach}
                      className={cn(
                        GHOST_ICON_BTN,
                        'data-[state=open]:bg-(--chrome-action-hover) data-[state=open]:text-foreground'
                      )}
                      disabled={full}
                      size="icon"
                      type="button"
                      variant="ghost"
                    >
                      <Codicon name="add" size="0.875rem" />
                    </Button>
                  </DropdownMenuTrigger>
                </Tip>
                <DropdownMenuContent align="start" className="w-56 p-1" side="top" sideOffset={8}>
                  <DropdownMenuItem className={MENU_ROW} onSelect={() => fileInput.current?.click()}>
                    <Codicon name="file" size="1rem" />
                    {texts.files}
                  </DropdownMenuItem>
                  <DropdownMenuItem className={MENU_ROW} onSelect={() => imageInput.current?.click()}>
                    <Codicon name="file-media" size="1rem" />
                    {texts.images}
                  </DropdownMenuItem>
                  <DropdownMenuItem className={MENU_ROW} onSelect={() => void pasteImage()}>
                    <Codicon name="clippy" size="1rem" />
                    {texts.pasteImage}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
            <div className="min-w-0 [grid-area:input]">
              <Textarea
                aria-label={current ? texts.placeholderOpen : texts.placeholder}
                className="field-sizing-content max-h-(--composer-input-max-height) min-h-(--composer-input-min-height) w-full resize-none !border-transparent !bg-transparent px-1 py-1 text-[length:var(--conversation-text-font-size)] leading-(--dt-line-height) text-(--ui-text-primary) !shadow-none placeholder:text-(--ui-text-tertiary) focus-visible:ring-0"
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
            </div>
            <div className="flex min-w-0 items-center justify-end gap-(--composer-control-gap) [grid-area:controls]">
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
                  <ModePill disabled={busy} />
                  {canDictate() && <MicButton dictation={dictation} label={texts.voice} />}
                  <Tip label={busy ? texts.stop : texts.send}>
                    <Button
                      aria-label={busy ? texts.stop : texts.send}
                      className={PRIMARY_ICON_BTN}
                      disabled={!busy && !ready}
                      onClick={() => (busy ? stop() : void send())}
                      type="button"
                    >
                      {busy ? (
                        <span className="block size-2.5 rounded-[0.1875rem] bg-current" />
                      ) : (
                        <Codicon name="arrow-up" size="0.875rem" />
                      )}
                    </Button>
                  </Tip>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
      <input
        aria-hidden
        className="hidden"
        multiple
        onChange={addFiles}
        ref={fileInput}
        tabIndex={-1}
        type="file"
      />
      <input
        accept="image/*"
        aria-hidden
        className="hidden"
        multiple
        onChange={addFiles}
        ref={imageInput}
        tabIndex={-1}
        type="file"
      />
    </div>
  )
}
