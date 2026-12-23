/**
 * The edge of the Settings / Runs / Versions panel, dragged to resize it: its left edge while the panel stands
 * beside the canvas, its top edge while it sits under it (a narrow page). The panel opens at its default size
 * every time the page opens; the size the owner drags to holds while they stay on the page, across the
 * workflows they open. A double-click, or Home on the focused edge, puts the default back.
 */

import { atom, useValue } from '@hermes/plugin-sdk'
import { type KeyboardEvent, type PointerEvent, type RefObject, useEffect } from 'react'

import { COPY } from './copy'

interface AsideSize {
  /** Height while the panel sits under the canvas; null = its default. */
  h: null | number
  /** Width while the panel stands beside the canvas; null = its default. */
  w: null | number
}

const DEFAULT: AsideSize = { h: null, w: null }
const MIN_W = 256
const MIN_H = 140
/** The canvas keeps at least this share of the page. */
const MAX_SHARE = 0.72
const STEP = 16

export const $asideSize = atom<AsideSize>(DEFAULT)
/** The browser a task is shown in (teach.tsx) stands in the same place, larger, with a size of its own. */
export const $teachSize = atom<AsideSize>(DEFAULT)

type SizeAtom = typeof $asideSize

/** Every visit to the page starts from the default size. */
export function useDefaultAsideOnOpen(): void {
  useEffect(() => {
    $asideSize.set(DEFAULT)
    $teachSize.set(DEFAULT)
  }, [])
}

/** The size as CSS variables on the panel; `workflows.css` reads them, with the default as each fallback. */
export function useAsideStyle(size: SizeAtom = $asideSize): Record<string, string> {
  const { h, w } = useValue(size)

  return {
    ...(w === null ? {} : { '--wf-aside-w': `${w}px` }),
    ...(h === null ? {} : { '--wf-aside-h': `${h}px` })
  }
}

const stacked = (aside: HTMLElement) => getComputedStyle(aside.parentElement ?? aside).flexDirection === 'column'

function clampTo(aside: HTMLElement, vertical: boolean, size: number): number {
  const body = aside.parentElement?.getBoundingClientRect()
  const room = (vertical ? body?.height : body?.width) ?? size
  const min = vertical ? MIN_H : MIN_W

  return Math.round(Math.max(min, Math.min(size, Math.max(min, room * MAX_SHARE))))
}

function setSize($size: SizeAtom, aside: HTMLElement, vertical: boolean, size: number) {
  const next = clampTo(aside, vertical, size)

  $size.set({ ...$size.get(), [vertical ? 'h' : 'w']: next })
}

export function AsideHandle({ aside, size = $asideSize }: { aside: RefObject<HTMLElement | null>; size?: SizeAtom }) {
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    const panel = aside.current

    if (!panel || event.button !== 0) {
      return
    }

    event.preventDefault()
    const vertical = stacked(panel)
    const rect = panel.getBoundingClientRect()
    const start = vertical ? event.clientY : event.clientX
    const from = vertical ? rect.height : rect.width
    const handle = event.currentTarget

    handle.setPointerCapture(event.pointerId)
    document.body.style.cursor = vertical ? 'row-resize' : 'col-resize'

    const move = (e: globalThis.PointerEvent) =>
      setSize(size, panel, vertical, from + (start - (vertical ? e.clientY : e.clientX)))

    const end = () => {
      document.body.style.cursor = ''
      handle.removeEventListener('pointermove', move)
      handle.removeEventListener('pointerup', end)
      handle.removeEventListener('pointercancel', end)
    }

    handle.addEventListener('pointermove', move)
    handle.addEventListener('pointerup', end)
    handle.addEventListener('pointercancel', end)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const panel = aside.current

    if (!panel) {
      return
    }

    const vertical = stacked(panel)
    const rect = panel.getBoundingClientRect()
    const current = vertical ? rect.height : rect.width
    const grow = vertical ? 'ArrowUp' : 'ArrowLeft'
    const shrink = vertical ? 'ArrowDown' : 'ArrowRight'

    if (event.key === grow || event.key === shrink) {
      event.preventDefault()
      setSize(size, panel, vertical, current + (event.key === grow ? STEP : -STEP))
    } else if (event.key === 'Home') {
      event.preventDefault()
      size.set(DEFAULT)
    }
  }

  return (
    <div
      aria-label={COPY.automations.resize}
      className="wf-aside-handle"
      onDoubleClick={() => size.set(DEFAULT)}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      role="separator"
      tabIndex={0}
      title={COPY.automations.resize}
    />
  )
}
