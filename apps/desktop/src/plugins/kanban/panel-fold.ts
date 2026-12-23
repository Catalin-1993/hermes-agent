/**
 * Which Home blocks the user folded down to their title bar in the project panel, kept across restarts. A block
 * opts in by standing inside `FoldId`; the same block on the full page has no id and never folds.
 */

import { atom, useValue } from '@hermes/plugin-sdk'
import { createContext, useContext } from 'react'

const KEY = 'hermes.kanban.panelFolded'

function stored(): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')

    return Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : []
  } catch {
    // A hand-edited or truncated value only loses the folds; every block opens.
    return []
  }
}

const $folded = atom<readonly string[]>(stored())

function toggle(id: string) {
  const list = $folded.get()
  const next = list.includes(id) ? list.filter(other => other !== id) : [...list, id]

  $folded.set(next)
  localStorage.setItem(KEY, JSON.stringify(next))
}

export const FoldId = createContext<null | string>(null)

export interface Fold {
  folded: boolean
  toggle: () => void
}

/** The fold of the block that goes by `id`. */
export function useFoldOf(id: string): Fold {
  return { folded: useValue($folded).includes(id), toggle: () => toggle(id) }
}

/** The fold of the block this component stands in, or null where blocks don't fold. */
export function useFold(): Fold | null {
  const id = useContext(FoldId)
  const fold = useFoldOf(id ?? '')

  return id ? fold : null
}
