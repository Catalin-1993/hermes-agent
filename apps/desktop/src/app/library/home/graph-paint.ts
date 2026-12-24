import type { AtlasMode } from './atlas-data'
import { type GraphLink, type GraphModel, type GraphNode, GROUP_VARS, shortLabel } from './graph-model'
import type { GraphView } from './graph-view'

/** Draws one frame of the graph: the groups' grounds, the links, the records, then the names that fit. */

export interface Camera {
  k: number
  x: number
  y: number
}

type Rgb = readonly [number, number, number]

export interface Palette {
  /** The page under the canvas: the graph has no surface of its own. */
  bg: Rgb
  font: string
  groups: readonly Rgb[]
  ink: Rgb
  muted: Rgb
  text: Rgb
}

export interface Frame {
  camera: Camera
  /** The record under the pointer, or the one picked: its links stand out and the rest step back. */
  focus: GraphNode | null
  /** How far the rest has stepped back, 0 → 1. */
  focusAmount: number
  height: number
  mode: AtlasMode
  model: GraphModel
  palette: Palette
  ratio: number
  view: GraphView
  width: number
}

/** The outer end of a stepped-back record: still there, no longer competing. */
const DIMMED = 0.14
const LABEL_MAX = { entities: 26, facts: 34 }
/** Facts are sentences: few names at rest, more as the graph comes closer. */
const FACT_LABELS = 9
const LABEL_SIZE = 11
const LABEL_GAP = 5

let probe: CanvasRenderingContext2D | null = null

/** Any CSS colour the theme uses (hex, rgb, oklch…) as sRGB bytes, read back off a 1×1 canvas. */
function toRgb(color: string, fallback: Rgb): Rgb {
  probe ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true })

  if (!probe || !color) {
    return fallback
  }

  probe.clearRect(0, 0, 1, 1)
  probe.fillStyle = color
  probe.fillRect(0, 0, 1, 1)

  const [r, g, b, a] = probe.getImageData(0, 0, 1, 1).data

  return a ? [r, g, b] : fallback
}

const mix = (a: Rgb, b: Rgb, t: number): Rgb => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t
]

const rgba = ([r, g, b]: Rgb, alpha = 1) =>
  `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${Math.max(0, Math.min(1, alpha))})`

/** The colour actually painted behind the canvas: the first ancestor with a background of its own. */
function pageColor(el: Element, fallback: Rgb): Rgb {
  for (let node: Element | null = el; node; node = node.parentElement) {
    const color = getComputedStyle(node).backgroundColor

    if (color && color !== 'transparent' && !/rgba\(.*,\s*0\)$/.test(color)) {
      return toRgb(color, fallback)
    }
  }

  return fallback
}

export function readPalette(el: Element): Palette {
  const css = getComputedStyle(el)
  const read = (name: string, fallback: Rgb) => toRgb(css.getPropertyValue(name).trim(), fallback)
  const text = read('--ui-text-primary', [17, 24, 39])
  const dark = text[1] > 128
  const bg = pageColor(el, dark ? [20, 20, 22] : [255, 255, 255])

  return {
    bg,
    font: css.fontFamily,
    groups: GROUP_VARS.map(name => read(name, text)),
    ink: mix(bg, text, 0.42),
    muted: read('--ui-text-tertiary', [107, 114, 128]),
    text
  }
}

const colorOf = (node: GraphNode, palette: Palette) =>
  node.group === null ? palette.ink : palette.groups[node.group % palette.groups.length]

/** The points around a set of records, in order (Andrew's monotone chain). */
export function hull(points: readonly { x: number; y: number }[]): { x: number; y: number }[] {
  const sorted = [...points].sort((a, b) => a.x - b.x || a.y - b.y)

  if (sorted.length < 3) {
    return sorted
  }

  const side = (list: typeof sorted) => {
    const chain: typeof sorted = []

    for (const p of list) {
      while (chain.length > 1) {
        const [a, b] = chain.slice(-2)

        if ((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x) > 0) {
          break
        }

        chain.pop()
      }

      chain.push(p)
    }

    return chain.slice(0, -1)
  }

  return [...side(sorted), ...side([...sorted].reverse())]
}

/** Which records stand in front: everything, one group, or the focus and its neighbours. */
function presence({ focus, focusAmount, model, view }: Frame) {
  const near = focus ? new Set([focus, ...(model.neighbours.get(focus.id) ?? [])]) : null

  return {
    link: ({ source, target }: GraphLink) => {
      const grouped = view.group === null || (source.group === view.group && target.group === view.group)
      const touched = !focus || source === focus || target === focus

      return (grouped ? 1 : DIMMED / 2) * (touched ? 1 : 1 - (1 - DIMMED) * focusAmount)
    },
    node: (node: GraphNode) =>
      (view.group === null || node.group === view.group ? 1 : DIMMED) *
      (!near || near.has(node) ? 1 : 1 - (1 - DIMMED) * focusAmount)
  }
}

type Presence = ReturnType<typeof presence>

/** Each group stands on a faint ground in its colour, so a theme reads as one place even between its records. */
function drawGrounds(ctx: CanvasRenderingContext2D, { focusAmount, model, palette, view }: Frame) {
  model.groups.forEach((_, group) => {
    const shape = hull(model.nodes.filter(node => node.group === group))
    const strength = view.group !== null && view.group !== group ? 0.012 : 0.055 - 0.03 * focusAmount
    const color = rgba(mix(palette.bg, palette.groups[group % palette.groups.length], strength))

    ctx.beginPath()
    shape.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)))
    ctx.closePath()
    ctx.lineJoin = 'round'
    ctx.lineWidth = 64
    ctx.strokeStyle = color
    ctx.fillStyle = color
    ctx.stroke()
    ctx.fill()
  })
}

function drawLinks(ctx: CanvasRenderingContext2D, frame: Frame, shown: Presence) {
  const { camera, focus, focusAmount, model, palette, view } = frame

  for (const link of model.links) {
    if (view.hiddenKinds.includes(link.type)) {
      continue
    }

    const { source, strength, target } = link
    const lit = focus && (source === focus || target === focus) ? focusAmount : 0
    const inside = source.group !== null && source.group === target.group
    const base = inside ? mix(palette.ink, colorOf(source, palette), 0.55) : palette.ink
    const alpha = (inside ? 0.26 + 0.3 * strength : 0.2) + 0.45 * lit

    ctx.beginPath()
    ctx.moveTo(source.x, source.y)
    ctx.lineTo(target.x, target.y)
    ctx.lineWidth = (0.8 + 0.9 * strength + 0.6 * lit) / Math.sqrt(camera.k)
    ctx.strokeStyle = rgba(lit ? mix(base, colorOf(focus!, palette), lit) : base, alpha * shown.link(link))
    ctx.stroke()
  }
}

function drawNodes(ctx: CanvasRenderingContext2D, frame: Frame, shown: Presence) {
  const { focus, focusAmount, model, palette } = frame

  for (const node of model.nodes) {
    const there = shown.node(node)
    // The strong ones carry the full colour; the light ones a softer one, never see-through over a link.
    const color = mix(palette.bg, colorOf(node, palette), (0.55 + 0.45 * node.heat) * there)

    ctx.beginPath()
    ctx.arc(node.x, node.y, node.r + 1.5, 0, Math.PI * 2)
    ctx.fillStyle = rgba(palette.bg)
    ctx.fill()
    ctx.beginPath()
    ctx.arc(node.x, node.y, node.r, 0, Math.PI * 2)
    ctx.fillStyle = rgba(color)
    ctx.fill()

    if (node === focus) {
      ctx.beginPath()
      ctx.arc(node.x, node.y, node.r + 4, 0, Math.PI * 2)
      ctx.lineWidth = 1.75
      ctx.strokeStyle = rgba(colorOf(node, palette), 0.9 * focusAmount)
      ctx.stroke()
    }
  }
}

interface Box {
  bottom: number
  left: number
  right: number
  top: number
}

const overlap = (a: Box, b: Box) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom

interface NamePlace {
  /** From the record's middle to its name. */
  away: number
  half: number
  /** Shows even where it is tight; any other name waits for room. */
  must: boolean
  others: readonly Box[]
  size: number
  taken: readonly Box[]
  width: number
  x: number
  y: number
}

/** Where a name goes: under its record, over it, or at either side, whichever covers least. */
function placeName({ away, half, must, others, size, taken, width, x, y }: NamePlace) {
  const middle = Math.min(Math.max(x, half), width - half)

  const boxes = (
    [
      [middle, y + away],
      [middle, y - away - size],
      [x + away + half, y - size / 2],
      [x - away - half, y - size / 2]
    ] as const
  ).map(([center, top]) => ({ bottom: top + size + 2, center, left: center - half, right: center + half, top }))

  // Another name in the way weighs more than a record under it.
  const costs = boxes.map(
    box => 4 * taken.filter(other => overlap(box, other)).length + others.filter(disc => overlap(box, disc)).length
  )

  const least = Math.min(...costs)

  return least === 0 || must ? boxes[costs.indexOf(least)] : null
}

/** Who is named, strongest first: the focus, then its neighbours, then the rest while there is room for more. */
function namesInOrder({ focus, mode, model }: Frame) {
  const near = new Set(focus ? model.neighbours.get(focus.id) : [])
  const rank = (node: GraphNode) => (node === focus ? 2e6 : near.has(node) ? 1e6 : 0) + node.weight
  const few = mode === 'entities' || near.size < 12

  return {
    asked: (node: GraphNode) => node === focus || (few && near.has(node)),
    nodes: [...model.nodes].sort((a, b) => rank(b) - rank(a))
  }
}

/** The names, strongest record first; one that would lie over another name is left out until there is room. */
function drawLabels(ctx: CanvasRenderingContext2D, frame: Frame, shown: Presence) {
  const { camera, focus, height, mode, model, palette, view, width } = frame
  const facts = mode !== 'entities'
  const { asked, nodes } = namesInOrder(frame)
  const budget = !view.labels ? 0 : facts ? Math.round(FACT_LABELS * camera.k ** 2) : Infinity
  const taken: Box[] = []
  const discs = model.nodes.map((node): Box & { node: GraphNode } => {
    const [x, y, r] = [camera.x + node.x * camera.k, camera.y + node.y * camera.k, node.r * camera.k]

    return { bottom: y + r, left: x - r, node, right: x + r, top: y - r }
  })
  let written = 0

  ctx.textAlign = 'center'
  ctx.textBaseline = 'top'
  ctx.lineJoin = 'round'

  for (const node of nodes) {
    if (!asked(node) && written >= budget) {
      continue
    }

    const x = camera.x + node.x * camera.k
    const y = camera.y + node.y * camera.k
    const large = node.heat > 0.75 && !facts
    const size = LABEL_SIZE + (large ? 1.5 : 0)

    if (x < 0 || x > width || y < 0 || y > height) {
      continue
    }

    ctx.font = `${large || node === focus ? 600 : 450} ${size}px ${frame.palette.font}`

    const text = shortLabel(node, facts ? LABEL_MAX.facts : LABEL_MAX.entities)
    const half = ctx.measureText(text).width / 2 + 3
    const away = node.r * camera.k + LABEL_GAP
    const box = placeName({
      away,
      half,
      must: node === focus || large,
      others: discs.filter(disc => disc.node !== node),
      size,
      taken,
      width,
      x,
      y
    })

    if (!box) {
      continue
    }

    taken.push(box)
    written++
    ctx.lineWidth = 3.5
    ctx.strokeStyle = rgba(palette.bg, 0.92)
    ctx.strokeText(text, box.center, box.top)
    ctx.fillStyle = rgba(
      large || node === focus ? palette.text : mix(palette.muted, palette.text, 0.35),
      shown.node(node)
    )
    ctx.fillText(text, box.center, box.top)
  }
}

export function paint(ctx: CanvasRenderingContext2D, frame: Frame) {
  const { camera, height, ratio, width } = frame
  const shown = presence(frame)

  ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
  ctx.clearRect(0, 0, width, height)
  ctx.translate(camera.x, camera.y)
  ctx.scale(camera.k, camera.k)
  drawGrounds(ctx, frame)
  drawLinks(ctx, frame, shown)
  drawNodes(ctx, frame, shown)
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
  drawLabels(ctx, frame, shown)
}
