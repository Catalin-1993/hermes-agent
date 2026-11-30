import type * as React from 'react'
import { type CSSProperties, Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'

import type { AtlasMode, AtlasNode } from '@/app/library/home/atlas-data'
import { GlyphPath, MemoryCard, MemoryGlyph, MemoryRecord, MemorySummary } from '@/components/memory/memory-card'

import type { MemoryCluster } from './intro-memory'

/* The memory around the empty chat's brain: each kind of memory is a cluster of its strongest records,
   set on tilted orbits that share the figure's centre and tethered to it, the way a product hero shows
   its constellation. Everything is measured against the figure's own box, so it scales and moves with it. */

/** The orbits' horizontal radii, as a share of the figure's width; each is flattened into a tilted ellipse. */
const ORBITS = [0.56, 0.74, 0.9] as const
const FLATTEN = 0.36
const TILT_DEG = -9
/** Where the brain's middle sits in its box (the drawing is a little top-heavy). */
const CENTRE = { x: 0.5, y: 0.46 } as const
/** A cluster's span, as a share of the figure's width. */
const CLUSTER_SPAN = 0.34
const PULSE_LENGTH = 400

/** The drawing's own brightest stars, as shares of its box (measured from public/intro-brain.png's alpha,
 *  brightest first). A tether lands on one of these, so the memory plugs into a light the brain already has. */
const GLINTS: readonly (readonly [number, number])[] = [
  [0.58, 0.247],
  [0.445, 0.19],
  [0.424, 0.357],
  [0.785, 0.257],
  [0.529, 0.458],
  [0.645, 0.175],
  [0.809, 0.679],
  [0.705, 0.2],
  [0.473, 0.496],
  [0.525, 0.124],
  [0.885, 0.538],
  [0.723, 0.405],
  [0.822, 0.409],
  [0.805, 0.331],
  [0.412, 0.086],
  [0.346, 0.097],
  [0.652, 0.409],
  [0.715, 0.734],
  [0.588, 0.116],
  [0.242, 0.131],
  [0.473, 0.072],
  [0.746, 0.665],
  [0.6, 0.546],
  [0.555, 0.694],
  [0.246, 0.224],
  [0.232, 0.388],
  [0.732, 0.331],
  [0.348, 0.192],
  [0.604, 0.325],
  [0.855, 0.462],
  [0.678, 0.293],
  [0.492, 0.253],
  [0.307, 0.285],
  [0.451, 0.62],
  [0.436, 0.713],
  [0.76, 0.508],
  [0.18, 0.165],
  [0.596, 0.441],
  [0.166, 0.306],
  [0.406, 0.565]
]

/** How far out a glint must sit (0 = the brain's middle, 1 = its box's edge) to hold a memory. */
const RIM = 0.52

/** How far apart, in time, each step of a signal runs on through a region of the brain. */
const STEP_DELAY_S = 0.32
/** The greeting runs out over the figure's left side; a tether never lands under the copy. */
const CLEAR_OF_COPY = 0.42

/** Each kind's seat: an orbit and an angle on it (degrees, 0 = right, clockwise), clear of the copy on the left. */
const SEATS: Record<AtlasMode, { angle: number; orbit: number }> = {
  entities: { angle: -52, orbit: 1 },
  experience: { angle: -118, orbit: 2 },
  observation: { angle: 124, orbit: 2 },
  world: { angle: 34, orbit: 1 }
}

const TILT = (TILT_DEG * Math.PI) / 180
const GOLDEN = Math.PI * (3 - Math.sqrt(5))

interface Point {
  x: number
  y: number
}

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

/** How far apart two directions are, 0…π. */
const turnBetween = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)))

/** One of the brain's glints, holding a memory of its region's kind. */
interface Glint {
  /** Steps from the synapse along the region's web; 0 is the synapse itself. */
  depth: number
  key: string
  node: AtlasNode
  parent: Point | null
  x: number
  y: number
}

/** A kind's region of the brain: the glints nearest its direction, wired into a web from where it plugs in. */
function regionWeb(members: Point[], synapseIndex: number, pool: AtlasNode[], mode: AtlasMode): Glint[] {
  const order = [synapseIndex]
  const depth = new Map([[synapseIndex, 0]])
  const parent = new Map<number, number>()

  // Grown from the synapse, each glint joining at its nearest wired neighbour: short, readable branches.
  while (order.length < members.length) {
    let best: { from: number; to: number; d: number } | null = null

    for (const from of order) {
      members.forEach((point, to) => {
        if (depth.has(to)) {
          return
        }

        const d = distance(members[from], point)

        if (!best || d < best.d) {
          best = { d, from, to }
        }
      })
    }

    const step = best as { from: number; to: number; d: number } | null

    if (!step) {
      break
    }

    order.push(step.to)
    parent.set(step.to, step.from)
    depth.set(step.to, (depth.get(step.from) ?? 0) + 1)
  }

  return order.map((index, k) => {
    const up = parent.get(index)

    return {
      depth: depth.get(index) ?? 0,
      key: `${mode}-glint-${index}`,
      node: pool[k % pool.length],
      parent: up === undefined ? null : members[up],
      x: members[index].x,
      y: members[index].y
    }
  })
}

/** A light marked as its kind's: a small disc with the kind's glyph. `size` is its radius in local units. */
function KindBadge({ mode, size, x, y }: { mode: AtlasMode; size: number; x: number; y: number }) {
  return (
    <g className="intro-orbit-badge" transform={`translate(${x} ${y})`}>
      <g className="intro-orbit-badge-face">
        <circle className="intro-orbit-badge-disc" r={size} />
        <g transform={`scale(${(size / 5.4).toFixed(3)})`}>
          <GlyphPath mode={mode} />
        </g>
      </g>
    </g>
  )
}

function onOrbit(centre: Point, rx: number, degrees: number): Point {
  const a = (degrees * Math.PI) / 180
  const x = rx * Math.cos(a)
  const y = rx * FLATTEN * Math.sin(a)

  return {
    x: centre.x + x * Math.cos(TILT) - y * Math.sin(TILT),
    y: centre.y + x * Math.sin(TILT) + y * Math.cos(TILT)
  }
}

/** A stable 0–1 value per string, so the dust and the bursts look the same every time. */
function hash(value: string): number {
  let h = 2166136261

  for (let i = 0; i < value.length; i += 1) {
    h = Math.imul(h ^ value.charCodeAt(i), 16777619)
  }

  return ((h >>> 0) % 10000) / 10000
}

interface Star {
  node: AtlasNode
  r: number
  x: number
  y: number
}

/** A sunflower burst: the strongest records nearest the hub, the rest spiralling out. Units: −100…100. */
function burst(cluster: MemoryCluster): Star[] {
  const max = Math.max(1, ...cluster.nodes.map(node => node.weight))
  const turn = hash(cluster.mode) * Math.PI * 2
  const count = cluster.nodes.length

  return cluster.nodes.map((node, i) => {
    // Loosened off the perfect spiral, so a cluster reads as a burst rather than a pattern.
    const distance = (24 + 64 * Math.sqrt((i + 1) / count)) * (0.84 + 0.32 * hash(`${node.id}:d`))
    const angle = turn + i * GOLDEN + (hash(`${node.id}:a`) - 0.5) * 0.7

    return {
      node,
      r: 1.6 + 2.8 * Math.sqrt(Math.max(0, node.weight) / max),
      x: Math.cos(angle) * distance,
      y: Math.sin(angle) * distance
    }
  })
}

type Hover = {
  cluster: MemoryCluster
  /** Which light is held: a star's id or a glint's key; none for a hub. */
  key?: string
  node: AtlasNode | null
  rect: DOMRect
}

/** The few strongest stars of a cluster wear their kind's badge even at rest. */
const BADGED = 3

function ClusterBurst({
  cluster,
  held,
  index,
  onHover,
  span
}: {
  cluster: MemoryCluster
  held?: string
  index: number
  onHover: (hover: Hover | null) => void
  span: number
}) {
  const stars = useMemo(() => burst(cluster), [cluster])
  const byId = useMemo(() => new Map(stars.map(star => [star.node.id, star])), [stars])
  const heaviest = Math.max(1, ...cluster.nodes.map(node => node.weight))
  const strongestLink = Math.max(1, ...cluster.links.map(link => link.weight))

  return (
    <div
      className="intro-orbit-cluster-body"
      style={{ '--intro-orbit-i': index, height: span, width: span } as CSSProperties}
    >
      <svg className="intro-orbit-burst" viewBox="-100 -100 200 200">
        <defs>
          <radialGradient id={`intro-orbit-halo-${cluster.mode}`}>
            <stop offset="0" stopOpacity="0.22" style={{ stopColor: 'var(--intro-orbit-tint)' }} />
            <stop offset="1" stopOpacity="0" style={{ stopColor: 'var(--intro-orbit-tint)' }} />
          </radialGradient>
        </defs>
        <circle className="intro-orbit-halo" fill={`url(#intro-orbit-halo-${cluster.mode})`} r="98" />
        <g className="intro-orbit-spin">
          {stars.map(star => (
            <line
              className="intro-orbit-ray"
              key={`ray-${star.node.id}`}
              style={{ '--intro-orbit-w': (star.node.weight / heaviest).toFixed(3) } as CSSProperties}
              x1="0"
              x2={star.x}
              y1="0"
              y2={star.y}
            />
          ))}
          {cluster.links.map(link => {
            const a = byId.get(link.source)
            const b = byId.get(link.target)

            return a && b ? (
              <line
                className="intro-orbit-link"
                key={`${link.source}-${link.target}-${link.type}`}
                style={{ '--intro-orbit-w': (link.weight / strongestLink).toFixed(3) } as CSSProperties}
                x1={a.x}
                x2={b.x}
                y1={a.y}
                y2={b.y}
              />
            ) : null
          })}
          {stars.map((star, i) => (
            <Fragment key={star.node.id}>
              <circle
                className={i < 5 ? 'intro-orbit-star intro-orbit-twinkle' : 'intro-orbit-star'}
                cx={star.x}
                cy={star.y}
                r={star.r}
                style={{ '--intro-orbit-twinkle-delay': `${(hash(star.node.id) * -6).toFixed(2)}s` } as CSSProperties}
              />
              <circle
                className="intro-orbit-hit"
                cx={star.x}
                cy={star.y}
                onPointerEnter={event =>
                  onHover({
                    cluster,
                    key: star.node.id,
                    node: star.node,
                    rect: event.currentTarget.getBoundingClientRect()
                  })
                }
                onPointerLeave={() => onHover(null)}
                r={Math.max(6, star.r + 3)}
              />
            </Fragment>
          ))}
          {stars.map((star, i) =>
            i < BADGED || star.node.id === held ? (
              <KindBadge
                key={`badge-${star.node.id}`}
                mode={cluster.mode}
                size={star.node.id === held ? 7.5 : Math.max(4.6, star.r + 1.6)}
                x={star.x}
                y={star.y}
              />
            ) : null
          )}
        </g>
      </svg>
      <span
        className="intro-orbit-hub"
        onPointerEnter={event => onHover({ cluster, node: null, rect: event.currentTarget.getBoundingClientRect() })}
        onPointerLeave={() => onHover(null)}
      >
        <MemoryGlyph mode={cluster.mode} size="0.875rem" />
      </span>
    </div>
  )
}

const MAX_ZOOM = 5
const TAP_ZOOM = 1.8
/** How long a press is held before it starts zooming instead of counting as a click. */
const HOLD_MS = 220
/** How far the pointer may wander and still be a click, in pixels. */
const SLOP = 4
/** The hold's top zoom speed (natural log of the factor per second) and how fast it gets there. */
const HOLD_RATE = 1.5
const HOLD_RAMP_MS = 380
/** The figure's lean: degrees per unit of sway, and the most a quick pass may ask. */
const LEAN_DEG = 0.6
const KICK_MAX = 12

/** A spring: how hard it pulls, and how much of the bounce it keeps (1 settles without overshoot). */
interface Spring {
  damping: number
  stiffness: number
}

const FOLLOW: Spring = { damping: 1, stiffness: 260 }
const SETTLE: Spring = { damping: 0.82, stiffness: 150 }
const SPRING_BACK: Spring = { damping: 0.7, stiffness: 120 }

/** Where the owner looks: the zoom, and the figure point shown in the middle of the figure. */
interface Camera {
  ax: number
  ay: number
  k: number
}

interface Motion {
  /** Where the camera is now, and how fast each part of it is moving. */
  camera: Camera
  /** Where it is headed. */
  goal: Camera
  kick: Point
  /** How much of the press's lean toward the held point is in play, 0–1. */
  lean: number
  spring: Spring
  sway: Point
  velocity: Camera
}

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

/** The owner's own look at the figure: drag from any memory to move the constellation, click one to zoom
 *  toward it, hold the press to fly in toward it and let go to spring back; double-click or Escape goes
 *  home. A quick pass of the pointer leans the figure in depth. One spring loop drives it all, written
 *  straight to the elements' transforms, never through React, so it costs no renders. */
function useFigureView(
  figureRef: React.RefObject<HTMLDivElement | null>,
  viewRef: React.RefObject<HTMLDivElement | null>,
  setHover: (hover: Hover | null) => void,
  setDragging: (dragging: boolean) => void
) {
  const motion = useRef<Motion | null>(null)
  const frame = useRef(0)
  const last = useRef(0)

  const gesture = useRef<{
    hold: number
    moved: boolean
    origin: Camera
    point: Point
    rate: number
    startX: number
    startY: number
    /** The figure point the hold flies toward, fixed when the hold begins. */
    world?: Point
    zooming: boolean
  } | null>(null)

  /** The figure's middle, in its own unzoomed units: where the camera's look point is shown. */
  const middle = (): Point => {
    const figure = figureRef.current

    return { x: (figure?.offsetWidth ?? 0) / 2, y: (figure?.offsetHeight ?? 0) / 2 }
  }

  const home = (): Camera => {
    const { x, y } = middle()

    return { ax: x, ay: y, k: 1 }
  }

  const state = (): Motion => {
    if (!motion.current) {
      const camera = home()

      motion.current = {
        camera,
        goal: { ...camera },
        kick: { x: 0, y: 0 },
        lean: 0,
        spring: SETTLE,
        sway: { x: 0, y: 0 },
        velocity: { ax: 0, ay: 0, k: 0 }
      }
    }

    return motion.current
  }

  /** The figure point under `at` (figure units) for a camera. */
  const worldAt = (at: Point, camera: Camera): Point => {
    const c = middle()

    return { x: camera.ax + (at.x - c.x) / camera.k, y: camera.ay + (at.y - c.y) / camera.k }
  }

  /** The camera zoomed to `k`, keeping the figure point under `at` where it is. */
  const zoomedAt = (at: Point, k: number, from: Camera): Camera => {
    const world = worldAt(at, from)
    const c = middle()

    return { ax: world.x - (at.x - c.x) / k, ay: world.y - (at.y - c.y) / k, k }
  }

  const paint = (m: Motion) => {
    const view = viewRef.current
    const figure = figureRef.current

    if (!view || !figure) {
      return
    }

    const { ax, ay, k } = m.camera
    const c = middle()
    const x = c.x - ax * k
    const y = c.y - ay * k
    const moved = Math.abs(k - 1) > 0.01 || Math.abs(x) > 0.5 || Math.abs(y) > 0.5

    view.style.transform = moved ? `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${k.toFixed(4)})` : ''
    // While the owner looks closer, the greeting steps back so it does not sit over the figure.
    view.closest('.intro-hero')?.toggleAttribute('data-looking', moved)

    // The lean: the pointer's sway, plus, while a press flies in, a tip toward the point it holds.
    const held = gesture.current?.zooming ? gesture.current.point : null
    const toward = held ? { x: (held.x - c.x) / (c.x || 1), y: (held.y - c.y) / (c.y || 1) } : { x: 0, y: 0 }
    const rotateY = m.sway.x * LEAN_DEG + toward.x * 7 * m.lean
    const rotateX = -m.sway.y * LEAN_DEG - toward.y * 5 * m.lean
    const leaning = Math.abs(rotateX) > 0.02 || Math.abs(rotateY) > 0.02

    figure.style.transform = leaning
      ? `perspective(1200px) rotateX(${rotateX.toFixed(3)}deg) rotateY(${rotateY.toFixed(3)}deg)`
      : ''
  }

  const step = (m: Motion, dt: number): boolean => {
    const g = gesture.current

    // A held press flies in toward the memory it pressed: the speed builds from nothing, and that memory
    // drifts toward the middle of the figure.
    if (g?.zooming) {
      g.rate += (HOLD_RATE - g.rate) * (1 - Math.exp(-dt / (HOLD_RAMP_MS / 1000)))

      const c = middle()
      const world = g.world ?? worldAt(g.point, m.goal)
      const shown = { x: c.x + (world.x - m.goal.ax) * m.goal.k, y: c.y + (world.y - m.goal.ay) * m.goal.k }
      const k = Math.min(MAX_ZOOM, m.goal.k * Math.exp(g.rate * dt))
      const zoomed = zoomedAt(shown, k, m.goal)
      const pull = 1 - Math.exp(-dt * 1.4)

      g.world = world
      m.goal = { ax: zoomed.ax + (world.x - zoomed.ax) * pull, ay: zoomed.ay + (world.y - zoomed.ay) * pull, k }
    }

    m.lean += ((g?.zooming ? 1 : 0) - m.lean) * (1 - Math.exp(-dt * 5))

    // The camera follows its goal on a spring: zoom in log space, so near and far ease alike.
    const { damping, stiffness } = m.spring
    const friction = 2 * Math.sqrt(stiffness) * damping
    const scale = m.camera.k
    let busy = false

    const parts: Array<[keyof Camera, number, number]> = [
      ['k', Math.log(m.camera.k), Math.log(m.goal.k)],
      ['ax', m.camera.ax * scale, m.goal.ax * scale],
      ['ay', m.camera.ay * scale, m.goal.ay * scale]
    ]

    for (const [key, now, goal] of parts) {
      const velocity = m.velocity[key] + (-stiffness * (now - goal) - friction * m.velocity[key]) * dt
      const next = now + velocity * dt

      m.velocity[key] = velocity
      m.camera[key] = key === 'k' ? Math.exp(next) : next / scale
      busy ||= Math.abs(next - goal) > (key === 'k' ? 0.0005 : 0.05) || Math.abs(velocity) > (key === 'k' ? 0.002 : 0.2)
    }

    if (!busy) {
      m.camera = { ...m.goal }
      m.velocity = { ax: 0, ay: 0, k: 0 }
    }

    // The sway settles back by itself.
    const settle = 1 - Math.exp(-dt * 9)

    m.kick.x *= Math.exp(-dt * 6)
    m.kick.y *= Math.exp(-dt * 6)
    m.sway.x += (m.kick.x - m.sway.x) * settle
    m.sway.y += (m.kick.y - m.sway.y) * settle

    const swaying = Math.abs(m.sway.x) + Math.abs(m.sway.y) + Math.abs(m.kick.x) + Math.abs(m.kick.y) > 0.02

    return busy || swaying || Boolean(g?.zooming) || m.lean > 0.005
  }

  const tick = (now: number) => {
    const m = state()
    const dt = Math.min(1 / 30, Math.max(0, (now - last.current) / 1000))

    last.current = now
    const busy = step(m, dt)

    paint(m)
    frame.current = busy ? requestAnimationFrame(tick) : 0
  }

  const run = () => {
    if (!frame.current) {
      last.current = performance.now()
      frame.current = requestAnimationFrame(tick)
    }
  }

  /** Head for `goal` on `spring`; with reduced motion, be there at once. */
  const glide = (goal: Camera, spring: Spring) => {
    const m = state()

    m.goal = goal
    m.spring = spring

    if (reducedMotion()) {
      m.camera = { ...goal }
      m.velocity = { ax: 0, ay: 0, k: 0 }
      paint(m)

      return
    }

    run()
  }

  const reset = () => glide(home(), SETTLE)

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && state().goal.k !== 1) {
        reset()
      }
    }

    // A quick pass of the pointer over the figure leans it the way the pointer went; a slow one barely moves
    // it. Heard on the window: the chat lets the pointer through the whole splash, so the figure never sees it.
    let pointer: Point | null = null

    const onMove = (event: PointerEvent) => {
      const figure = figureRef.current
      const box = figure?.getBoundingClientRect()

      const over =
        box && event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom

      const previous = pointer

      pointer = over ? { x: event.clientX, y: event.clientY } : null

      if (!over || !previous || gesture.current || reducedMotion()) {
        return
      }

      const m = state()

      m.kick.x = Math.max(-KICK_MAX, Math.min(KICK_MAX, m.kick.x + (event.clientX - previous.x) * 0.07))
      m.kick.y = Math.max(-KICK_MAX, Math.min(KICK_MAX, m.kick.y + (event.clientY - previous.y) * 0.07))
      run()
    }

    window.addEventListener('keydown', onKey)
    window.addEventListener('pointermove', onMove, { passive: true })

    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointermove', onMove)
      cancelAnimationFrame(frame.current)
      window.clearTimeout(gesture.current?.hold)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reset only reads refs
  }, [])

  /** A pointer in the figure's own, unzoomed units (the figure itself is scaled by the theme). */
  const local = (clientX: number, clientY: number): Point => {
    const figure = figureRef.current

    if (!figure) {
      return { x: 0, y: 0 }
    }

    // Measured without the lean, which tips the box in depth.
    const lean = figure.style.transform
    figure.style.transform = ''
    const rect = figure.getBoundingClientRect()
    figure.style.transform = lean
    const scale = rect.width / (figure.offsetWidth || 1)

    return { x: (clientX - rect.left) / scale, y: (clientY - rect.top) / scale }
  }

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    const target = event.target as Element

    if (event.button !== 0 || !target.closest('.intro-orbit-hit, .intro-orbit-hub')) {
      return
    }

    target.setPointerCapture?.(event.pointerId)

    const m = state()

    const g = {
      hold: 0,
      moved: false,
      origin: { ...m.goal },
      point: local(event.clientX, event.clientY),
      rate: 0,
      startX: event.clientX,
      startY: event.clientY,
      zooming: false
    }

    g.hold = window.setTimeout(() => {
      if (gesture.current === g && !g.moved && !reducedMotion()) {
        g.zooming = true
        setHover(null)
        m.spring = FOLLOW
        run()
      }
    }, HOLD_MS)
    gesture.current = g
  }

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const g = gesture.current

    if (!g) {
      return
    }

    const m = state()

    g.point = local(event.clientX, event.clientY)

    if (g.zooming) {
      return
    }

    // Figure units per screen pixel: the theme scales the figure.
    const unit = local(1, 0).x - local(0, 0).x || 1
    const dx = (event.clientX - g.startX) * unit
    const dy = (event.clientY - g.startY) * unit

    if (!g.moved && Math.hypot(event.clientX - g.startX, event.clientY - g.startY) > SLOP) {
      g.moved = true
      window.clearTimeout(g.hold)
      setHover(null)
      setDragging(true)
    }

    if (g.moved) {
      const camera = { ...g.origin, ax: g.origin.ax - dx / g.origin.k, ay: g.origin.ay - dy / g.origin.k }

      m.camera = camera
      m.goal = { ...camera }
      m.velocity = { ax: 0, ay: 0, k: 0 }
      paint(m)
    }
  }

  const onPointerUp = () => {
    const g = gesture.current

    if (!g) {
      return
    }

    gesture.current = null
    window.clearTimeout(g.hold)
    setDragging(false)

    // Let go of a hold: the view springs back to where it was before the press.
    if (g.zooming) {
      glide(g.origin, SPRING_BACK)

      return
    }

    // A click: zoom toward the memory, drawing it part of the way to the middle of the figure.
    if (!g.moved) {
      const m = state()
      const k = Math.min(MAX_ZOOM, m.goal.k * TAP_ZOOM)
      const zoomed = zoomedAt(g.point, k, m.goal)
      const world = worldAt(g.point, m.goal)

      glide({ ax: zoomed.ax + (world.x - zoomed.ax) * 0.35, ay: zoomed.ay + (world.y - zoomed.ay) * 0.35, k }, SETTLE)
    }
  }

  return { onDoubleClick: reset, onPointerDown, onPointerMove, onPointerUp }
}

/** The orbits, the memory clusters on them and the tethers into the brain's own glints. Sits in the figure's
 *  own box, over the drawing, so the glints it lights are the drawing's. */
export function IntroOrbit({ children, clusters }: { children: React.ReactNode; clusters: MemoryCluster[] }) {
  const [hover, setHover] = useState<Hover | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  const figureRef = useRef<HTMLDivElement>(null)
  const viewRef = useRef<HTMLDivElement>(null)
  const [dragging, setDragging] = useState(false)

  const { onDoubleClick, onPointerDown, onPointerMove, onPointerUp } = useFigureView(
    figureRef,
    viewRef,
    setHover,
    setDragging
  )

  const [box, setBox] = useState<{ height: number; width: number } | null>(null)

  useLayoutEffect(() => {
    const element = ref.current

    if (!element) {
      return
    }

    const measure = () => {
      const width = element.offsetWidth
      const height = element.offsetHeight

      setBox(prev => (prev && prev.width === width && prev.height === height ? prev : { height, width }))
    }

    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)

    return () => observer.disconnect()
  }, [])

  const geometry = useMemo(() => {
    if (!box) {
      return null
    }

    const centre = { x: box.width * CENTRE.x, y: box.height * CENTRE.y }

    const rings = ORBITS.map((share, ring) => {
      const rx = box.width * share

      // A little dust on each orbit, and now and then a small open satellite, as the reference does.
      const dust = Array.from({ length: 16 }, (_, i) => {
        const seed = hash(`ring-${ring}-${i}`)

        return { at: onOrbit(centre, rx, seed * 360), r: 0.6 + hash(`r-${ring}-${i}`) * 1.3, seed }
      })

      return { dust, rx, satellite: onOrbit(centre, rx, 150 + ring * 77) }
    })

    const glints = GLINTS.map(([x, y]) => ({ x: x * box.width, y: y * box.height }))
    const direction = (point: Point) => Math.atan2(point.y - centre.y, point.x - centre.x)

    const rim = (point: Point) =>
      Math.hypot((point.x - centre.x) / (box.width / 2), (point.y - centre.y) / (box.height / 2))

    const placed = clusters.map(cluster => {
      const seat = SEATS[cluster.mode]

      return { at: onOrbit(centre, box.width * ORBITS[seat.orbit], seat.angle), cluster }
    })

    // The brain is shared out by direction: every glint belongs to the kind whose cluster lies that way,
    // so each kind owns one clean region of the figure, facing its cluster.
    const owner = glints.map(glint => {
      const heading = direction(glint)
      let best = 0

      placed.forEach(({ at }, i) => {
        if (turnBetween(heading, direction(at)) < turnBetween(heading, direction(placed[best].at))) {
          best = i
        }
      })

      return best
    })

    const seats = placed.map(({ at, cluster }, i) => {
      const nearest = (points: Point[]) =>
        points.reduce((best, point, index) => (distance(point, at) < distance(points[best], at) ? index : best), 0)

      // Only the glints toward the brain's rim carry memory: the web keeps to the edge facing its cluster
      // and leaves the body of the drawing clear.
      let members = glints.filter((glint, index) => owner[index] === i && rim(glint) >= RIM)

      if (members.length === 0) {
        members = [glints[nearest(glints)]]
      }

      // It plugs in at its region's glint nearest the cluster, never one under the greeting.
      const open = members.filter(point => point.x >= box.width * CLEAR_OF_COPY)
      const synapse = open.length > 0 ? open[nearest(open)] : members[nearest(members)]
      const pool = cluster.reserve.length > 0 ? cluster.reserve : cluster.nodes
      const web = regionWeb(members, members.indexOf(synapse), pool, cluster.mode)

      return { at, cluster, synapse, web }
    })

    return {
      centre,
      height: box.height,
      rings,
      seats,
      span: Math.round(box.width * CLUSTER_SPAN),
      width: box.width
    }
  }, [box, clusters])

  return (
    // The figure takes the memories' presses (the splash itself lets the pointer through).
    <div
      className="intro-figure"
      onDoubleClick={onDoubleClick}
      onPointerCancel={onPointerUp}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      ref={figureRef}
    >
      <div className="intro-view" ref={viewRef}>
        {children}
        <div
          aria-hidden
          className="intro-orbit"
          data-active={hover?.cluster.mode}
          data-dragging={dragging || undefined}
          ref={ref}
        >
          {geometry && clusters.length > 0 && (
            <>
              <svg className="intro-orbit-rings" height={box?.height} width={box?.width}>
                <defs>
                  <linearGradient
                    gradientUnits="userSpaceOnUse"
                    id="intro-orbit-ring-fade"
                    x1={-geometry.centre.x}
                    x2={(box?.width ?? 0) * 1.6}
                    y1="0"
                    y2="0"
                  >
                    <stop offset="0" stopOpacity="0" style={{ stopColor: 'var(--intro-orbit-ring)' }} />
                    <stop offset="0.38" stopOpacity="0.55" style={{ stopColor: 'var(--intro-orbit-ring)' }} />
                    <stop offset="0.75" stopOpacity="1" style={{ stopColor: 'var(--intro-orbit-ring)' }} />
                    <stop offset="1" stopOpacity="0.2" style={{ stopColor: 'var(--intro-orbit-ring)' }} />
                  </linearGradient>
                  {geometry.seats.map(({ at, cluster, synapse }) => (
                    <linearGradient
                      data-mode={cluster.mode}
                      gradientUnits="userSpaceOnUse"
                      id={`intro-orbit-tether-${cluster.mode}`}
                      key={cluster.mode}
                      x1={at.x}
                      x2={synapse.x}
                      y1={at.y}
                      y2={synapse.y}
                    >
                      <stop offset="0" stopOpacity="0.6" style={{ stopColor: 'var(--intro-orbit-tint)' }} />
                      <stop offset="0.55" stopOpacity="0.22" style={{ stopColor: 'var(--intro-orbit-tint)' }} />
                      <stop offset="1" stopOpacity="0.7" style={{ stopColor: 'var(--intro-orbit-tint)' }} />
                    </linearGradient>
                  ))}
                  {/* The orbits pass behind the brain: hidden over its body, whole outside it. */}
                  <radialGradient id="intro-orbit-behind-fade">
                    <stop offset="0.55" stopColor="#000" />
                    <stop offset="1" stopColor="#fff" />
                  </radialGradient>
                  <mask
                    height={geometry.height * 3}
                    id="intro-orbit-behind"
                    maskUnits="userSpaceOnUse"
                    width={geometry.width * 3}
                    x={-geometry.width}
                    y={-geometry.height}
                  >
                    <rect
                      fill="#fff"
                      height={geometry.height * 3}
                      width={geometry.width * 3}
                      x={-geometry.width}
                      y={-geometry.height}
                    />
                    <ellipse
                      cx={geometry.centre.x}
                      cy={geometry.centre.y}
                      fill="url(#intro-orbit-behind-fade)"
                      rx={geometry.width * 0.47}
                      ry={geometry.height * 0.5}
                    />
                  </mask>
                </defs>
                <g mask="url(#intro-orbit-behind)">
                  {geometry.rings.map((ring, i) => (
                    <g key={ring.rx}>
                      <ellipse
                        className="intro-orbit-ring"
                        cx={geometry.centre.x}
                        cy={geometry.centre.y}
                        rx={ring.rx}
                        ry={ring.rx * FLATTEN}
                        style={{ '--intro-orbit-i': i } as CSSProperties}
                        transform={`rotate(${TILT_DEG} ${geometry.centre.x} ${geometry.centre.y})`}
                      />
                      {ring.dust.map(dust => (
                        <circle className="intro-orbit-dust" cx={dust.at.x} cy={dust.at.y} key={dust.seed} r={dust.r} />
                      ))}
                      <circle className="intro-orbit-satellite" cx={ring.satellite.x} cy={ring.satellite.y} r={4.5} />
                    </g>
                  ))}
                </g>
                {geometry.seats.map(({ at, cluster, synapse, web }, i) => {
                  const bend = {
                    x: (at.x + synapse.x) / 2,
                    y: Math.min(at.y, synapse.y) - geometry.span * 0.14
                  }

                  const d = `M ${at.x} ${at.y} Q ${bend.x} ${bend.y} ${synapse.x} ${synapse.y}`

                  return (
                    <g
                      className="intro-orbit-tether-group"
                      data-mode={cluster.mode}
                      key={cluster.mode}
                      style={{ '--intro-orbit-i': i } as CSSProperties}
                    >
                      <path
                        className="intro-orbit-tether"
                        d={d}
                        pathLength={PULSE_LENGTH}
                        stroke={`url(#intro-orbit-tether-${cluster.mode})`}
                      />
                      <path className="intro-orbit-pulse" d={d} pathLength={PULSE_LENGTH} />
                      {web.map(glint =>
                        glint.parent ? (
                          <g
                            key={`edge-${glint.key}`}
                            style={
                              {
                                '--intro-orbit-depth': glint.depth - 1,
                                '--intro-orbit-w': (
                                  glint.node.weight / Math.max(1, ...cluster.nodes.map(node => node.weight))
                                ).toFixed(3)
                              } as CSSProperties
                            }
                          >
                            <path
                              className="intro-orbit-axon"
                              d={`M ${glint.parent.x} ${glint.parent.y} L ${glint.x} ${glint.y}`}
                            />
                            <path
                              className="intro-orbit-axon-pulse"
                              d={`M ${glint.parent.x} ${glint.parent.y} L ${glint.x} ${glint.y}`}
                              pathLength={100}
                            />
                            <circle className="intro-orbit-spark" cx={glint.x} cy={glint.y} r={2} />
                          </g>
                        ) : null
                      )}
                      <circle className="intro-orbit-flare" cx={synapse.x} cy={synapse.y} r={10} />
                      <circle className="intro-orbit-synapse" cx={synapse.x} cy={synapse.y} r={2.4} />
                      {web.map(glint => (
                        <Fragment key={glint.key}>
                          <circle
                            className="intro-orbit-glint"
                            cx={glint.x}
                            cy={glint.y}
                            r={2.6}
                            style={
                              { '--intro-orbit-glint-delay': `${(hash(glint.key) * -9).toFixed(2)}s` } as CSSProperties
                            }
                          />
                          <circle
                            className="intro-orbit-hit"
                            cx={glint.x}
                            cy={glint.y}
                            onPointerEnter={event =>
                              setHover({
                                cluster,
                                key: glint.key,
                                node: glint.node,
                                rect: event.currentTarget.getBoundingClientRect()
                              })
                            }
                            onPointerLeave={() => setHover(null)}
                            r={7}
                          />
                        </Fragment>
                      ))}
                      {web.map(glint =>
                        glint.key === hover?.key ? (
                          <KindBadge key={`badge-${glint.key}`} mode={cluster.mode} size={7} x={glint.x} y={glint.y} />
                        ) : null
                      )}
                    </g>
                  )
                })}
              </svg>
              {geometry.seats.map(({ at, cluster }, i) => (
                <div
                  className="intro-orbit-cluster"
                  data-mode={cluster.mode}
                  key={cluster.mode}
                  style={{ left: at.x, top: at.y }}
                >
                  <ClusterBurst
                    cluster={cluster}
                    held={hover?.cluster.mode === cluster.mode ? hover.key : undefined}
                    index={i}
                    onHover={setHover}
                    span={geometry.span}
                  />
                </div>
              ))}
            </>
          )}
          {hover && (
            <MemoryCard anchor={hover.rect} kind={hover.cluster.mode}>
              {hover.node ? (
                <MemoryRecord
                  date={hover.node.date}
                  kind={hover.cluster.mode}
                  label={hover.node.label}
                  strength={hover.node.weight / Math.max(1, ...hover.cluster.nodes.map(node => node.weight))}
                  text={hover.node.text}
                  weight={hover.node.weight}
                />
              ) : (
                <MemorySummary
                  chips={hover.cluster.nodes.slice(0, 3).map(node => node.label)}
                  kind={hover.cluster.mode}
                  total={hover.cluster.total}
                />
              )}
            </MemoryCard>
          )}
        </div>
      </div>
    </div>
  )
}
