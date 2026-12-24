import type { AtlasMode } from './atlas-data'
import type { GraphModel, GraphNode } from './graph-model'
import { type Camera, paint, readPalette } from './graph-paint'
import type { GraphView } from './graph-view'

/** The graph on its canvas: where it is looked at from, what the pointer and the keyboard do to it, and when it
 *  is drawn — only while something changes, so an open graph costs nothing at rest. */

export interface GraphScene {
  destroy: () => void
  fit: () => void
  /** Mark a record as picked and bring it into view; `null` lets go. */
  pick: (id: null | string) => void
  setView: (view: GraphView) => void
  /** Closer (above 1) or farther (below 1), around the middle. */
  zoom: (factor: number) => void
}

export interface GraphHover {
  node: GraphNode
  /** The record's radius on screen, and its centre in viewport pixels. */
  r: number
  x: number
  y: number
}

interface SceneOptions {
  canvas: HTMLCanvasElement
  mode: AtlasMode
  model: GraphModel
  onHover: (hover: GraphHover | null) => void
  onPick: (node: GraphNode | null) => void
  view: GraphView
  wrap: HTMLElement
}

const MIN_K = 0.2
const MAX_K = 4
/** A handful of records is not blown up to fill the page. */
const FIT_MAX_K = 1.5
const FIT_PADDING = { x: 72, y: 48 }
const HIT_SLOP = 6
const DRAG_SLOP = 3
const PAN_STEP = 60
const KEY_ZOOM = 1.25
/** How fast the view and the focus ease to where they are headed, per second. */
const EASE = 14

const clampK = (k: number) => Math.min(MAX_K, Math.max(MIN_K, k))

/** The camera that shows every record, names included, in the middle of the page. */
export function fitCamera(nodes: readonly GraphNode[], width: number, height: number): Camera {
  const left = Math.min(...nodes.map(node => node.x - node.r))
  const right = Math.max(...nodes.map(node => node.x + node.r))
  const top = Math.min(...nodes.map(node => node.y - node.r))
  const bottom = Math.max(...nodes.map(node => node.y + node.r))
  const k = clampK(
    Math.min(
      FIT_MAX_K,
      (width - 2 * FIT_PADDING.x) / Math.max(1, right - left),
      (height - 2 * FIT_PADDING.y) / Math.max(1, bottom - top)
    )
  )

  return { k, x: width / 2 - ((left + right) / 2) * k, y: height / 2 - ((top + bottom) / 2) * k }
}

/** The same view, closer or farther, with one point of the page held still. */
export function zoomAt(camera: Camera, factor: number, x: number, y: number): Camera {
  const k = clampK(camera.k * factor)

  return { k, x: x - ((x - camera.x) / camera.k) * k, y: y - ((y - camera.y) / camera.k) * k }
}

interface Press {
  camera: Camera
  moved: boolean
  node: GraphNode | null
  x: number
  y: number
}

export function createGraphScene({ canvas, mode, model, onHover, onPick, view, wrap }: SceneOptions): GraphScene {
  const ctx = canvas.getContext('2d')!
  const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
  let palette = readPalette(wrap)
  let size = { height: 0, width: 0 }
  let camera: Camera = { k: 1, x: 0, y: 0 }
  let target = camera
  /** The owner has moved the view: a resize no longer fits it again. */
  let own = false
  let hovered: GraphNode | null = null
  let picked: GraphNode | null = null
  let focus: GraphNode | null = null
  let focusAmount = 0
  let press: null | Press = null
  let frame = 0
  let last = 0

  /** Ease the view and the focus one step; true while they still have a way to go. */
  const ease = (dt: number) => {
    const step = still ? 1 : 1 - Math.exp(-dt * EASE)
    const wanted = hovered ?? picked

    // The old focus fades out before another takes its place only when there is no new one to show.
    focus = wanted ?? focus
    focusAmount += ((wanted ? 1 : 0) - focusAmount) * step
    camera = {
      k: camera.k + (target.k - camera.k) * step,
      x: camera.x + (target.x - camera.x) * step,
      y: camera.y + (target.y - camera.y) * step
    }

    const arrived = Math.abs(target.k - camera.k) < 0.0005 && Math.hypot(target.x - camera.x, target.y - camera.y) < 0.2

    if (arrived) {
      camera = target
    }

    const settled = Math.abs(focusAmount - (wanted ? 1 : 0)) < 0.01

    if (settled) {
      focusAmount = wanted ? 1 : 0
      focus = wanted
    }

    return !arrived || !settled
  }

  const draw = (now: number) => {
    const moving = ease(Math.min(0.05, (now - last) / 1000))
    const dragging = Boolean(press?.moved && press.node)

    last = now
    frame = 0

    // A record in hand pulls its neighbours along; let go, they come to rest.
    if (dragging || model.sim.alpha() > 0.02) {
      model.sim.tick()
    }

    paint(ctx, {
      camera,
      focus,
      focusAmount,
      height: size.height,
      mode,
      model,
      palette,
      ratio: window.devicePixelRatio || 1,
      view,
      width: size.width
    })

    if (moving || dragging || model.sim.alpha() > 0.02) {
      redraw()
    }
  }

  const redraw = () => {
    if (!frame) {
      last ||= performance.now()
      frame = requestAnimationFrame(draw)
    }
  }

  const look = (next: Camera, owned = true) => {
    target = next
    own = owned
    redraw()
  }

  const fit = () => look(fitCamera(model.nodes, size.width, size.height), false)

  const resize = () => {
    const ratio = window.devicePixelRatio || 1
    const first = !size.width

    size = { height: wrap.clientHeight, width: wrap.clientWidth }

    if (!size.width || !size.height) {
      return
    }

    canvas.width = Math.round(size.width * ratio)
    canvas.height = Math.round(size.height * ratio)

    if (!own) {
      target = fitCamera(model.nodes, size.width, size.height)
    }

    if (first) {
      camera = target
    }

    redraw()
  }

  const at = (event: MouseEvent) => {
    const box = canvas.getBoundingClientRect()

    return { x: event.clientX - box.left, y: event.clientY - box.top }
  }

  const hit = (x: number, y: number) => {
    let best: GraphNode | null = null
    let nearest = Infinity

    for (const node of model.nodes) {
      const away = Math.hypot(camera.x + node.x * camera.k - x, camera.y + node.y * camera.k - y) - node.r * camera.k

      if (away < HIT_SLOP && away < nearest) {
        best = node
        nearest = away
      }
    }

    return best
  }

  const hover = (node: GraphNode | null) => {
    if (node === hovered) {
      return
    }

    const box = canvas.getBoundingClientRect()

    hovered = node
    canvas.style.cursor = node ? 'pointer' : 'grab'
    onHover(
      node && {
        node,
        r: (node.r + 4) * camera.k,
        x: box.left + camera.x + node.x * camera.k,
        y: box.top + camera.y + node.y * camera.k
      }
    )
    redraw()
  }

  const onDown = (event: PointerEvent) => {
    const { x, y } = at(event)

    press = { camera: target, moved: false, node: hit(x, y), x, y }
    canvas.setPointerCapture(event.pointerId)
  }

  const onMove = (event: PointerEvent) => {
    const { x, y } = at(event)

    if (!press) {
      hover(hit(x, y))

      return
    }

    if (!press.moved && Math.hypot(x - press.x, y - press.y) <= DRAG_SLOP) {
      return
    }

    press.moved = true
    canvas.style.cursor = 'grabbing'

    if (press.node) {
      // It stays where it is put: the owner's arrangement wins over the layout's.
      press.node.fx = (x - camera.x) / camera.k
      press.node.fy = (y - camera.y) / camera.k
      model.sim.alpha(0.25)
      onHover(null)
      redraw()
    } else {
      camera = { ...press.camera, x: press.camera.x + x - press.x, y: press.camera.y + y - press.y }
      look(camera)
    }
  }

  const onUp = () => {
    if (press && !press.moved) {
      onPick(press.node)
    }

    press = null
    canvas.style.cursor = hovered ? 'pointer' : 'grab'
  }

  const onWheel = (event: WheelEvent) => {
    const { x, y } = at(event)

    event.preventDefault()
    hover(null)
    // The wheel is already smooth: the view follows it at once.
    camera = zoomAt(camera, Math.exp(-event.deltaY * (event.ctrlKey ? 0.01 : 0.0015)), x, y)
    look(camera)
  }

  const zoom = (factor: number) => look(zoomAt(target, factor, size.width / 2, size.height / 2))
  const pan = (x: number, y: number) => look({ ...target, x: target.x + x, y: target.y + y })

  const keys: Record<string, () => void> = {
    '+': () => zoom(KEY_ZOOM),
    '-': () => zoom(1 / KEY_ZOOM),
    '0': fit,
    '=': () => zoom(KEY_ZOOM),
    ArrowDown: () => pan(0, -PAN_STEP),
    ArrowLeft: () => pan(PAN_STEP, 0),
    ArrowRight: () => pan(-PAN_STEP, 0),
    ArrowUp: () => pan(0, PAN_STEP)
  }

  const onKey = (event: KeyboardEvent) => {
    if (keys[event.key] && !event.metaKey && !event.ctrlKey && !event.altKey) {
      event.preventDefault()
      keys[event.key]()
    }
  }

  const onLeave = () => hover(null)
  const sizes = new ResizeObserver(resize)

  const themes = new MutationObserver(() => {
    palette = readPalette(wrap)
    redraw()
  })

  sizes.observe(wrap)
  // The theme can change while the page is open: its colours are read again.
  themes.observe(document.documentElement, {
    attributeFilter: ['class', 'data-hermes-theme', 'data-hermes-mode'],
    attributes: true
  })
  canvas.addEventListener('pointerdown', onDown)
  canvas.addEventListener('pointermove', onMove)
  canvas.addEventListener('pointerup', onUp)
  canvas.addEventListener('pointercancel', onUp)
  canvas.addEventListener('pointerleave', onLeave)
  canvas.addEventListener('wheel', onWheel, { passive: false })
  canvas.addEventListener('keydown', onKey)
  canvas.style.cursor = 'grab'
  model.sim.alpha(0)
  resize()

  return {
    destroy: () => {
      cancelAnimationFrame(frame)
      sizes.disconnect()
      themes.disconnect()
      canvas.removeEventListener('pointerdown', onDown)
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerup', onUp)
      canvas.removeEventListener('pointercancel', onUp)
      canvas.removeEventListener('pointerleave', onLeave)
      canvas.removeEventListener('wheel', onWheel)
      canvas.removeEventListener('keydown', onKey)
    },
    fit,
    pick: id => {
      picked = model.nodes.find(node => node.id === id) ?? null

      if (picked) {
        const x = target.x + picked.x * target.k
        const y = target.y + picked.y * target.k
        const inside = x > FIT_PADDING.x && x < size.width - FIT_PADDING.x && y > FIT_PADDING.y && y < size.height - 72

        // One already in plain sight stays put: the page does not jump under the pointer.
        if (!inside) {
          look({ k: target.k, x: size.width / 2 - picked.x * target.k, y: size.height / 2 - picked.y * target.k })
        }
      }

      redraw()
    },
    setView: next => {
      view = next
      redraw()
    },
    zoom
  }
}
