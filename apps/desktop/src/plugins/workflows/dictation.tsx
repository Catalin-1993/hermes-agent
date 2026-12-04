/**
 * Dictation for the Automations chat bar, the way the app's chat bar and Kanban's Chat bar do it: the mic records,
 * × drops the take, ✓ puts the words in the bar, the arrow puts them in and sends. The clip is transcribed by
 * the plugin's backend with the app's own transcription. Without a microphone (no `MediaRecorder`), no mic.
 *
 * Kept the same as Kanban's (`plugins/kanban/chat-dictation.tsx`): a plugin cannot import another plugin.
 */

import { cn, Codicon, GHOST_ICON_BTN, host, PRIMARY_ICON_BTN, Tip } from '@hermes/plugin-sdk'
import { useEffect, useRef, useState } from 'react'

import { transcribe } from './api'

type Outcome = 'drop' | 'keep' | 'send'

interface Take {
  chunks: Blob[]
  outcome: Outcome
  recorder: MediaRecorder
  started: number
  stream: MediaStream
  timer: number
}

/** The chat bar's own control classes, so the mic and the take's controls match the main composer's row. */
const CONTROL = 'grid cursor-pointer place-items-center'
const SOFT = cn(GHOST_ICON_BTN, 'disabled:opacity-40')

const readDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error ?? new Error('read'))
    reader.readAsDataURL(blob)
  })

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`

export const canDictate = () =>
  typeof MediaRecorder !== 'undefined' && typeof navigator.mediaDevices?.getUserMedia === 'function'

export interface Dictation {
  cancel: () => void
  elapsed: number
  finish: () => void
  send: () => void
  start: () => Promise<void>
  status: 'idle' | 'recording' | 'transcribing'
}

/** One dictation at a time. `onWords` gets the transcript, and whether the take was ended with the send arrow. */
export function useDictation(onWords: (words: string, send: boolean) => void): Dictation {
  const [status, setStatus] = useState<Dictation['status']>('idle')
  const [elapsed, setElapsed] = useState(0)
  const take = useRef<null | Take>(null)
  const words = useRef(onWords)

  words.current = onWords

  const release = (live: Take) => {
    window.clearInterval(live.timer)
    live.stream.getTracks().forEach(track => track.stop())
  }

  // Leaving the page drops a take still being recorded.
  useEffect(
    () => () => {
      const live = take.current

      take.current = null

      if (live) {
        live.outcome = 'drop'
        live.recorder.state !== 'inactive' && live.recorder.stop()
        release(live)
      }
    },
    []
  )

  const settle = async (live: Take) => {
    setStatus('transcribing')

    try {
      const blob = new Blob(live.chunks, { type: live.recorder.mimeType || 'audio/webm' })
      const heard = await transcribe(await readDataUrl(blob), blob.type)
      const text = heard.transcript.trim()

      if (text) {
        words.current(text, live.outcome === 'send')
      } else {
        host.notify({ kind: 'warning', message: 'No speech was heard. Try recording again.' })
      }
    } catch (error) {
      host.notify({ kind: 'error', message: error instanceof Error ? error.message : 'Could not transcribe that.' })
    } finally {
      setStatus('idle')
    }
  }

  const start = async () => {
    if (take.current || status !== 'idle') {
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const recorder = new MediaRecorder(stream)
      const started = Date.now()

      const live: Take = {
        chunks: [],
        outcome: 'drop',
        recorder,
        started,
        stream,
        timer: window.setInterval(() => setElapsed((Date.now() - started) / 1000), 250)
      }

      recorder.ondataavailable = event => event.data.size > 0 && live.chunks.push(event.data)

      recorder.onstop = () => {
        release(live)

        if (take.current === live) {
          take.current = null
        }

        if (live.outcome === 'drop' || live.chunks.length === 0) {
          setStatus('idle')
        } else {
          void settle(live)
        }
      }

      take.current = live
      setElapsed(0)
      recorder.start()
      setStatus('recording')
    } catch (error) {
      host.notify({
        kind: 'error',
        message: error instanceof Error ? error.message : 'The microphone is not available.'
      })
      setStatus('idle')
    }
  }

  const end = (outcome: Outcome) => {
    const live = take.current

    if (live && live.recorder.state !== 'inactive') {
      live.outcome = outcome
      live.recorder.stop()
    }
  }

  return { cancel: () => end('drop'), elapsed, finish: () => end('keep'), send: () => end('send'), start, status }
}

/** The mic, before a take. */
export function MicButton({ dictation, label }: { dictation: Dictation; label: string }) {
  return (
    <Tip label={label}>
      <button aria-label={label} className={cn(CONTROL, SOFT)} onClick={() => void dictation.start()} type="button">
        <Codicon name="mic" size="1rem" />
      </button>
    </Tip>
  )
}

/** While a take records or is being transcribed: it stands in for the bar's right-hand controls. */
export function DictationBar({
  dictation,
  labels
}: {
  dictation: Dictation
  labels: { cancel: string; finish: string; send: string; transcribing: string }
}) {
  const recording = dictation.status === 'recording'

  return (
    <div aria-live="polite" className="flex shrink-0 items-center gap-1" role="status">
      <button
        aria-label={labels.cancel}
        className={cn(CONTROL, SOFT)}
        disabled={!recording}
        onClick={dictation.cancel}
        type="button"
      >
        <Codicon name="close" size="0.875rem" />
      </button>
      <span className="flex items-center gap-1.5 px-1 font-mono text-[0.75rem] text-(--ui-text-tertiary) tabular-nums">
        {recording && <span aria-hidden className="size-1.5 animate-pulse rounded-full bg-(--ui-red)" />}
        {recording ? clock(dictation.elapsed) : labels.transcribing}
      </span>
      <button
        aria-label={labels.finish}
        className={cn(CONTROL, GHOST_ICON_BTN, 'bg-(--chrome-action-hover) text-foreground disabled:opacity-60')}
        disabled={!recording}
        onClick={dictation.finish}
        type="button"
      >
        <Codicon
          className={recording ? undefined : 'animate-spin'}
          name={recording ? 'check' : 'loading'}
          size="0.875rem"
        />
      </button>
      <button
        aria-label={labels.send}
        className={cn(CONTROL, PRIMARY_ICON_BTN)}
        disabled={!recording}
        onClick={dictation.send}
        type="button"
      >
        <Codicon name="arrow-up" size="0.875rem" />
      </button>
    </div>
  )
}
