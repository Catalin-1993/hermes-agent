/**
 * The Automations chat bar: the owner says what they want, and the model makes it — a routine or a workflow, or a
 * change to the one open on the page. The bar IS the app's chat bar (`EmbeddedChatBar`
 * from the SDK): the same + menu, approval pill, model menu, dictation with its waves and voice button. What this
 * file owns is what a send means here, the model the bar runs with, and the answer shown above the bar.
 *
 * A new automation is created and opened; a change to the open one is one undoable edit, saved like any other.
 * The conversation (`$history`) lasts while the app is open, so "make it 8 instead" follows what came before,
 * also across the step from the empty page to the first workflow. In learn mode (`/learn`, teach.tsx) what is sent is a
 * task to learn instead.
 */

import {
  atom,
  cn,
  Codicon,
  type EmbeddedChatAttachment,
  EmbeddedChatBar,
  type EmbeddedModel,
  host,
  type RoutineEditorView,
  useRoutinesWorkspace,
  useValue
} from '@hermes/plugin-sdk'
import { useLayoutEffect, useRef, useState } from 'react'

import {
  assist,
  type AssistFile,
  type AssistResult,
  type AssistTurn,
  createWorkflowFrom,
  type WorkflowDetail,
  type WorkflowDoc
} from './api'
import { COPY, useWorkflowsLanguage } from './copy'
import { $lesson, ASSIST_BAR, LessonLine, startLesson } from './teach'

const HISTORY = 12
const MODEL_KEY = 'hermes:workflows:assist-model'

/** The words exchanged with the bar, oldest first. */
const $history = atom<AssistTurn[]>([])
/** The bar's last answer, shown above it until the owner dismisses it or asks again. */
const $reply = atom<null | { error: boolean; text: string }>(null)

function storedModel(): EmbeddedModel | null {
  try {
    const raw = JSON.parse(localStorage.getItem(MODEL_KEY) ?? 'null') as EmbeddedModel | null

    return raw?.model && raw.provider ? raw : null
  } catch {
    return null
  }
}

/** The model this bar runs with, kept across launches; null follows the profile's own model. */
export const $model = atom<EmbeddedModel | null>(storedModel())

function pickModel(model: EmbeddedModel | null) {
  $model.set(model)

  if (model) {
    localStorage.setItem(MODEL_KEY, JSON.stringify(model))
  } else {
    localStorage.removeItem(MODEL_KEY)
  }
}

const errorText = (error: unknown) => (error instanceof Error ? error.message : String(error))

const toFile = (chip: EmbeddedChatAttachment): AssistFile | null =>
  chip.dataUrl || chip.path
    ? {
        name: chip.label,
        ...(chip.dataUrl ? { data_url: chip.dataUrl } : {}),
        ...(chip.path ? { path: chip.path } : {})
      }
    : null

/** Every chip as the chat names it, for a send that goes to a chat (a taught task). */
const chatRefs = (chips: EmbeddedChatAttachment[]) => chips.map(chip => chip.refText ?? chip.path ?? '').join(' ')

/** A link, a snippet, an agent: what the chat would send for the chip, put into the words. */
const inlineRefs = (chips: EmbeddedChatAttachment[]) =>
  chips
    .filter(chip => !chip.dataUrl && !chip.path && chip.refText)
    .map(chip => chip.refText)
    .join(' ')

function Reply() {
  const reply = useValue($reply)

  if (!reply) {
    return null
  }

  return (
    <div
      aria-live="polite"
      className={cn(
        'pointer-events-auto flex w-[min(var(--composer-width),calc(100%-2rem))] items-start gap-2 rounded-xl border bg-(--wf-panel) px-3 py-2 text-[0.78125rem] leading-relaxed shadow-(--composer-float-shadow)',
        reply.error
          ? 'border-[color-mix(in_srgb,var(--ui-red)_35%,transparent)] text-(--ui-text-primary)'
          : 'border-(--composer-stroke) text-(--ui-text-secondary)'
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

/** The height of the chat bar's dock, so the answer stands right above it whatever the bar's size. */
function useDockHeight() {
  const box = useRef<HTMLDivElement>(null)
  const [height, setHeight] = useState(0)

  useLayoutEffect(() => {
    const root = box.current

    if (!root) {
      return
    }

    const dockOf = () => root.querySelector<HTMLElement>('[data-slot="composer-dock"]')
    const size = new ResizeObserver(() => setHeight(dockOf()?.offsetHeight ?? 0))

    // The bar is loaded when first shown, so its dock may come after this.
    const arrival = new MutationObserver(() => watch())

    const watch = () => {
      const dock = dockOf()

      if (dock) {
        arrival.disconnect()
        size.observe(dock)
      }
    }

    arrival.observe(root, { childList: true, subtree: true })
    watch()

    return () => {
      arrival.disconnect()
      size.disconnect()
    }
  }, [])

  return { box, height }
}

/** The "back to the profile's model" row under the model menu, once a model was picked here. */
function ProfileModelRow() {
  return (
    <button
      className="flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-left text-[0.75rem] text-(--ui-text-secondary) hover:bg-(--chrome-action-hover) hover:text-foreground"
      onClick={() => pickModel(null)}
      type="button"
    >
      <Codicon name="discard" size="0.8125rem" />
      {COPY.automations.chat.profileModel}
    </button>
  )
}

/**
 * Fills the positioned box it is placed in (the board): the bar docks at its bottom centre, as in the chat, and the
 * answer stands above the bar.
 */
export function AssistBar({
  current,
  onCreated,
  onUpdated,
  routine
}: {
  /** The workflow open on the page, which a request may change; null when there is none. */
  current: null | WorkflowDoc
  onCreated: (detail: WorkflowDetail) => void
  onUpdated?: (doc: WorkflowDoc) => void
  /** The routine open on the page instead, or being set up there. */
  routine?: Pick<RoutineEditorView, 'apply' | 'creating' | 'request'>
}) {
  const language = useWorkflowsLanguage()
  const texts = COPY.automations.chat
  const model = useValue($model)
  const [busy, setBusy] = useState(false)
  // A request the owner stopped is let go: its answer, when it comes, changes nothing.
  const generation = useRef(0)
  const { box, height } = useDockHeight()
  const { add, places } = useRoutinesWorkspace()

  const apply = async (result: AssistResult) => {
    if (result.routine && result.action !== 'answer') {
      // The one on the page: being set up, anything asked for finishes it; made already, only a change touches it.
      const here = routine && (routine.creating || result.action === 'update')
      const name = await (here ? routine.apply : add)(result.routine)

      return here && !routine.creating ? texts.updated(name) : texts.created(name)
    }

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

  /** Learn mode: what was said is learned, not made into an automation. */
  const teach = (text: string, chips: EmbeddedChatAttachment[]) => {
    const said = `${text.trim()} ${chatRefs(chips)}`.trim()

    if (/^\/learn$/.test(said)) {
      $lesson.set({ phase: 'say' })

      return false
    }

    $reply.set(null)

    return startLesson(said, model)
  }

  const send = async (text: string, chips: EmbeddedChatAttachment[]) => {
    const message = [text.trim(), inlineRefs(chips)].filter(Boolean).join(' ')

    if (host.teach.isRequest(message)) {
      return teach(text, chips)
    }

    if (!message || busy) {
      return false
    }

    const mine = ++generation.current
    const history = $history.get()

    setBusy(true)
    $reply.set(null)

    // Learn mode was left without a word.
    if ($lesson.get()?.phase === 'say') {
      $lesson.set(null)
    }

    try {
      const result = await assist({
        files: chips.map(toFile).filter(file => file !== null),
        history,
        language,
        message,
        mode: 'auto',
        model: $model.get(),
        // Without the list the routine still gets made; its results just stay in the app.
        places: await places(routine?.request.agent ?? '').catch(() => []),
        routine: routine ? { ...routine.request, making: routine.creating } : null,
        workflow: current
      })

      if (mine !== generation.current) {
        return true
      }

      const done = await apply(result)

      const answer =
        [result.reply, done && !result.reply ? done : '', result.model_denied ? texts.modelDenied : '']
          .filter(Boolean)
          .join(' ') || texts.noAnswer

      $history.set(
        [...history, { role: 'owner' as const, text: message }, { role: 'assistant' as const, text: answer }].slice(
          -HISTORY
        )
      )
      $reply.set({ error: false, text: answer })

      return true
    } catch (error) {
      if (mine === generation.current) {
        $reply.set({ error: true, text: `${texts.failed} ${errorText(error)}`.trim() })
      }

      return false
    } finally {
      if (mine === generation.current) {
        setBusy(false)
      }
    }
  }

  const stop = () => {
    generation.current += 1
    setBusy(false)
  }

  return (
    <div className="pointer-events-none absolute inset-0 z-10" data-nodrag="" ref={box}>
      <div className="absolute inset-x-0 flex flex-col items-center gap-2" style={{ bottom: height + 6 }}>
        {busy && (
          <div
            aria-live="polite"
            className="flex w-[min(var(--composer-width),calc(100%-2rem))] items-center gap-2 px-3"
            role="status"
          >
            <Codicon className="animate-spin text-(--ui-text-tertiary)" name="loading" size="0.8125rem" />
            <span className="shimmer min-w-0 truncate text-[0.78125rem] text-foreground/65">{texts.working}</span>
          </div>
        )}
        <LessonLine />
        <Reply />
      </div>
      <div className="wf-overlay pointer-events-auto">
        <EmbeddedChatBar
          busy={busy}
          id={ASSIST_BAR}
          model={model}
          modelMenuFooter={model ? <ProfileModelRow /> : undefined}
          onCancel={stop}
          onSelectModel={pickModel}
          onSubmit={send}
        />
      </div>
    </div>
  )
}
