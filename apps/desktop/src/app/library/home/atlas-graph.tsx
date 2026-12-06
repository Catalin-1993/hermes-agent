import {
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  forceX,
  forceY,
  type Simulation,
  type SimulationLinkDatum,
  type SimulationNodeDatum
} from 'd3-force'
import { useEffect, useMemo, useRef, useState } from 'react'

import { MEMORY_GLYPHS, MemoryCard, MemoryRecord } from '@/components/memory/memory-card'
import { Button } from '@/components/ui/button'
import { Codicon } from '@/components/ui/codicon'
import { Tip } from '@/components/ui/tooltip'
import { useI18n } from '@/i18n'

import { $atlasSelection, type AtlasLink, type AtlasMode, type AtlasNode, selectionKindFor } from './atlas-data'

/*
 * The memory drawn the way the Home screen draws it around the brain: a constellation straight on the page. Each kind of
 * memory has its colour (memory-card.css) — stars warm from silver into it as they gather links, the strongest wear the
 * kind's glyph on a small badge, and links are hairline filaments with pulses of that colour running along them.
 * Hovering a star badges it, sends a ripple out from it and draws its links out from it to its neighbours; the card
 * beside it is the Home screen's. The figure drifts and breathes slowly; with reduced motion it is drawn once, still.
 */

interface GNode extends AtlasNode, SimulationNodeDatum {
  r: number
  /** 0 (few links / mentions) → 1 (many): how warm, large and bright the star is. */
  heat: number
  /** Where it appears in the intro, 0 (centre, first) → 1 (rim, last). */
  order: number
  /** Which galaxy it belongs to: its community among the links. */
  galaxy: number
  /** Its own phase, so the stars neither drift nor twinkle in step. */
  phase: number
  x: number
  y: number
}

interface GLink extends SimulationLinkDatum<GNode> {
  /** How far, and which way, the filament bows off the straight line. */
  bend: number
  source: GNode
  target: GNode
  type: string
  /** Its weight among the graph's links, 0 → 1. */
  strength: number
  weight: number
}

interface Camera {
  k: number
  x: number
  y: number
}

interface Pulse {
  delay: number
  duration: number
  forward: boolean
  link: GLink
  start: number
}

type Rgb = readonly [number, number, number]

interface Palette {
  /** The page under the canvas: the graph has no surface of its own. */
  bg: Rgb
  dark: boolean
  /** The filaments and the stars' cool end: silver on dark, graphite on light. */
  ink: Rgb
  kinds: Record<string, Rgb>
  text: Rgb
  textMuted: Rgb
  /** The kind's colour (memory-card.css), and its white-hot middle. */
  warm: Rgb
  warmCore: Rgb
}

/** Link kinds shown in the legend, in order; anything else is drawn as `semantic`. */
export const LINK_KINDS = ['semantic', 'temporal', 'entity', 'causal', 'cooccurrence'] as const

const LINK_VAR: Record<string, string> = {
  causal: '--ui-purple',
  cooccurrence: '--ui-accent',
  entity: '--ui-orange',
  semantic: '--ui-blue',
  temporal: '--ui-cyan'
}

const MIN_K = 0.25
const MAX_K = 4
const HIT_SLOP = 6
// Fact labels are sentences: only the strongest few carry one until a node is hovered.
const TOP_LABELS = 6
const INTRO_MS = 1400
const FIT_EVENT = 'atlas-fit'
// How much of a filament's hue is its kind; the rest is the silver of the whole figure.
const KIND_TINT = 0.32
// Settled, the figure only drifts: 30 frames a second is plenty and halves the cost.
const IDLE_FRAME_MS = 1000 / 30

// The deep field behind the galaxies: three layers, the nearer ones fewer, larger and moving more.
const FIELD_LAYERS = [
  { count: 150, depth: 0.12, r: [0.25, 0.55] },
  { count: 80, depth: 0.3, r: [0.45, 0.85] },
  { count: 34, depth: 0.6, r: [0.7, 1.25] }
] as const

const MAX_GALAXIES = 6
// A press held this long on the graph flies in toward the star, for as long as it is held; letting go springs back.
const HOLD_MS = 220
// The hold's top zoom speed (natural log of the factor per second) and how fast it builds to it.
const HOLD_RATE = 1.5
const HOLD_RAMP_MS = 380
// The canvas's lean: degrees per unit of sway.
const LEAN_DEG = 0.5

/** A spring for the camera: how hard it pulls, and how much bounce it keeps (1 settles without overshoot). */
interface Spring {
  damping: number
  stiffness: number
}

const FOLLOW: Spring = { damping: 1, stiffness: 260 }
const SPRING_BACK: Spring = { damping: 0.7, stiffness: 120 }
// The strongest few wear their kind's glyph even at rest, as the Home screen's clusters do.
const BADGES = 4
const RIPPLE_MS = 700

let probe: CanvasRenderingContext2D | null = null

/** Any CSS color the theme uses (hex, rgb, oklch…) as sRGB bytes, read back off a 1×1 canvas. */
function toRgb(color: string, fallback: Rgb): Rgb {
  probe ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true })

  if (!probe || !color) {
    return fallback
  }

  probe.clearRect(0, 0, 1, 1)
  probe.fillStyle = '#000'
  probe.fillStyle = color
  probe.fillRect(0, 0, 1, 1)
  const [r, g, b, a] = probe.getImageData(0, 0, 1, 1).data

  return a ? [r, g, b] : fallback
}

const luminance = ([r, g, b]: Rgb) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255

const mix = (a: Rgb, b: Rgb, t: number): Rgb => [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * t) as unknown as Rgb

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

function readPalette(el: Element, mode: AtlasMode): Palette {
  const css = getComputedStyle(el)
  const v = (name: string, fallback: Rgb) => toRgb(css.getPropertyValue(name).trim(), fallback)
  const text = v('--ui-text-primary', [17, 24, 39])
  const dark = luminance(text) > 0.5
  const ink: Rgb = dark ? [214, 214, 212] : mix(text, [120, 120, 128], 0.35)
  const tint = v(`--memory-${mode}`, dark ? [255, 176, 86] : [214, 120, 30])

  return {
    bg: pageColor(el, dark ? [20, 20, 22] : [255, 255, 255]),
    dark,
    ink,
    kinds: Object.fromEntries(
      Object.entries(LINK_VAR).map(([kind, name]) => [kind, mix(ink, v(name, [59, 130, 246]), KIND_TINT)])
    ),
    text,
    textMuted: v('--ui-text-tertiary', [107, 114, 128]),
    warm: tint,
    warmCore: dark ? mix(tint, [255, 255, 255], 0.55) : mix(tint, [255, 255, 255], 0.2)
  }
}

/** A star's color: the figure's silver, taking on its kind's colour as it gathers links. */
const starColor = (p: Palette, heat: number) => mix(p.ink, p.warm, 0.35 + 0.65 * heat ** 1.2)

const shortLabel = (node: AtlasNode, max: number) => {
  const text = (node.label || node.text).replace(/\.{3}$/, '…').trim()

  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text
}

/** A stable 0 → 1 from an id, so a node keeps its phase and a link its bow across reloads. */
function hash(text: string) {
  let h = 2166136261

  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  }

  return (h >>> 0) / 4294967296
}

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

const clamp01 = (value: number) => Math.max(0, Math.min(1, value))
const easeOut = (value: number) => 1 - (1 - clamp01(value)) ** 3

/** Communities among the links (label propagation, in a fixed order so the same memory groups the same way):
 *  each becomes a galaxy. Crumbs of one or two join the neighbour they lean on; lone stars are shared out. */
function communities(nodes: GNode[], links: GLink[]): number[] {
  const index = new Map(nodes.map((n, i) => [n.id, i]))
  const adjacent = nodes.map(() => [] as { i: number; w: number }[])

  for (const l of links) {
    const a = index.get(l.source.id)!
    const b = index.get(l.target.id)!

    adjacent[a].push({ i: b, w: 0.5 + l.strength })
    adjacent[b].push({ i: a, w: 0.5 + l.strength })
  }

  const label = nodes.map((_, i) => i)

  for (let round = 0; round < 10; round++) {
    let changed = false

    for (let i = 0; i < nodes.length; i++) {
      if (!adjacent[i].length) {
        continue
      }

      const votes = new Map<number, number>()

      for (const { i: j, w } of adjacent[i]) {
        votes.set(label[j], (votes.get(label[j]) ?? 0) + w)
      }

      let best = label[i]
      let bestVote = votes.get(best) ?? 0

      for (const [candidate, vote] of votes) {
        if (vote > bestVote || (vote === bestVote && candidate < best)) {
          best = candidate
          bestVote = vote
        }
      }

      if (best !== label[i]) {
        label[i] = best
        changed = true
      }
    }

    if (!changed) {
      break
    }
  }

  const sizes = new Map<number, number>()

  label.forEach(l => sizes.set(l, (sizes.get(l) ?? 0) + 1))

  // Small groups fold into the group of their strongest neighbour.
  label.forEach((l, i) => {
    if ((sizes.get(l) ?? 0) < 3 && adjacent[i].length) {
      const lean = [...adjacent[i]].sort((a, b) => (sizes.get(label[b.i]) ?? 0) - (sizes.get(label[a.i]) ?? 0))[0]

      label[i] = label[lean.i]
    }
  })

  const counted = new Map<number, number>()

  label.forEach((l, i) => adjacent[i].length && counted.set(l, (counted.get(l) ?? 0) + 1))

  const ranked = [...counted.entries()]
    .filter(([, n]) => n >= 3)
    .sort((a, b) => b[1] - a[1])
    .map(([l]) => l)
  const kept = ranked.slice(0, MAX_GALAXIES)
  const galaxyOf = new Map(kept.map((l, g) => [l, g]))
  const total = Math.max(1, kept.length)

  return label.map((l, i) => galaxyOf.get(l) ?? Math.floor(hash(nodes[i].id) * total))
}

interface Galaxy {
  arms: number
  /** How round it looks: 1 face-on, less for one seen at an angle. */
  aspect: number
  members: GNode[]
  particles: { arm: number; jitter: number; phase: number; size: number; t: number }[]
  /** Direction and speed of its slow turn. */
  spin: number
  tilt: number
}

function shapeGalaxies(nodes: GNode[], count: number): Galaxy[] {
  return Array.from({ length: count }, (_, g) => {
    const members = nodes.filter(n => n.galaxy === g)
    const seed = (k: string) => hash(`galaxy${g}${k}`)
    const arms = 2 + Math.floor(seed('arms') * 2)
    const total = Math.min(520, 180 + members.length * 10)

    return {
      arms,
      aspect: 0.48 + seed('aspect') * 0.38,
      members,
      particles: Array.from({ length: total }, (_, i) => ({
        arm: i % arms,
        jitter: hash(`g${g}j${i}`) - 0.5,
        phase: hash(`g${g}p${i}`) * Math.PI * 2,
        size: 0.7 + hash(`g${g}s${i}`) ** 3 * 1.6,
        // More dust toward the core, thinning out along the arms.
        t: hash(`g${g}t${i}`) ** 1.6
      })),
      spin: (seed('dir') < 0.5 ? -1 : 1) * (0.000012 + seed('speed') * 0.00001),
      tilt: seed('tilt') * Math.PI
    }
  })
}

function build(nodes: readonly AtlasNode[], links: readonly AtlasLink[], mode: AtlasMode) {
  // Heat is a node's rank among its peers, so a dense graph still spreads from cool to warm.
  const ranked = [...nodes].map(n => n.weight).sort((a, b) => a - b)
  const rank = (weight: number) => (ranked.length > 1 ? ranked.indexOf(weight) / (ranked.length - 1) : 0.5)
  const entities = mode === 'entities'

  const gnodes: GNode[] = nodes.map((n, i) => {
    const heat = rank(n.weight)
    // Seed on a small spiral so the first frame is already a cluster, not a pile at the origin.
    const angle = i * 2.399
    const radius = 12 * Math.sqrt(i + 1)

    return {
      ...n,
      galaxy: 0,
      heat,
      order: 0,
      phase: hash(n.id) * Math.PI * 2,
      r: entities ? 2.2 + heat * 4.4 : 1.6 + heat * 2.6,
      x: Math.cos(angle) * radius,
      y: Math.sin(angle) * radius
    }
  })

  const byId = new Map(gnodes.map(n => [n.id, n]))
  const maxLinkWeight = Math.max(1, ...links.map(l => l.weight))

  const glinks: GLink[] = links.flatMap(l => {
    const source = byId.get(l.source)
    const target = byId.get(l.target)
    const bow = hash(`${l.source}>${l.target}`)

    return source && target
      ? [
          {
            bend: (bow - 0.5) * 0.36,
            source,
            target,
            strength: l.weight / maxLinkWeight,
            type: l.type,
            weight: l.weight
          }
        ]
      : []
  })

  const neighbours = new Map<string, Set<string>>()

  for (const l of glinks) {
    neighbours.set(l.source.id, (neighbours.get(l.source.id) ?? new Set()).add(l.target.id))
    neighbours.set(l.target.id, (neighbours.get(l.target.id) ?? new Set()).add(l.source.id))
  }

  const membership = communities(gnodes, glinks)

  gnodes.forEach((n, i) => {
    n.galaxy = membership[i]
  })

  const galaxyCount = Math.max(1, ...membership.map(g => g + 1))
  // The galaxies spread out on a sunflower around the largest, each pulling its own stars in.
  const spacing = entities ? 300 : 250

  const centres = Array.from({ length: galaxyCount }, (_, g) => ({
    x: g ? Math.cos(g * 2.39996) * spacing * Math.sqrt(g) : 0,
    y: g ? Math.sin(g * 2.39996) * spacing * Math.sqrt(g) * 0.8 : 0
  }))

  for (const n of gnodes) {
    n.x += centres[n.galaxy].x
    n.y += centres[n.galaxy].y
  }

  const sim: Simulation<GNode, GLink> = forceSimulation(gnodes)
    .velocityDecay(0.5)
    .force(
      'link',
      forceLink<GNode, GLink>(glinks)
        .distance(entities ? 96 : 74)
        .strength(l => 0.04 + 0.12 * l.strength)
    )
    .force('charge', forceManyBody<GNode>().strength(entities ? -280 : -190))
    .force('x', forceX<GNode>(n => centres[n.galaxy].x).strength(galaxyCount > 1 ? 0.09 : 0.055))
    .force('y', forceY<GNode>(n => centres[n.galaxy].y).strength(galaxyCount > 1 ? 0.09 : 0.055))
    .force(
      'collide',
      forceCollide<GNode>(n => n.r + 10)
    )
    .stop()

  const byWeight = [...gnodes].sort((a, b) => b.weight - a.weight)
  const strongest = new Set(byWeight.slice(0, TOP_LABELS).map(n => n.id))
  const badged = new Set(byWeight.slice(0, BADGES).map(n => n.id))

  return {
    badged,
    byId,
    galaxies: shapeGalaxies(gnodes, galaxyCount),
    links: glinks,
    neighbours,
    nodes: gnodes,
    sim,
    strongest
  }
}

/** Stars come out from the centre of the figure: each node's turn, by its distance from the middle. */
function orderIntro(nodes: GNode[]) {
  const cx = nodes.reduce((sum, n) => sum + n.x, 0) / (nodes.length || 1)
  const cy = nodes.reduce((sum, n) => sum + n.y, 0) / (nodes.length || 1)
  const far = Math.max(1, ...nodes.map(n => Math.hypot(n.x - cx, n.y - cy)))

  for (const n of nodes) {
    n.order = Math.hypot(n.x - cx, n.y - cy) / far
  }
}

function fit(nodes: readonly GNode[], width: number, height: number, maxK: number): Camera {
  if (!nodes.length || !width || !height) {
    return { k: 1, x: width / 2, y: height / 2 }
  }

  const xs = nodes.map(n => n.x)
  const ys = nodes.map(n => n.y)
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const pad = 80
  const raw = Math.min((width - pad * 2) / (x1 - x0 || 1), (height - pad * 2) / (y1 - y0 || 1))
  // A sparse graph fills the frame, but is not blown up past a comfortable size.
  const k = Math.min(maxK, Math.max(MIN_K, raw))

  return { k, x: width / 2 - ((x0 + x1) / 2) * k, y: height / 2 - ((y0 + y1) / 2) * k }
}

/** The control point of a link's filament: a quadratic curve bowed off the straight line by `bend`. */
function curve(l: GLink, ax: number, ay: number, bx: number, by: number) {
  const mx = (ax + bx) / 2
  const my = (ay + by) / 2
  const cx = mx - (by - ay) * l.bend
  const cy = my + (bx - ax) * l.bend

  return { cx, cy }
}

/** The first `t` of a filament, from `a`: the part already drawn out when a star's links grow from it. */
function partial(t: number, ax: number, ay: number, cx: number, cy: number, bx: number, by: number) {
  const end = along(t, ax, ay, cx, cy, bx, by)

  return { cx: ax + (cx - ax) * t, cy: ay + (cy - ay) * t, x: end.x, y: end.y }
}

function along(t: number, ax: number, ay: number, cx: number, cy: number, bx: number, by: number) {
  const u = 1 - t

  return { x: u * u * ax + 2 * u * t * cx + t * t * bx, y: u * u * ay + 2 * u * t * cy + t * t * by }
}

interface AtlasGraphProps {
  links: readonly AtlasLink[]
  mode: AtlasMode
  nodes: readonly AtlasNode[]
  onSelect: (node: AtlasNode | null) => void
}

/** The memory as a constellation: one star per memory (or entity), drawn on a canvas. Scroll zooms,
 *  dragging pans, hovering lights a node's neighbours, clicking opens it beside the graph. */
export function AtlasGraph({ links, mode, nodes, onSelect }: AtlasGraphProps) {
  const { t } = useI18n()
  const copy = t.library.home
  const wrapRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [hover, setHover] = useState<{ node: AtlasNode; r: number; x: number; y: number } | null>(null)
  const heaviest = useMemo(() => Math.max(1, ...nodes.map(node => node.weight)), [nodes])
  useEffect(() => {
    const wrap = wrapRef.current
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')

    if (!wrap || !canvas || !ctx) {
      return
    }

    const graph = build(nodes, links, mode)
    const still = reducedMotion()
    const entities = mode === 'entities'
    // Entities are few and named: they may come closer than a cloud of facts.
    const maxFit = entities ? 2.4 : 2.2
    const fontFamily = getComputedStyle(wrap).fontFamily || 'system-ui, sans-serif'
    let palette = readPalette(wrap, mode)
    const glyph = new Path2D(MEMORY_GLYPHS[mode])
    // When the pointer last came onto a star: its ripple runs from then.
    let hoveredAt = 0
    let size = { h: wrap.clientHeight, w: wrap.clientWidth }
    let camera: Camera = { k: 1, x: size.w / 2, y: size.h / 2 }
    let target: Camera = camera
    let touched = false
    let hovered: GNode | null = null
    // The focus fades in and out rather than snapping: `shown` is the node it fades from or to.
    let shown: GNode | null = null
    let focusAmount = 0
    let frame = 0
    let lastPaint = 0
    // Something the owner did (pan, zoom, resize, theme) that the next frame must show, whatever the throttle.
    let dirty = false
    let intersecting = true
    let born = performance.now()
    let visible = true
    let field: { depth: number; phase: number; r: number; x: number; y: number }[] = []
    // A quick pass of the pointer sways the figure: `kick` is what the motion asks, `sway` follows it softly.
    const kick = { x: 0, y: 0 }
    const sway = { x: 0, y: 0 }
    let lastPointer: { sx: number; sy: number } | null = null
    // While a press flies in or springs back, the camera rides a spring toward `target` instead of easing.
    let glide: Spring | null = null
    const velocity = { a: 0, b: 0, k: 0 }
    // How much of the lean toward a held star is in play, 0–1, and when the last frame ran.
    let holdLean = 0
    let lastTick = performance.now()

    const widths = new Map<string, number>()
    const pulses: Pulse[] = []
    const pulseCount = still ? 0 : Math.min(16, Math.max(3, Math.round(graph.links.length / 10)))

    /** A pulse sets off on a link — a strong one more often, and one of the focused star's while there is one. */
    const launch = (now: number, pulse?: Pulse): Pulse | null => {
      const focused = Boolean(shown && focusAmount > 0.3)
      const pool = focused ? graph.links.filter(l => l.source === shown || l.target === shown) : graph.links

      // Nothing to travel (a lone star in focus): the pulse rests a moment instead of retrying every frame.
      if (!pool.length) {
        if (pulse) {
          pulse.start = now
          pulse.delay = 900
          pulse.duration = 1
        }

        return null
      }

      let pick = pool[Math.floor(Math.random() * pool.length)]

      // Two draws, keep the stronger: busy links carry more signal without starving the rest.
      const other = pool[Math.floor(Math.random() * pool.length)]

      if (other.strength > pick.strength) {
        pick = other
      }

      const next: Pulse = pulse ?? { delay: 0, duration: 0, forward: true, link: pick, start: 0 }

      next.link = pick
      next.forward = focused ? pick.source === shown : Math.random() < 0.5
      next.duration = 1500 + Math.random() * 1400
      next.delay = Math.random() * 1800
      next.start = now

      return next
    }

    const seedDust = () => {
      field = FIELD_LAYERS.flatMap((layer, l) =>
        Array.from({ length: layer.count }, (_, i) => ({
          depth: layer.depth,
          phase: hash(`f${l}p${i}`) * Math.PI * 2,
          r: layer.r[0] + hash(`f${l}r${i}`) * (layer.r[1] - layer.r[0]),
          x: hash(`f${l}x${i}`) * size.w,
          y: hash(`f${l}y${i}`) * size.h
        }))
      )
    }

    const resize = () => {
      const dpr = window.devicePixelRatio || 1

      size = { h: wrap.clientHeight, w: wrap.clientWidth }
      canvas.width = Math.round(size.w * dpr)
      canvas.height = Math.round(size.h * dpr)
      canvas.style.width = `${size.w}px`
      canvas.style.height = `${size.h}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      seedDust()

      if (!touched) {
        target = fit(graph.nodes, size.w, size.h, maxFit)
        camera = target
      }
    }

    /** Where a node is drawn now: its place in the layout, plus a slow drift of its own. */
    const at = (n: GNode, now: number) => {
      if (still) {
        return { x: n.x, y: n.y }
      }

      const drift = entities ? 2.6 : 2.1
      // Parallax: the brighter, nearer stars move further with the sway than the faint ones.
      const depth = (0.35 + n.heat * 0.9) / camera.k

      return {
        x: n.x + Math.sin(now * 0.00032 + n.phase) * drift + sway.x * depth,
        y: n.y + Math.cos(now * 0.00027 + n.phase * 1.3) * drift + sway.y * depth
      }
    }

    const appear = (n: GNode, now: number) => (still ? 1 : easeOut((now - born - n.order * INTRO_MS * 0.55) / 650))

    const drawBackdrop = (now: number) => {
      const p = palette

      // No surface: a deep field straight on the page, its layers sliding apart as the figure moves.
      for (const d of field) {
        const twinkle = still ? 0.6 : 0.45 + 0.55 * Math.sin(now * 0.0011 + d.phase)
        const x = (((d.x + (camera.x + sway.x * 3) * d.depth * 0.25) % size.w) + size.w) % size.w
        const y = (((d.y + (camera.y + sway.y * 3) * d.depth * 0.25) % size.h) + size.h) % size.h

        ctx.fillStyle = rgba(p.ink, (p.dark ? 0.1 + d.depth * 0.22 : 0.07 + d.depth * 0.12) * twinkle)
        ctx.fillRect(x - d.r / 2, y - d.r / 2, d.r, d.r)
      }
    }

    /** Each community as a galaxy, in world space under its stars: a soft nebula, a bright core and spiral arms
     *  of dust turning slowly around where its stars are. */
    const drawGalaxies = (now: number, pos: Map<string, { x: number; y: number }>) => {
      const p = palette
      const k = camera.k

      for (const galaxy of graph.galaxies) {
        if (!galaxy.members.length) {
          continue
        }

        let cx = 0
        let cy = 0

        for (const n of galaxy.members) {
          const at_ = pos.get(n.id)!

          cx += at_.x
          cy += at_.y
        }

        cx /= galaxy.members.length
        cy /= galaxy.members.length

        let reach = 0

        for (const n of galaxy.members) {
          const at_ = pos.get(n.id)!

          reach = Math.max(reach, Math.hypot(at_.x - cx, at_.y - cy))
        }

        const radius = Math.max(90, reach * 1.15)
        const reveal = still ? 1 : easeOut((now - born) / 1600)
        const held = shown && shown.galaxy === galaxy.members[0].galaxy
        const dim = shown && !held ? 1 - 0.55 * focusAmount : 1
        const alpha = reveal * dim
        // Zoomed in close, a nebula would fill the whole view: it thins as it outgrows the frame.
        const onScreen = radius * 1.5 * k
        const haze = alpha * Math.min(1, (0.45 * Math.min(size.w, size.h)) / onScreen) ** 1.5
        const turn = still ? 0 : now * galaxy.spin

        ctx.save()
        ctx.translate(cx, cy)
        ctx.rotate(galaxy.tilt)
        ctx.scale(1, galaxy.aspect)

        // The nebula and the core.
        const nebula = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 1.5)

        nebula.addColorStop(0, rgba(p.warm, (p.dark ? 0.16 : 0.09) * haze))
        nebula.addColorStop(0.3, rgba(mix(p.warm, p.ink, 0.35), (p.dark ? 0.07 : 0.04) * haze))
        nebula.addColorStop(0.7, rgba(mix(p.warm, p.ink, 0.6), (p.dark ? 0.02 : 0.012) * haze))
        nebula.addColorStop(1, rgba(p.ink, 0))
        ctx.fillStyle = nebula
        ctx.beginPath()
        ctx.arc(0, 0, radius * 1.5, 0, Math.PI * 2)
        ctx.fill()

        const core = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 0.22)

        core.addColorStop(0, rgba(p.dark ? p.warmCore : p.warm, (p.dark ? 0.32 : 0.16) * haze))
        core.addColorStop(1, rgba(p.warm, 0))
        ctx.fillStyle = core
        ctx.beginPath()
        ctx.arc(0, 0, radius * 0.22, 0, Math.PI * 2)
        ctx.fill()

        // The arms: logarithmic spirals of dust, densest near the core.
        for (const dot of galaxy.particles) {
          const theta = turn + (dot.arm / galaxy.arms) * Math.PI * 2 + dot.t * 3.4 + dot.jitter * 0.55
          const rho = (0.06 + dot.t * 1.2) * radius * (1 + dot.jitter * 0.18)
          const twinkle = still ? 0.8 : 0.6 + 0.4 * Math.sin(now * 0.0013 + dot.phase)
          const tone = mix(p.ink, p.warm, 0.25 + 0.55 * (1 - dot.t))
          const r = dot.size / k

          ctx.fillStyle = rgba(tone, (p.dark ? 0.62 : 0.4) * (1 - dot.t * 0.7) * twinkle * alpha)
          ctx.fillRect(Math.cos(theta) * rho - r / 2, Math.sin(theta) * rho - r / 2, r, r)
        }

        ctx.restore()
      }
    }

    /** A star as the Home screen draws one: a small core in its colour inside a soft light of the same. */
    const drawStar = (n: GNode, x: number, y: number, r: number, alpha: number, now: number, focused: boolean) => {
      const p = palette
      const color = focused ? p.warm : starColor(p, n.heat)
      const twinkle = still ? 1 : 0.85 + 0.15 * Math.sin(now * 0.0016 + n.phase * 2)
      const halo = r * (focused ? 5.5 : 3.6)
      const light = ctx.createRadialGradient(x, y, 0, x, y, halo)

      light.addColorStop(0, rgba(color, (p.dark ? 0.34 : 0.2) * alpha * twinkle))
      light.addColorStop(0.4, rgba(color, (p.dark ? 0.1 : 0.06) * alpha * twinkle))
      light.addColorStop(1, rgba(color, 0))
      ctx.fillStyle = light
      ctx.beginPath()
      ctx.arc(x, y, halo, 0, Math.PI * 2)
      ctx.fill()

      const depth = 0.6 + 0.4 * Math.min(1, n.heat * 1.6 + (focused ? 1 : 0))
      const core = ctx.createRadialGradient(x, y, 0, x, y, r)
      const hot = p.dark ? mix(color, [255, 255, 255], 0.55) : color

      core.addColorStop(0, rgba(hot, alpha * depth))
      core.addColorStop(0.6, rgba(color, alpha * depth))
      core.addColorStop(1, rgba(color, alpha * depth * (p.dark ? 0.55 : 0.85)))
      ctx.fillStyle = core
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fill()
    }

    /** The kind's badge: a disc of the page's colour, a rim and the glyph in the kind's. `size` is its radius. */
    const drawBadge = (x: number, y: number, size: number, alpha: number, lit: number) => {
      const p = palette

      ctx.save()
      ctx.translate(x, y)
      ctx.shadowColor = rgba(p.warm, (0.35 + 0.45 * lit) * alpha)
      ctx.shadowBlur = (6 + 10 * lit) * camera.k
      ctx.fillStyle = rgba(p.bg, 0.96 * alpha)
      ctx.beginPath()
      ctx.arc(0, 0, size, 0, Math.PI * 2)
      ctx.fill()
      ctx.shadowBlur = 0
      ctx.strokeStyle = rgba(p.warm, (0.55 + 0.45 * lit) * alpha)
      ctx.lineWidth = Math.max(0.8, size * 0.12)
      ctx.stroke()
      ctx.scale(size / 5.6, size / 5.6)
      ctx.strokeStyle = rgba(p.warm, alpha)
      ctx.lineWidth = 0.9
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.stroke(glyph)
      ctx.restore()
    }

    /** The selected node, when the selection is one of this graph's. */
    const selectedNode = () => {
      const picked = $atlasSelection.get()

      return picked?.kind === selectionKindFor(mode) ? graph.byId.get(picked.id) : undefined
    }

    /** What the focus is heading to: the hovered star, else the selected one of this graph, else none. */
    const focusTarget = () => hovered ?? selectedNode() ?? null

    const draw = (now: number) => {
      const p = palette
      const selected = selectedNode()
      const selectedId = selected?.id ?? null
      const focus = focusTarget()

      // Fade the focus toward its node; switching nodes fades through the new one directly.
      if (focus) {
        shown = focus
      }

      focusAmount = still ? (focus ? 1 : 0) : focusAmount + ((focus ? 1 : 0) - focusAmount) * 0.16

      if (!focus && focusAmount < 0.01) {
        shown = null
      }

      const lit = shown ? (graph.neighbours.get(shown.id) ?? new Set<string>()) : null
      const k = camera.k
      const pos = new Map(graph.nodes.map(n => [n.id, at(n, now)]))

      ctx.clearRect(0, 0, size.w, size.h)
      drawBackdrop(now)

      ctx.save()
      ctx.translate(camera.x, camera.y)
      ctx.scale(k, k)
      ctx.globalCompositeOperation = p.dark ? 'lighter' : 'source-over'
      drawGalaxies(now, pos)
      ctx.globalCompositeOperation = 'source-over'
      ctx.lineCap = 'round'

      // Filaments: light adds up where they cross, as it does in the brain's web.
      ctx.globalCompositeOperation = p.dark ? 'lighter' : 'source-over'

      for (const l of graph.links) {
        const a = pos.get(l.source.id)!
        const b = pos.get(l.target.id)!
        const reveal = Math.min(appear(l.source, now), appear(l.target, now))
        const on = shown && (l.source === shown || l.target === shown)
        const base = (p.dark ? 0.035 : 0.05) + l.strength * (p.dark ? 0.1 : 0.12)
        const alpha = on ? base + (0.62 - base) * focusAmount : base * (1 - 0.7 * focusAmount)
        const { cx, cy } = curve(l, a.x, a.y, b.x, b.y)
        const color = on
          ? mix(p.kinds[l.type] ?? p.kinds.semantic, p.warm, 0.7 * focusAmount)
          : (p.kinds[l.type] ?? p.kinds.semantic)

        // The resting filament, dimmed while another star holds the focus.
        ctx.strokeStyle = rgba(color, (on ? base * (1 - focusAmount) : alpha) * reveal)
        ctx.lineWidth = (0.45 + 0.3 * l.strength) / k
        ctx.beginPath()
        ctx.moveTo(a.x, a.y)
        ctx.quadraticCurveTo(cx, cy, b.x, b.y)
        ctx.stroke()

        // A focused star's links draw out from it to each neighbour as the focus comes in.
        if (on && focusAmount > 0.01) {
          const out = l.source === shown
          const from = out ? a : b
          const to = out ? b : a
          const bent = curve(l, from.x, from.y, to.x, to.y)
          const grown = partial(
            easeOut(focusAmount),
            from.x,
            from.y,
            out ? cx : bent.cx,
            out ? cy : bent.cy,
            to.x,
            to.y
          )

          ctx.strokeStyle = rgba(color, 0.75 * focusAmount * reveal)
          ctx.lineWidth = (0.7 + 0.4 * l.strength) / k
          ctx.beginPath()
          ctx.moveTo(from.x, from.y)
          ctx.quadraticCurveTo(grown.cx, grown.cy, grown.x, grown.y)
          ctx.stroke()
        }
      }

      // Pulses of light travelling the filaments, each with a short fading tail.
      for (const pulse of pulses) {
        const elapsed = now - pulse.start - pulse.delay

        if (elapsed < 0) {
          continue
        }

        const progress = elapsed / pulse.duration

        if (progress >= 1) {
          launch(now, pulse)

          continue
        }

        const l = pulse.link
        const a = pos.get(l.source.id)!
        const b = pos.get(l.target.id)!
        const { cx, cy } = curve(l, a.x, a.y, b.x, b.y)
        const dim = shown && l.source !== shown && l.target !== shown ? 1 - 0.75 * focusAmount : 1
        const fade = Math.sin(Math.PI * progress) * dim

        const head = along(pulse.forward ? progress : 1 - progress, a.x, a.y, cx, cy, b.x, b.y)
        const glow = ctx.createRadialGradient(head.x, head.y, 0, head.x, head.y, 7 / k)

        glow.addColorStop(0, rgba(p.warm, 0.5 * fade))
        glow.addColorStop(1, rgba(p.warm, 0))
        ctx.fillStyle = glow
        ctx.beginPath()
        ctx.arc(head.x, head.y, 7 / k, 0, Math.PI * 2)
        ctx.fill()

        for (let step = 0; step < 5; step++) {
          const tt = clamp01(progress - step * 0.025)
          const point = along(pulse.forward ? tt : 1 - tt, a.x, a.y, cx, cy, b.x, b.y)

          ctx.fillStyle = rgba(step ? p.warm : p.warmCore, (step ? 0.4 / step : 1) * fade)
          ctx.beginPath()
          ctx.arc(point.x, point.y, (step ? 1.3 - step * 0.15 : 1.9) / k, 0, Math.PI * 2)
          ctx.fill()
        }
      }

      ctx.globalCompositeOperation = 'source-over'

      // Stars, the dim first so the lit ones sit on top.
      const order = [...graph.nodes].sort((a, b) => {
        const rank = (n: GNode) => (n === shown ? 3 : lit?.has(n.id) ? 2 : 1) + n.heat * 0.5

        return rank(a) - rank(b)
      })

      for (const n of order) {
        const { x, y } = pos.get(n.id)!
        const reveal = appear(n, now)
        const near = n === shown || lit?.has(n.id)
        const alpha = reveal * (near ? 1 : 1 - 0.72 * focusAmount)
        const lift = n === shown ? 0.3 * focusAmount : lit?.has(n.id) ? 0.15 * focusAmount : 0
        const r = n.r * (0.4 + 0.6 * reveal) * (1 + lift)

        drawStar(n, x, y, r, alpha, now, n === shown && focusAmount > 0.5)

        // The hovered star wears its kind's badge, large, and sends one ripple out; the strongest wear it small.
        if (n === shown && focusAmount > 0.01) {
          const age = still ? RIPPLE_MS : now - hoveredAt

          if (age < RIPPLE_MS) {
            const t = age / RIPPLE_MS

            ctx.strokeStyle = rgba(p.warm, 0.5 * (1 - t) * focusAmount)
            ctx.lineWidth = 1 / k
            ctx.beginPath()
            ctx.arc(x, y, (9 + 22 * easeOut(t)) / k, 0, Math.PI * 2)
            ctx.stroke()
          }

          drawBadge(x, y, (6 + 3 * easeOut(focusAmount)) / k, alpha * focusAmount, 1)
        } else if (graph.badged.has(n.id)) {
          drawBadge(x, y, Math.max(4.4 / k, r + 2.4 / k), alpha, near ? focusAmount : 0)
        }

        if (n.id === selectedId) {
          const breathe = still ? 0 : Math.sin(now * 0.003) * 1.2

          ctx.strokeStyle = rgba(p.warmCore, 0.85 * reveal)
          ctx.lineWidth = 1.2 / k
          ctx.beginPath()
          ctx.arc(x, y, r + (5 + breathe) / k, 0, Math.PI * 2)
          ctx.stroke()
          ctx.strokeStyle = rgba(p.warm, 0.25 * reveal)
          ctx.beginPath()
          ctx.arc(x, y, r + (10 + breathe * 1.5) / k, 0, Math.PI * 2)
          ctx.stroke()
        }
      }

      ctx.restore()
      drawLabels(now, pos, lit)
    }

    /** Labels in screen space, so they stay crisp at any zoom; a label that would overlap one already placed waits. */
    const drawLabels = (now: number, pos: Map<string, { x: number; y: number }>, lit: Set<string> | null) => {
      const p = palette
      const placed: { x0: number; x1: number; y0: number; y1: number }[] = []

      ctx.lineJoin = 'round'

      const wanted = graph.nodes
        .filter(
          n => n === shown || (entities && lit?.has(n.id) && focusAmount > 0.3) || graph.strongest.has(n.id) || entities
        )
        .sort((a, b) => (a === shown ? -1 : b === shown ? 1 : b.weight - a.weight))

      ctx.textBaseline = 'middle'

      for (const n of wanted) {
        // The hovered star is named by the card beside the pointer; a label as well would say it twice.
        if (n === hovered) {
          continue
        }

        const focused = n === shown && focusAmount > 0.05
        const reveal = appear(n, now)
        const near = n === shown || lit?.has(n.id)
        const alpha = reveal * (focused ? 0.4 + 0.6 * focusAmount : near ? 0.9 : 1 - 0.75 * focusAmount)

        if (alpha < 0.04) {
          continue
        }

        const { x, y } = pos.get(n.id)!
        // Past the star's flare, where it has one, so the name does not sit on the glint.
        // Past the star's badge, where it wears one, so the name never sits on the glyph.
        const badge = focused ? 9 : graph.badged.has(n.id) ? 5 : 0
        const sx = camera.x + x * camera.k + n.r * camera.k + badge + 11
        const sy = camera.y + y * camera.k
        const text = shortLabel(n, focused ? 64 : entities ? 26 : 30)

        const font = `${focused ? 600 : 500} ${focused ? 12.5 : 11.5}px ${fontFamily}`
        const key = `${font}|${text}`

        ctx.font = font
        let width = widths.get(key)

        if (width === undefined) {
          width = ctx.measureText(text).width
          widths.set(key, width)
        }

        const box = { x0: sx - 6, x1: sx + width + 8, y0: sy - 11, y1: sy + 11 }

        if (!focused && placed.some(b => box.x0 < b.x1 && box.x1 > b.x0 && box.y0 < b.y1 && box.y1 > b.y0)) {
          continue
        }

        placed.push(box)

        if (focused) {
          ctx.fillStyle = rgba(p.bg, 0.82 * alpha)
          ctx.strokeStyle = rgba(p.warm, 0.28 * alpha)
          ctx.lineWidth = 1
          ctx.beginPath()
          ctx.roundRect(sx - 7, sy - 11, width + 14, 22, 11)
          ctx.fill()
          ctx.stroke()
        } else {
          // A halo of the page's own color keeps the name legible over the filaments (cheaper than a shadow blur).
          ctx.strokeStyle = rgba(p.bg, 0.85 * alpha)
          ctx.lineWidth = 3.5
          ctx.strokeText(text, sx, sy)
        }

        ctx.fillStyle = rgba(focused ? p.text : near ? mix(p.textMuted, p.text, 0.5) : p.textMuted, alpha)
        ctx.fillText(text, sx, sy)
      }
    }

    /** One spring step of the camera toward `target`: zoom in log space, the middle's world point in pixels. */
    const springCamera = (spring: Spring, dt: number): boolean => {
      const cx = size.w / 2
      const cy = size.h / 2
      const friction = 2 * Math.sqrt(spring.stiffness) * spring.damping
      // The world point shown in the middle, scaled by the current zoom so the thresholds read in pixels.
      const scale = camera.k
      const now = { a: cx - camera.x, b: cy - camera.y, k: Math.log(camera.k) }
      const goal = {
        a: ((cx - target.x) / target.k) * scale,
        b: ((cy - target.y) / target.k) * scale,
        k: Math.log(target.k)
      }
      let busy = false

      for (const key of ['k', 'a', 'b'] as const) {
        velocity[key] += (-spring.stiffness * (now[key] - goal[key]) - friction * velocity[key]) * dt
        now[key] += velocity[key] * dt
        const eps = key === 'k' ? 0.0005 : 0.05
        busy ||= Math.abs(now[key] - goal[key]) > eps || Math.abs(velocity[key]) > eps * 4
      }

      if (!busy) {
        camera = target
        velocity.a = velocity.b = velocity.k = 0

        return false
      }

      const k = Math.exp(now.k)

      camera = { k, x: cx - (now.a / scale) * k, y: cy - (now.b / scale) * k }

      return true
    }

    const loop = (now: number) => {
      frame = 0

      const dt = Math.min(1 / 30, Math.max(0, (now - lastTick) / 1000))

      lastTick = now

      const settling = !still && graph.sim.alpha() > graph.sim.alphaMin()

      if (settling) {
        graph.sim.tick()

        // Until the owner pans or zooms, the camera follows the layout as it settles.
        if (!touched) {
          target = fit(graph.nodes, size.w, size.h, maxFit)
        }
      }

      // A held press flies in: the speed builds from nothing, the star drifts toward the middle.
      if (drag?.zooming) {
        const star = drag.star
        drag.world ??= { x: (drag.px - target.x) / target.k, y: (drag.py - target.y) / target.k }
        const focus = star ? at(star, now) : drag.world

        drag.rate += (HOLD_RATE - drag.rate) * (1 - Math.exp(-dt / (HOLD_RAMP_MS / 1000)))

        const fx = target.x + focus.x * target.k
        const fy = target.y + focus.y * target.k
        const k = Math.min(MAX_K, target.k * Math.exp(drag.rate * dt))
        const pull = 1 - Math.exp(-dt * 1.1)

        target = { k, x: fx - focus.x * k + (size.w / 2 - fx) * pull, y: fy - focus.y * k + (size.h / 2 - fy) * pull }
        touched = true
      }

      let gliding = false

      if (glide) {
        gliding = springCamera(glide, dt) || Boolean(drag?.zooming)

        if (!gliding) {
          glide = null
        }
      } else if (!touched || settling) {
        // The camera eases toward where it is headed instead of jumping with every tick.
        camera = still
          ? target
          : {
              k: camera.k + (target.k - camera.k) * 0.12,
              x: camera.x + (target.x - camera.x) * 0.12,
              y: camera.y + (target.y - camera.y) * 0.12
            }
      }

      // The sway settles back by itself; the canvas leans with it, and, while a press flies in, tips toward
      // the star it holds.
      if (!still) {
        const settle = 1 - Math.exp(-dt * 9)

        kick.x *= Math.exp(-dt * 6)
        kick.y *= Math.exp(-dt * 6)
        sway.x += (kick.x - sway.x) * settle
        sway.y += (kick.y - sway.y) * settle
        holdLean += ((drag?.zooming ? 1 : 0) - holdLean) * (1 - Math.exp(-dt * 5))

        const held = drag?.zooming ? { x: drag.px, y: drag.py } : null
        const toward = held ? { x: held.x / size.w - 0.5, y: held.y / size.h - 0.5 } : { x: 0, y: 0 }
        const rotateY = sway.x * LEAN_DEG + toward.x * 12 * holdLean
        const rotateX = -sway.y * LEAN_DEG - toward.y * 9 * holdLean
        const leaning = Math.abs(rotateX) > 0.02 || Math.abs(rotateY) > 0.02

        canvas.style.transform = leaning
          ? `perspective(1400px) rotateY(${rotateY.toFixed(3)}deg) rotateX(${rotateX.toFixed(3)}deg)`
          : ''
      }

      const swaying = Math.abs(sway.x) + Math.abs(sway.y) + Math.abs(kick.x) + Math.abs(kick.y) > 0.06
      const intro = !still && now - born < INTRO_MS * 1.6
      const easing =
        Math.abs(camera.k - target.k) > 0.001 ||
        Math.abs(camera.x - target.x) > 0.3 ||
        Math.abs(camera.y - target.y) > 0.3

      const busy =
        settling ||
        intro ||
        easing ||
        gliding ||
        swaying ||
        holdLean > 0.005 ||
        Boolean(drag?.zooming) ||
        Math.abs(focusAmount - (focusTarget() ? 1 : 0)) > 0.01

      if (dirty || busy || now - lastPaint >= IDLE_FRAME_MS - 2) {
        dirty = false
        lastPaint = now
        draw(now)
      }

      // Moving: keep going while on screen. Still: only while the layout or a fade is under way.
      if (visible && (!still || settling || busy)) {
        frame = requestAnimationFrame(loop)
      }
    }

    const redraw = () => {
      dirty = true

      if (!frame) {
        frame = requestAnimationFrame(loop)
      }
    }

    const stopWatchingSelection = $atlasSelection.listen(redraw)

    // "Fit to view" sits outside the canvas: it asks through an event on the wrapper.
    const onFit = () => {
      touched = false
      glide = null
      target = fit(graph.nodes, size.w, size.h, maxFit)
      redraw()
    }

    graph.sim.tick(still ? 300 : 40)
    orderIntro(graph.nodes)
    resize()
    born = performance.now()

    for (let i = 0; i < pulseCount; i++) {
      const pulse = launch(born)

      if (pulse) {
        pulse.delay = 600 + Math.random() * 2400
        pulses.push(pulse)
      }
    }

    redraw()

    const toWorld = (sx: number, sy: number) => ({ x: (sx - camera.x) / camera.k, y: (sy - camera.y) / camera.k })

    const hit = (sx: number, sy: number) => {
      const p = toWorld(sx, sy)
      const now = performance.now()
      let best: GNode | null = null
      let bestD = Infinity

      for (const n of graph.nodes) {
        const { x, y } = at(n, now)
        const d = Math.hypot(x - p.x, y - p.y)

        if (d < Math.max(n.r, 5) + HIT_SLOP / camera.k && d < bestD) {
          best = n
          bestD = d
        }
      }

      return best
    }

    let drag: {
      hold: number
      moved: boolean
      /** Where the camera was headed when the press began, and whether the owner had moved it: a hold springs back there. */
      origin: Camera
      originTouched: boolean
      px: number
      py: number
      rate: number
      star: GNode | null
      /** The point a hold on empty sky flies toward, fixed when the hold begins. */
      world?: { x: number; y: number }
      sx: number
      sy: number
      x: number
      y: number
      zooming: boolean
    } | null = null

    const local = (event: PointerEvent | WheelEvent) => {
      const box = canvas.getBoundingClientRect()

      return { sx: event.clientX - box.left, sy: event.clientY - box.top }
    }

    const onDown = (event: PointerEvent) => {
      const { sx, sy } = local(event)

      const pressed = {
        hold: 0,
        moved: false,
        origin: target,
        originTouched: touched,
        px: sx,
        py: sy,
        rate: 0,
        star: hit(sx, sy),
        sx,
        sy,
        x: camera.x,
        y: camera.y,
        zooming: false
      }

      pressed.hold = window.setTimeout(() => {
        if (drag === pressed && !pressed.moved && !still) {
          pressed.zooming = true
          glide = FOLLOW
          setHover(null)
          redraw()
        }
      }, HOLD_MS)
      drag = pressed
      canvas.setPointerCapture(event.pointerId)
    }

    const onMove = (event: PointerEvent) => {
      const { sx, sy } = local(event)

      // A quick pass leans the figure the way the pointer went; a slow one barely moves it.
      if (lastPointer && !still && !drag) {
        const dx = sx - lastPointer.sx
        const dy = sy - lastPointer.sy

        kick.x = Math.max(-14, Math.min(14, kick.x + dx * 0.06))
        kick.y = Math.max(-14, Math.min(14, kick.y + dy * 0.06))
        redraw()
      }

      lastPointer = { sx, sy }

      if (drag) {
        drag.px = sx
        drag.py = sy

        if (drag.zooming) {
          return
        }

        if (Math.hypot(sx - drag.sx, sy - drag.sy) > 3) {
          drag.moved = true
          touched = true
          glide = null
          window.clearTimeout(drag.hold)
        }

        if (drag.moved) {
          camera = { ...camera, x: drag.x + sx - drag.sx, y: drag.y + sy - drag.sy }
          target = camera
          canvas.style.cursor = 'grabbing'
          redraw()

          return
        }
      }

      const next = hit(sx, sy)

      if (next !== hovered) {
        hovered = next
        hoveredAt = performance.now()
        canvas.style.cursor = next ? 'pointer' : 'grab'

        if (next) {
          // The card stands beside the star itself, not the pointer, and stays put while the pointer is on it.
          const box = canvas.getBoundingClientRect()
          const { x, y } = at(next, hoveredAt)

          setHover({
            node: next,
            r: (next.r + 9) * camera.k,
            x: box.left + camera.x + x * camera.k,
            y: box.top + camera.y + y * camera.k
          })
        } else {
          setHover(null)
        }

        redraw()
      }
    }

    const onUp = (event: PointerEvent) => {
      const { sx, sy } = local(event)

      if (drag) {
        window.clearTimeout(drag.hold)
      }

      if (drag && !drag.moved && !drag.zooming) {
        onSelect(hit(sx, sy))
      }

      // Let go of a hold: the view springs back to where it was before the press.
      if (drag?.zooming) {
        target = drag.origin
        touched = drag.originTouched
        glide = SPRING_BACK
        redraw()
      }

      drag = null
      canvas.style.cursor = hovered ? 'pointer' : 'grab'
    }

    const onLeave = () => {
      lastPointer = null
      hovered = null
      setHover(null)
      redraw()
    }

    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      const { sx, sy } = local(event)
      const k = Math.min(MAX_K, Math.max(MIN_K, camera.k * Math.exp(-event.deltaY * 0.0015)))
      const p = toWorld(sx, sy)

      touched = true
      glide = null
      camera = { k, x: sx - p.x * k, y: sy - p.y * k }
      target = camera
      redraw()
    }

    const observer = new ResizeObserver(() => {
      resize()
      redraw()
    })

    // Off screen (another view, a hidden window) the figure stops drawing; it resumes where it was.
    const onScreen = new IntersectionObserver(([entry]) => {
      intersecting = Boolean(entry?.isIntersecting)
      visible = intersecting && document.visibilityState === 'visible'

      if (visible) {
        redraw()
      }
    })

    const onVisibility = () => {
      visible = intersecting && document.visibilityState === 'visible'

      if (visible) {
        redraw()
      }
    }

    // The theme can change while the page is open: colors are read again from the tokens. A skin or mode switch
    // re-reads at once; the root's inline style is also written by sash drags every frame, so a write there is only
    // checked once things go quiet, and only re-read when the colors it carries actually changed.
    const colorKey = () => {
      const css = getComputedStyle(wrap)

      return ['--ui-text-primary', '--ui-bg-editor', ...Object.values(LINK_VAR)]
        .map(name => css.getPropertyValue(name))
        .join('|')
    }

    let lastColors = colorKey()
    let styleCheck = 0

    const reread = () => {
      lastColors = colorKey()
      palette = readPalette(wrap, mode)
      redraw()
    }

    const themeWatch = new MutationObserver(records => {
      if (records.some(record => record.attributeName !== 'style')) {
        reread()

        return
      }

      window.clearTimeout(styleCheck)
      styleCheck = window.setTimeout(() => colorKey() !== lastColors && reread(), 250)
    })

    observer.observe(wrap)
    onScreen.observe(wrap)
    themeWatch.observe(document.documentElement, {
      attributeFilter: ['class', 'data-hermes-theme', 'data-hermes-mode', 'style'],
      attributes: true
    })
    document.addEventListener('visibilitychange', onVisibility)
    wrap.addEventListener(FIT_EVENT, onFit)
    canvas.addEventListener('pointerdown', onDown)
    canvas.addEventListener('pointermove', onMove)
    canvas.addEventListener('pointerup', onUp)
    canvas.addEventListener('pointerleave', onLeave)
    canvas.addEventListener('wheel', onWheel, { passive: false })
    canvas.style.cursor = 'grab'

    return () => {
      cancelAnimationFrame(frame)
      stopWatchingSelection()
      graph.sim.stop()
      observer.disconnect()
      onScreen.disconnect()
      themeWatch.disconnect()
      window.clearTimeout(styleCheck)
      document.removeEventListener('visibilitychange', onVisibility)
      wrap.removeEventListener(FIT_EVENT, onFit)
      canvas.removeEventListener('pointerdown', onDown)
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerup', onUp)
      canvas.removeEventListener('pointerleave', onLeave)
      canvas.removeEventListener('wheel', onWheel)
      setHover(null)
    }
  }, [links, mode, nodes, onSelect])

  return (
    <div className="relative size-full min-h-0 overflow-hidden" ref={wrapRef}>
      {/* No frame: the canvas fades out at its edges, so nothing ever shows its rectangle, zoomed or leaning. */}
      <canvas
        aria-label={copy.graphLabel}
        className="library-home-canvas absolute inset-0 block touch-none"
        ref={canvasRef}
        role="img"
      />
      {hover && (
        <MemoryCard
          anchor={{
            bottom: hover.y + hover.r,
            left: hover.x - hover.r,
            right: hover.x + hover.r,
            top: hover.y - hover.r
          }}
          kind={mode}
        >
          <MemoryRecord
            date={hover.node.date}
            kind={mode}
            label={hover.node.label}
            strength={hover.node.weight / heaviest}
            text={hover.node.text}
            weight={hover.node.weight}
          />
        </MemoryCard>
      )}
      <div className="absolute right-3 bottom-3">
        <Tip label={copy.fit}>
          <Button
            aria-label={copy.fit}
            onClick={() => wrapRef.current?.dispatchEvent(new Event(FIT_EVENT))}
            size="icon-sm"
            variant="ghost"
          >
            <Codicon name="screen-full" size="0.875rem" />
          </Button>
        </Tip>
      </div>
    </div>
  )
}
