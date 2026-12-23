/**
 * The dotted board every automation stands on, workflow or routine: its grid, how it moves and zooms, and the view
 * controls in its corner. The grid is drawn where the last board left it (`$boardView`), so going from one automation
 * to another never shifts a dot.
 */

import { atom, Popover, PopoverContent, PopoverTrigger } from '@hermes/plugin-sdk'
import {
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
  useEffect,
  useRef,
  useState
} from 'react'

import type { Viewport } from './api'
import { COPY } from './copy'
import { IconButton, Kbd } from './ui'

const MIN_ZOOM = 0.25
const MAX_ZOOM = 2
const CELL = 20

interface Point {
  x: number
  y: number
}

/** Where the board on the page stands now; a board that has no view of its own starts from it. */
export const $boardView = atom<Viewport>({ x: 0, y: 0, zoom: 1 })

export const clampZoom = (zoom: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom))

/** The dots at a view. */
export const gridAt = ({ x, y, zoom }: Viewport) => ({
  backgroundPosition: `${x}px ${y}px`,
  backgroundSize: `${CELL * zoom}px ${CELL * zoom}px`
})

/** `view` zoomed by `factor` with `point` (in the board's own pixels) staying where it is. */
export function zoomAround(view: Viewport, factor: number, point: Point): Viewport {
  const zoom = clampZoom(view.zoom * factor)
  const scale = zoom / view.zoom

  return { x: point.x - (point.x - view.x) * scale, y: point.y - (point.y - view.y) * scale, zoom }
}

/** What turns `from` into `to`, as the CSS transform of something drawn at `from`. */
export function moveBetween(from: Viewport, to: Viewport): string {
  const scale = to.zoom / from.zoom

  return `translate(${to.x - from.x * scale}px, ${to.y - from.y * scale}px) scale(${scale})`
}

/** Scroll moves the board; with ⌘/Ctrl (or a pinch) it zooms around the pointer. */
export function useBoardWheel(
  ref: RefObject<HTMLElement | null>,
  { onPan, onZoom }: { onPan: (dx: number, dy: number) => void; onZoom: (factor: number, around: Point) => void }
) {
  const handlers = useRef({ onPan, onZoom })
  handlers.current = { onPan, onZoom }

  useEffect(() => {
    const element = ref.current

    if (!element) {
      return
    }

    const listener = (event: WheelEvent) => {
      event.preventDefault()

      if (event.ctrlKey || event.metaKey) {
        const rect = element.getBoundingClientRect()
        const around = { x: event.clientX - rect.left, y: event.clientY - rect.top }
        handlers.current.onZoom(Math.exp(-event.deltaY * 0.0022), around)
      } else {
        handlers.current.onPan(-event.deltaX, -event.deltaY)
      }
    }

    element.addEventListener('wheel', listener, { passive: false })

    return () => element.removeEventListener('wheel', listener)
  }, [ref])
}

const keepFromBoard = (event: ReactPointerEvent) => event.stopPropagation()

/** The view controls: one column at the board's left edge, half-way down between the New buttons and the chat bar. */
export function ViewControls({
  editable,
  onFit,
  onZoom,
  zoom
}: {
  /** The steps can be changed on the board, so the editing shortcuts are listed too. */
  editable: boolean
  onFit: () => void
  /** Zoom by a factor around the middle. */
  onZoom: (factor: number) => void
  zoom: number
}) {
  // Zoom is the last of them, and the only one a board without editing has.
  const shortcuts = editable ? COPY.shortcuts.items : COPY.shortcuts.items.slice(-1)

  return (
    <div
      className="wf-view-controls wf-overlay wf-float absolute left-3 z-10 flex flex-col items-center gap-0.5 rounded-[10px] border border-(--card-stroke) bg-(--wf-panel) p-0.5 shadow-(--card-shadow)"
      onPointerDown={keepFromBoard}
    >
      <IconButton
        className="h-7 w-9 rounded-[7px]"
        icon="zoom-in"
        label={COPY.toolbar.zoomIn}
        onClick={() => onZoom(1.2)}
      />
      <button
        className="h-7 w-9 rounded-[7px] text-[0.6875rem] text-(--ui-text-secondary) tabular-nums hover:bg-(--card-well)"
        onClick={() => onZoom(1 / zoom)}
        type="button"
      >
        {Math.round(zoom * 100)}%
      </button>
      <IconButton
        className="h-7 w-9 rounded-[7px]"
        icon="zoom-out"
        label={COPY.toolbar.zoomOut}
        onClick={() => onZoom(1 / 1.2)}
      />
      <span className="my-0.5 h-px w-5 bg-(--card-well-stroke)" />
      <IconButton className="h-7 w-9 rounded-[7px]" icon="screen-full" label={COPY.toolbar.fit} onClick={onFit} />
      {/* The keyboard shortcuts, one click away. */}
      <Popover>
        <PopoverTrigger asChild>
          <IconButton className="h-7 w-9 rounded-[7px]" icon="keyboard" label={COPY.shortcuts.title} />
        </PopoverTrigger>
        <PopoverContent align="end" className="w-60 p-2" side="right">
          <div className="mb-1.5 px-1 text-[0.6875rem] font-medium text-(--ui-text-tertiary)">
            {COPY.shortcuts.title}
          </div>
          {shortcuts.map(([keys, label]) => (
            <div
              className="flex items-center justify-between gap-3 px-1 py-1 text-[0.75rem] text-(--ui-text-secondary)"
              key={label}
            >
              {label}
              <span className="flex gap-1">
                {keys.map(key => (
                  <Kbd key={key}>{key}</Kbd>
                ))}
              </span>
            </div>
          ))}
        </PopoverContent>
      </Popover>
    </div>
  )
}

/**
 * A board whose content is laid out by the page (a routine's steps) rather than placed on it: it opens on the grid as
 * the last board left it with the content framed, and moves and zooms like the workflow canvas.
 */
export function FramedBoard({ children }: { children: ReactNode }) {
  const container = useRef<HTMLDivElement>(null)
  const pan = useRef<null | { from: Viewport; x: number; y: number }>(null)
  const [view, setView] = useState(() => $boardView.get())
  /** The view the content is framed at: it stands exactly where the layout put it while the two are the same. */
  const [framed, setFramed] = useState(view)

  const zoomBy = (factor: number, around?: Point) => {
    const { height = 0, width = 0 } = container.current?.getBoundingClientRect() ?? {}

    setView(now => zoomAround(now, factor, around ?? { x: width / 2, y: height / 2 }))
  }

  useBoardWheel(container, {
    onPan: (dx, dy) => setView(now => ({ ...now, x: now.x + dx, y: now.y + dy })),
    onZoom: zoomBy
  })

  return (
    <div
      className="wf-canvas relative h-full w-full touch-none overflow-hidden"
      onPointerCancel={() => (pan.current = null)}
      onPointerDown={event => {
        if (event.button > 1 || (event.target as HTMLElement).closest('button')) {
          return
        }

        event.currentTarget.setPointerCapture(event.pointerId)
        pan.current = { from: view, x: event.clientX, y: event.clientY }
      }}
      onPointerMove={event => {
        const start = pan.current

        if (start) {
          const { from } = start
          setView({ ...from, x: from.x + event.clientX - start.x, y: from.y + event.clientY - start.y })
        }
      }}
      onPointerUp={() => (pan.current = null)}
      ref={container}
      style={gridAt(view)}
    >
      <div className="absolute inset-0 flex origin-top-left" style={{ transform: moveBetween(framed, view) }}>
        {children}
      </div>
      <ViewControls editable={false} onFit={() => setFramed(view)} onZoom={zoomBy} zoom={view.zoom} />
    </div>
  )
}
