/**
 * Brain (Pro Mode): the board of the chat on screen, ready to draw — what it says, whether it is being written, and the
 * ways to write it again. board-store.ts keeps the boards and does the writing; whoever draws one reads it from here.
 */

import { useStore } from '@nanostores/react'
import { computed } from 'nanostores'
import { useEffect, useState } from 'react'

import { type ChatMessage, chatMessageText } from '@/lib/chat-messages'
import { useStoreSelector } from '@/lib/use-session-slice'
import { $focusedStoredSessionId } from '@/store/session-focus'
import { $todosBySession } from '@/store/todos'

import { type ChatBoard, NOTE_ORDER } from './board-model'
import {
  $boardErrors,
  $boardWriting,
  $catchUps,
  $chatBoards,
  $projectMaps,
  writeCatchUp,
  writeChatBoard,
  writeProjectMap
} from './board-store'
import { $chatBusy, $chatCwd, $chatMessages, $chatRuntimeId } from './chat-on-screen'

const speaks = (message: ChatMessage) =>
  (message.role === 'user' || message.role === 'assistant') &&
  message.parts.some(part => part.type === 'text' && part.text.trim() !== '')

/** What the two of you said, as the writer reads it. */
const spoken = (messages: readonly ChatMessage[]) =>
  messages.filter(speaks).map(message => ({ role: message.role, text: chatMessageText(message) }))

/** The chat on screen, as its board is kept. */
const $boardKey = computed([$focusedStoredSessionId, $chatRuntimeId], (stored, runtime) => stored ?? runtime ?? '')

const $spokenCount = computed($chatMessages, messages => messages.filter(speaks).length)

export function useChatBoard() {
  const runtimeId = useStore($chatRuntimeId)
  const key = useStore($boardKey)
  const todos = useStoreSelector($todosBySession, all => all[runtimeId ?? '']) ?? []
  const board: ChatBoard | undefined = useStoreSelector($chatBoards, all => all[key])
  const writing = useStoreSelector($boardWriting, all => Boolean(all[`chat:${key}`]))
  const error = useStoreSelector($boardErrors, all => all[`chat:${key}`])
  const count = useStore($spokenCount)
  const busy = useStore($chatBusy)
  const empty = !key || count === 0
  const stale = !board || board.basis < count

  const write = () =>
    void writeChatBoard(
      key,
      spoken($chatMessages.get()),
      todos.map(todo => `[${todo.status}] ${todo.content}`)
    )

  // Rewrite a stale board once the agent is idle — never mid-turn, never for an empty chat.
  useEffect(() => {
    if (empty || busy || !stale || writing || error) {
      return
    }

    const timer = window.setTimeout(write, 1200)

    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- re-run on what makes the board stale, not on each render's `write`
  }, [key, busy, count, stale, writing, error])

  return { board, busy, empty, error, todos, write, writing }
}

/** The board's notes, by what became of each; a kind with nothing in it is left out. */
export function useNotes() {
  const key = useStore($boardKey)
  const notes = useStoreSelector($chatBoards, all => all[key]?.notes)

  return notes
    ? NOTE_ORDER.map(status => ({ lines: notes[status], status })).filter(({ lines }) => lines.length > 0)
    : []
}

/** What happened since the person last looked at this project, asked for by hand. */
export function useCatchUp(board: ChatBoard | undefined) {
  const path = useStore($chatCwd)
  // The project it was asked for: in front of another one there is nothing to show.
  const [asked, setAsked] = useState<null | string>(null)
  const result = useStoreSelector($catchUps, all => all[path])
  const writing = useStoreSelector($boardWriting, all => Boolean(all[`catch:${path}`]))
  const error = useStoreSelector($boardErrors, all => all[`catch:${path}`])

  return {
    /** It is read from the project's own history, so a chat with no folder has none. */
    available: Boolean(path),
    close: () => setAsked(null),
    error,
    open: asked === path,
    result,
    start: () => {
      setAsked(path)
      void writeCatchUp(path, board)
    },
    writing
  }
}

export type CatchUpLive = ReturnType<typeof useCatchUp>

/** The map of the project this chat works in. */
export function useProjectMap() {
  const path = useStore($chatCwd)
  const map = useStoreSelector($projectMaps, all => all[path])
  const writing = useStoreSelector($boardWriting, all => Boolean(all[`map:${path}`]))
  const error = useStoreSelector($boardErrors, all => all[`map:${path}`])

  return {
    done: map?.milestones.filter(step => step.done).length ?? 0,
    error,
    map,
    path,
    total: map?.milestones.length ?? 0,
    write: () => void writeProjectMap(path, $chatBoards.get()[$boardKey.get()]?.where ?? ''),
    writing
  }
}

export type ProjectMapLive = ReturnType<typeof useProjectMap>
