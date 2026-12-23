/**
 * Teach a task, all of it on the Automations page. Described: the page's chat bar goes into learn mode and what is
 * sent from it is learned. Shown: the browser stands in the panel's place on the right, the task is recorded there
 * step by step, and the recording is learned the same way. Learning runs as a chat of its own; how it goes, and what
 * the agent said at the end, stands over the chat bar.
 */

import { atom, cn, Codicon, type EmbeddedModel, host, TaskRecorderBrowser, Tip, useValue } from '@hermes/plugin-sdk'
import { useRef } from 'react'

import { $teachSize, AsideHandle, useAsideStyle } from './aside-resize'
import { COPY } from './copy'
import { DISPLAY, HINT, IconButton } from './ui'

/** The page's chat bar (assist-bar.tsx). */
export const ASSIST_BAR = 'workflows:assist'

/** The browser to show a task in is open. */
export const $showing = atom(false)

interface Lesson {
  /** `say`: learn mode is on and waits for the words. */
  phase: 'done' | 'failed' | 'learning' | 'say' | 'waiting'
  /** The chat it is learned in, once there is one. */
  sessionId?: string
  stop?: () => void
  text?: string
}

/** The task being taught, or the last one, until it is dismissed. */
export const $lesson = atom<Lesson | null>(null)

const errorText = (error: unknown) => (error instanceof Error ? error.message : String(error))

/** Has the agent learn from `request` (`/learn …`). False when it could not start, so the words stay in the bar. */
export async function startLesson(request: string, model: EmbeddedModel | null): Promise<boolean> {
  let mine: Lesson = { phase: 'learning' }

  // A later lesson takes the line over; this one goes on in its chat.
  const say = (next: Lesson) => {
    if ($lesson.get() === mine) {
      mine = next
      $lesson.set(next)
    }
  }

  $lesson.set(mine)

  try {
    const { answer, sessionId, stop } = await host.teach.learn(request, {
      model,
      onWaiting: waiting => say({ ...mine, phase: waiting ? 'waiting' : 'learning' })
    })

    say({ ...mine, sessionId, stop })
    void answer.then(
      text => say({ phase: 'done', sessionId, text }),
      error => say({ phase: 'failed', sessionId, text: errorText(error) })
    )

    return true
  } catch (error) {
    say({ phase: 'failed', text: errorText(error) })

    return false
  }
}

const PHASE_ICON: Record<Lesson['phase'], string> = {
  done: 'pass',
  failed: 'error',
  learning: 'loading',
  say: 'mortar-board',
  waiting: 'bell'
}

const PHASE_TONE: Record<Lesson['phase'], string> = {
  done: 'text-(--ui-green)',
  failed: 'text-(--ui-red)',
  learning: 'text-(--ui-text-tertiary)',
  say: 'text-(--ui-blue)',
  waiting: 'text-(--ui-orange)'
}

/** Over the chat bar: what learn mode wants, then how the learning goes. */
export function LessonLine() {
  const lesson = useValue($lesson)

  if (!lesson) {
    return null
  }

  const texts = COPY.teach
  const { phase, sessionId, stop, text } = lesson
  const running = phase === 'learning' || phase === 'waiting'
  const title = {
    done: texts.done,
    failed: texts.failed,
    learning: texts.learning,
    say: texts.say,
    waiting: texts.asks
  }

  return (
    <div
      aria-live="polite"
      className="wf-lesson pointer-events-auto flex w-[min(var(--composer-width),calc(100%-2rem))] items-start gap-2 rounded-xl border border-(--composer-stroke) bg-(--wf-panel) px-3 py-2 text-[0.78125rem] leading-relaxed text-(--ui-text-secondary) shadow-(--composer-float-shadow)"
      role="status"
    >
      <Codicon
        className={cn('mt-0.5 shrink-0', PHASE_TONE[phase], phase === 'learning' && 'animate-spin')}
        name={PHASE_ICON[phase]}
        size="0.8125rem"
      />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-(--ui-text-primary)">{title[phase]}</span>
        {text && <span className="line-clamp-4 whitespace-pre-wrap">{text}</span>}
      </span>
      {sessionId && (
        <button className={LINE_BTN} onClick={() => void host.openSession(sessionId)} type="button">
          {texts.openChat}
        </button>
      )}
      {running ? (
        stop && (
          <button className={LINE_BTN} onClick={stop} type="button">
            {texts.stop}
          </button>
        )
      ) : (
        <button
          aria-label={COPY.automations.chat.dismiss}
          className="grid size-5 shrink-0 cursor-pointer place-items-center rounded-full text-(--ui-text-tertiary) hover:bg-(--chrome-action-hover) hover:text-foreground"
          onClick={() => $lesson.set(null)}
          type="button"
        >
          <Codicon name="close" size="0.6875rem" />
        </button>
      )}
    </div>
  )
}

const LINE_BTN =
  'shrink-0 cursor-pointer rounded-md px-1.5 font-medium text-(--ui-text-primary) hover:bg-(--chrome-action-hover)'

const describe = () => {
  $showing.set(false)
  $lesson.set({ phase: 'say' })
  host.teach.describe(ASSIST_BAR)
}

const show = () => {
  $showing.set(true)

  // Shown, not said: learn mode has nothing to wait for. A lesson under way goes on.
  if ($lesson.get()?.phase === 'say') {
    $lesson.set(null)
  }
}

/** The two ways to teach, each a button of its own wherever teaching is offered. */
export function TeachWays({ className, labelClassName }: { className: string; labelClassName?: string }) {
  const texts = COPY.teach

  const ways = [
    { hint: texts.describeHint, icon: 'edit', label: texts.describe, onClick: describe, tone: '' },
    { hint: texts.showHint, icon: 'record', label: texts.show, onClick: show, tone: 'text-(--ui-red)' }
  ]

  return ways.map(({ hint, icon, label, onClick, tone }) => (
    <Tip key={icon} label={`${label}. ${hint}`}>
      <button aria-label={label} className={className} onClick={onClick} type="button">
        <Codicon className={cn('shrink-0', tone)} name={icon} size="0.875rem" />
        <span className={cn('truncate', labelClassName)}>{label}</span>
      </button>
    </Tip>
  ))
}

/** The browser to show the task in, where an automation's settings stand. It is the page's, not the open automation's,
 *  so opening another one never closes it. */
export function TeachPanel({ onRecorded }: { onRecorded: (request: string) => void }) {
  const ref = useRef<HTMLElement>(null)
  const texts = COPY.teach

  return (
    <aside
      aria-label={texts.title}
      className="wf-aside wf-teach relative flex shrink-0 flex-col border-l border-(--card-well-stroke) bg-(--wf-panel)"
      ref={ref}
      style={useAsideStyle($teachSize)}
    >
      <AsideHandle aside={ref} size={$teachSize} />
      <header className="flex shrink-0 items-start gap-2 py-2.5 pr-2 pl-4">
        <span className="flex min-w-0 flex-1 flex-col gap-0.5 pt-1">
          <h2 className={cn(DISPLAY, 'm-0 text-[0.875rem] text-(--ui-text-primary)')}>{texts.title}</h2>
          <p className={HINT}>{texts.steps}</p>
        </span>
        <IconButton icon="close" label={texts.close} onClick={() => $showing.set(false)} />
      </header>
      <div className="min-h-0 flex-1">
        <TaskRecorderBrowser
          onRecorded={request => {
            $showing.set(false)
            onRecorded(request)
          }}
        />
      </div>
    </aside>
  )
}
