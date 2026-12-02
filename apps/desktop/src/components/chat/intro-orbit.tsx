import { useStore } from '@nanostores/react'
import { animate, motion, motionValue, type MotionValue, useMotionValue, useTransform } from 'motion/react'
import type * as React from 'react'
import { type CSSProperties, Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'

import type { AtlasMode, AtlasNode } from '@/app/library/home/atlas-data'
import { GlyphPath, MemoryCard, MemoryGlyph, MemoryRecord, MemorySummary } from '@/components/memory/memory-card'
import { $introSeats, type IntroSeat, setIntroSeat } from '@/store/intro-seats'

import { brainChannel, useBrainField } from './intro-brain-channels'
import { type DriftPoint, useDrift } from './intro-drift'
import { IntroLauncher, LAUNCHER_KINDS, type LauncherKind } from './intro-launchers'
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

/** The two doors' seats (intro-launchers.tsx): low on the outer orbit, below and beside the brain rather than over
 *  it, clear of the copy and of the memory's seats. */
const LAUNCHER_SEATS: Record<LauncherKind, { angle: number; orbit: number }> = {
  apps: { angle: 102, orbit: 2 },
  projects: { angle: 58, orbit: 2 }
}

/** A door's burst, as a share of the figure's width: a little smaller than a memory cluster. */
const LAUNCHER_SPAN = 0.25

/** How far the orbits turn for a drag across the whole figure, in degrees. */
const SPIN_PER_WIDTH = 220
/** The fastest a flick may spin them, degrees per second, and how much of it carries on after release. */
const SPIN_MAX_VELOCITY = 2800
const SPIN_POWER = 0.65
const SPIN_TIME_CONSTANT = 900
/** How far back the hand's speed is read when it lets go: a hand that stopped before letting go throws nothing. */
const FLING_WINDOW_MS = 90
/** Within this many degrees of home, a throw heading home comes to rest at home, so the tethers plug back in. */
const SPIN_MAGNET = 18
/** Slower than this at release (degrees per second), the orbits stay where the hand left them. */
const SPIN_MIN_THROW = 40
/** How far from home (degrees) a tether is still drawn: it fades out over this turn and back in on return. */
const TETHER_FADE = 24

/** A turn folded into −180…180. */
const wrapTurn = (degrees: number) => ((((degrees + 180) % 360) + 360) % 360) - 180

/** How near the viewer a point on the orbits is: 1 at the front (the orbits' low side), −1 at the back. */
const depthAt = (degrees: number) => Math.sin((degrees * Math.PI) / 180)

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

interface OnOrbit {
  /** Where it sits at home, in degrees on its orbit. */
  angle: number
  centre: Point
  rx: number
  /** The orbits' turn, in degrees; everything on them rides it. */
  spin: MotionValue<number>
}

/** A point on an orbit that rides the spin. */
function useOrbitPoint({ angle, centre, rx, spin }: OnOrbit) {
  const x = useTransform(spin, s => onOrbit(centre, rx, angle + s).x)
  const y = useTransform(spin, s => onOrbit(centre, rx, angle + s).y)

  return { x, y }
}

/** A movable thing's place on the orbits: its home angle and its orbit's radius, both live, so a hand can carry it
 *  round and across the orbits without a render. */
interface Seat {
  angle: MotionValue<number>
  rx: MotionValue<number>
}

interface Riding {
  centre: Point
  seat: Seat
  spin: MotionValue<number>
}

const seatPoint = ({ centre, seat, spin }: Riding) => onOrbit(centre, seat.rx.get(), seat.angle.get() + spin.get())

/** Something carried round an orbit — a memory cluster or a door — sized and dimmed by how near the front it is;
 *  passing behind the brain, it sinks into it. `seatKey` lets a held press pick it up and move it. */
function OrbitBody({
  children,
  seatKey,
  width,
  ...riding
}: Riding & { children: React.ReactNode; seatKey: string; width: number }) {
  const x = useTransform(() => seatPoint(riding).x)
  const y = useTransform(() => seatPoint(riding).y)
  const depth = useTransform(() => depthAt(riding.seat.angle.get() + riding.spin.get()))
  const scale = useTransform(depth, d => 0.72 + 0.32 * ((d + 1) / 2))
  const zIndex = useTransform(depth, d => 10 + Math.round((d + 1) * 5))

  const opacity = useTransform([x, depth], ([px, d]: number[]) => {
    const behind = d < 0 ? -d * Math.max(0, 1 - Math.abs(px - riding.centre.x) / (width * 0.44)) : 0

    return (0.55 + 0.45 * ((d + 1) / 2)) * (1 - 0.82 * behind)
  })

  return (
    <motion.div className="intro-orbit-body" data-seat={seatKey} style={{ opacity, scale, x, y, zIndex }}>
      {children}
    </motion.div>
  )
}

/** A mote of dust or a small satellite, carried round its orbit. */
function OrbitMote({ className, r, ...seat }: OnOrbit & { className: string; r: number }) {
  const { x, y } = useOrbitPoint(seat)

  return <motion.circle className={className} cx={x} cy={y} r={r} />
}

/** A cluster's tether into its synapse. It follows the cluster round, and is drawn only near home: the region it
 *  plugs into faces the cluster's home seat, so away from it the line would cross the brain. */
function Tether({ mode, span, synapse, ...riding }: Riding & { mode: AtlasMode; span: number; synapse: Point }) {
  const d = useTransform(() => {
    const at = seatPoint(riding)
    const bend = { x: (at.x + synapse.x) / 2, y: Math.min(at.y, synapse.y) - span * 0.14 }

    return `M ${at.x} ${at.y} Q ${bend.x} ${bend.y} ${synapse.x} ${synapse.y}`
  })

  const opacity = useTransform(riding.spin, s => Math.max(0, 1 - Math.abs(wrapTurn(s)) / TETHER_FADE))

  return (
    <motion.g style={{ opacity }}>
      <motion.path
        className="intro-orbit-tether"
        d={d}
        pathLength={PULSE_LENGTH}
        stroke={`url(#intro-orbit-tether-${mode})`}
      />
      <motion.path className="intro-orbit-pulse" d={d} pathLength={PULSE_LENGTH} />
    </motion.g>
  )
}

/** The orbits' turn: dragged directly, flung with the hand's own speed, slowing by itself, and coming to rest at
 *  home when it ends near it. Reduced motion turns only under the hand. */
function useOrbitSpin() {
  const spin = useMotionValue(0)

  /** A throw that would come to rest just short of home, or just past it, heading that way, settles home. A slow
   *  release never does: it stays where the hand left it, rather than turning back on its own. */
  const toHome = (from: number, velocity: number) => (target: number) => {
    const home = Math.round(target / 360) * 360

    return Math.abs(target - home) < SPIN_MAGNET && Math.sign(home - from) === Math.sign(velocity) ? home : target
  }

  return {
    /** Back home the shortest way round. */
    home: () => {
      spin.stop()

      if (reducedMotion()) {
        spin.set(Math.round(spin.get() / 360) * 360)

        return
      }

      void animate(spin, Math.round(spin.get() / 360) * 360, { damping: 20, stiffness: 90, type: 'spring' })
    },
    /** A press catches the orbits: whatever spin they had stops under the hand. */
    hold: () => spin.stop(),
    /** Let go: the orbits carry on at the hand's speed (degrees per second) and slow down by themselves. */
    release: (handVelocity: number) => {
      if (reducedMotion()) {
        return
      }

      const velocity = Math.max(-SPIN_MAX_VELOCITY, Math.min(SPIN_MAX_VELOCITY, handVelocity))

      if (Math.abs(velocity) < SPIN_MIN_THROW) {
        return
      }

      // Inertia runs from the current turn: a single keyframe, as a list (a bare number would be a target equal
      // to where it is, and nothing would move).
      void animate(spin, [spin.get()], {
        modifyTarget: toHome(spin.get(), velocity),
        power: SPIN_POWER,
        restDelta: 0.02,
        timeConstant: SPIN_TIME_CONSTANT,
        type: 'inertia',
        velocity
      })
    },
    spin,
    turn: (degrees: number) => spin.set(spin.get() + degrees)
  }
}

type OrbitSpin = ReturnType<typeof useOrbitSpin>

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

/** Links are drawn fainter the more of them there are: at this many each is at full strength, and never fainter
 *  than the floor. */
const LINK_DENSITY_EASE = 6
const LINK_DENSITY_FLOOR = 0.22
/** How far the passing pointer pushes a star, and from how near, in the burst's units (it is 200 across). */
const DRIFT_PUSH = 5
const DRIFT_RADIUS = 30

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
  const indexOf = useMemo(() => new Map(stars.map((star, i) => [star.node.id, i])), [stars])
  const heaviest = Math.max(1, ...cluster.nodes.map(node => node.weight))
  const strongestLink = Math.max(1, ...cluster.links.map(link => link.weight))
  const spinRef = useRef<SVGGElement>(null)

  // The more links a cluster has, the fainter each is drawn, so a crowded memory reads as quiet as a sparse one.
  const linkDensity = Math.min(
    1,
    Math.max(LINK_DENSITY_FLOOR, Math.sqrt(LINK_DENSITY_EASE / Math.max(1, cluster.links.length)))
  )

  const toLocal = useCallback((clientX: number, clientY: number) => {
    const matrix = spinRef.current?.getScreenCTM()

    if (!matrix) {
      return null
    }

    // The spin group turns slowly, so the pointer is read in its own (turned) frame, where the stars are.
    const point = new DOMPoint(clientX, clientY).matrixTransform(matrix.inverse())

    return Math.hypot(point.x, point.y) < 130 ? { x: point.x, y: point.y } : null
  }, [])

  const apply = useCallback(
    (offsets: readonly DriftPoint[]) => {
      const group = spinRef.current

      if (!group) {
        return
      }

      const at = (i: number) => ({ x: stars[i].x + offsets[i].x, y: stars[i].y + offsets[i].y })

      group.querySelectorAll<SVGElement>('[data-drift]').forEach(element => {
        const offset = offsets[Number(element.dataset.drift)]

        element.setAttribute('transform', `translate(${offset.x.toFixed(2)} ${offset.y.toFixed(2)})`)
      })
      group.querySelectorAll<SVGLineElement>('[data-ray]').forEach(line => {
        const end = at(Number(line.dataset.ray))

        line.setAttribute('x2', end.x.toFixed(2))
        line.setAttribute('y2', end.y.toFixed(2))
      })
      group.querySelectorAll<SVGLineElement>('[data-from]').forEach(line => {
        const a = at(Number(line.dataset.from))
        const b = at(Number(line.dataset.to))

        line.setAttribute('x1', a.x.toFixed(2))
        line.setAttribute('y1', a.y.toFixed(2))
        line.setAttribute('x2', b.x.toFixed(2))
        line.setAttribute('y2', b.y.toFixed(2))
      })
    },
    [stars]
  )

  useDrift({ apply, base: stars, push: DRIFT_PUSH, radius: DRIFT_RADIUS, toLocal })

  return (
    <div
      className="intro-orbit-cluster-body"
      style={{ '--intro-orbit-i': index, height: span, width: span } as CSSProperties}
    >
      <svg
        className="intro-orbit-burst"
        style={{ '--intro-orbit-link-density': linkDensity.toFixed(3) } as CSSProperties}
        viewBox="-100 -100 200 200"
      >
        <defs>
          <radialGradient id={`intro-orbit-halo-${cluster.mode}`}>
            <stop offset="0" stopOpacity="0.22" style={{ stopColor: 'var(--intro-orbit-tint)' }} />
            <stop offset="1" stopOpacity="0" style={{ stopColor: 'var(--intro-orbit-tint)' }} />
          </radialGradient>
        </defs>
        <circle className="intro-orbit-halo" fill={`url(#intro-orbit-halo-${cluster.mode})`} r="98" />
        <g className="intro-orbit-spin" ref={spinRef}>
          {stars.map((star, i) => (
            <line
              className="intro-orbit-ray"
              data-ray={i}
              key={`ray-${star.node.id}`}
              style={{ '--intro-orbit-w': (star.node.weight / heaviest).toFixed(3) } as CSSProperties}
              x1="0"
              x2={star.x}
              y1="0"
              y2={star.y}
            />
          ))}
          {cluster.links.map(link => {
            const a = indexOf.get(link.source)
            const b = indexOf.get(link.target)

            return a !== undefined && b !== undefined ? (
              <line
                className="intro-orbit-link"
                data-from={a}
                data-to={b}
                key={`${link.source}-${link.target}-${link.type}`}
                style={{ '--intro-orbit-w': (link.weight / strongestLink).toFixed(3) } as CSSProperties}
                x1={stars[a].x}
                x2={stars[b].x}
                y1={stars[a].y}
                y2={stars[b].y}
              />
            ) : null
          })}
          {stars.map((star, i) => (
            <Fragment key={star.node.id}>
              <circle
                className={i < 5 ? 'intro-orbit-star intro-orbit-twinkle' : 'intro-orbit-star'}
                cx={star.x}
                cy={star.y}
                data-drift={i}
                r={star.r}
                style={{ '--intro-orbit-twinkle-delay': `${(hash(star.node.id) * -6).toFixed(2)}s` } as CSSProperties}
              />
              <circle
                className="intro-orbit-hit"
                cx={star.x}
                cy={star.y}
                data-drift={i}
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
              <g data-drift={i} key={`badge-${star.node.id}`}>
                <KindBadge
                  mode={cluster.mode}
                  size={star.node.id === held ? 7.5 : Math.max(4.6, star.r + 1.6)}
                  x={star.x}
                  y={star.y}
                />
              </g>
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
/** How long a press is held before it starts zooming instead of counting as a click. */
const HOLD_MS = 220
/** How far the pointer may wander and still be a click, in pixels. */
const SLOP = 4
/** How far a held press must move to pick up what it holds, rather than keep zooming on it, in pixels. */
const CARRY_SLOP = 10
/** The hold's top zoom speed (natural log of the factor per second) and how fast it gets there. */
const HOLD_RATE = 1.5
const HOLD_RAMP_MS = 380
/** The memory's lean: degrees per unit of sway, and the most a quick pass may ask. The brain leans only
 *  this share of it, so it holds nearly still while the galaxies around it swing. */
const LEAN_DEG = 0.595
const KICK_MAX = 12
const BRAIN_LEAN = 0.15

/** A spring: how hard it pulls, and how much of the bounce it keeps (1 settles without overshoot). */
interface Spring {
  damping: number
  stiffness: number
}

const FOLLOW: Spring = { damping: 1, stiffness: 260 }
const SETTLE: Spring = { damping: 0.82, stiffness: 150 }
// Letting go of a hold or a drag: back home with a small recoil.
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
  spring: Spring
  sway: Point
  velocity: Camera
}

/** What a held zoom stays on: the whole galaxy or door under the press, else the light itself. */
const HELD = '.intro-launcher, .intro-orbit-cluster, .intro-orbit-hit'
/** How far past what it holds the pointer may stray before a kept zoom lets go, in pixels. */
const HELD_MARGIN = 10

/** Whether a point on screen is over what a zoom holds: a round thing's own circle, a little wider. */
function overHeld(element: Element, x: number, y: number): boolean {
  if (!element.isConnected) {
    return false
  }

  const box = element.getBoundingClientRect()
  const radius = Math.max(box.width, box.height) / 2 + HELD_MARGIN

  return Math.hypot(x - (box.left + box.width / 2), y - (box.top + box.height / 2)) <= Math.max(radius, 18)
}

/** Picks up a galaxy or a door by its seat, carries it to a point (figure units, unzoomed) and sets it down. */
interface Carrier {
  drop: () => void
  move: (point: Point) => void
  pick: (seat: string) => void
}

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

/** The owner's own look at the figure. Hold a memory or a door to zoom in on it (it stays under the pointer);
 *  let go while still on it and the zoom stays, until the pointer leaves it — then the view springs back home at
 *  once. Drag a memory, a door or an orbit to spin the orbits round the brain: a flick carries on as hard as it
 *  was thrown and slows by itself. Escape brings both home. A quick pass of the pointer leans the galaxies in
 *  depth while the brain holds nearly still. One spring loop drives it all, written straight to the elements'
 *  transforms, never through React, so it costs no renders.
 *
 *  A gesture is followed on the window, not on the figure: a release outside the figure or the window, a window
 *  that loses focus, or a pressed element that re-renders must still end it — otherwise a hold keeps zooming. */
function useFigureView(
  figureRef: React.RefObject<HTMLDivElement | null>,
  viewRef: React.RefObject<HTMLDivElement | null>,
  setHover: (hover: Hover | null) => void,
  setDragging: (dragging: boolean) => void,
  spinner: OrbitSpin,
  carrier: Carrier
) {
  const motion = useRef<Motion | null>(null)
  const frame = useRef(0)
  const last = useRef(0)

  const gesture = useRef<{
    /** Whether a held galaxy or door is being carried along the orbits. */
    carrying: boolean
    /** Whether the press has been held long enough to zoom or to pick up what it pressed. */
    long: boolean
    /** What a hold zooms in on, if the press landed on something that can be held. */
    held: Element | null
    hold: number
    /** The pointer's last x on screen. */
    lastX: number
    /** The movable thing under the press, if any: a hold and a drag carry it. */
    seat: null | string
    /** The turn so far and when, for the hand's speed at release. */
    trail: Array<{ at: number; turned: number }>
    moved: boolean
    point: Point
    rate: number
    startX: number
    startY: number
    zooming: boolean
  } | null>(null)

  /** Whether the last press became a spin or a hold, so the click that ends it on a door's item does nothing. */
  const consumed = useRef(false)
  /** What a kept zoom stays on, after a hold was let go over it. */
  const kept = useRef<Element | null>(null)
  /** The window listeners of the gesture under way. */
  const detach = useRef<(() => void) | null>(null)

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

    // The lean follows the pointer's sway: the galaxies take all of it, the brain only a trace.
    const rotateY = m.sway.x * LEAN_DEG
    const rotateX = -m.sway.y * LEAN_DEG
    const leaning = Math.abs(rotateX) > 0.02 || Math.abs(rotateY) > 0.02

    const lean = (share: number) =>
      leaning
        ? `perspective(1200px) rotateX(${(rotateX * share).toFixed(3)}deg) rotateY(${(rotateY * share).toFixed(3)}deg)`
        : ''

    const orbit = view.querySelector<HTMLElement>('.intro-orbit')
    const brain = view.querySelector<HTMLElement>('.intro-brain')

    if (orbit) {
      orbit.style.transform = lean(1)
    }

    if (brain) {
      brain.style.transform = lean(BRAIN_LEAN)
    }
  }

  const step = (m: Motion, dt: number): boolean => {
    const g = gesture.current

    // A held press zooms in on the memory it pressed, which stays exactly under the pointer; the speed
    // builds from nothing.
    if (g?.zooming) {
      g.rate += (HOLD_RATE - g.rate) * (1 - Math.exp(-dt / (HOLD_RAMP_MS / 1000)))
      m.goal = zoomedAt(g.point, Math.min(MAX_ZOOM, m.goal.k * Math.exp(g.rate * dt)), m.goal)
    }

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

    return busy || swaying || Boolean(g?.zooming)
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

  /** Let go of a kept zoom: back home at once. */
  const unkeep = () => {
    if (kept.current) {
      kept.current = null
      glide(home(), SETTLE)
    }
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') {
        return
      }

      spinner.home()
      unkeep()

      if (motion.current && motion.current.goal.k !== 1) {
        reset()
      }
    }

    // A quick pass of the pointer over the figure leans it the way the pointer went; a slow one barely moves
    // it. Heard on the window: the chat lets the pointer through the whole splash, so the figure never sees it.
    let pointer: Point | null = null

    const onMove = (event: PointerEvent) => {
      // A kept zoom lasts while the pointer stays on what it holds.
      if (kept.current && !gesture.current && !overHeld(kept.current, event.clientX, event.clientY)) {
        unkeep()
      }

      const figure = figureRef.current
      const box = figure?.getBoundingClientRect()

      const over =
        box &&
        event.clientX >= box.left &&
        event.clientX <= box.right &&
        event.clientY >= box.top &&
        event.clientY <= box.bottom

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

    // The pointer leaving the window, or the window losing focus, leaves what a kept zoom holds too.
    const onLeave = (event: PointerEvent) => {
      if (!event.relatedTarget) {
        unkeep()
      }
    }

    window.addEventListener('keydown', onKey)
    window.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('pointerout', onLeave)
    window.addEventListener('blur', unkeep)

    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerout', onLeave)
      window.removeEventListener('blur', unkeep)
      cancelAnimationFrame(frame.current)
      window.clearTimeout(gesture.current?.hold)
      detach.current?.()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reset only reads refs
  }, [])

  /** A pointer in the figure's own, unzoomed units (the figure itself is scaled by the theme). */
  const local = (clientX: number, clientY: number): Point => {
    const figure = figureRef.current

    if (!figure) {
      return { x: 0, y: 0 }
    }

    const rect = figure.getBoundingClientRect()
    const scale = rect.width / (figure.offsetWidth || 1)

    return { x: (clientX - rect.left) / scale, y: (clientY - rect.top) / scale }
  }

  const onMove = (event: PointerEvent) => {
    const g = gesture.current

    if (!g) {
      return
    }

    // A long press that then moves picks up what it pressed: the zoom lets go, and it follows the hand along the
    // orbits, onto whichever one is nearest.
    if (
      g.long &&
      g.seat &&
      !g.carrying &&
      Math.hypot(event.clientX - g.startX, event.clientY - g.startY) > CARRY_SLOP
    ) {
      g.carrying = true
      g.zooming = false
      kept.current = null
      glide(home(), SPRING_BACK)
      setDragging(true)
      carrier.pick(g.seat)
    }

    if (g.carrying) {
      carrier.move(worldAt(local(event.clientX, event.clientY), state().camera))

      return
    }

    // A hold keeps the point it pressed, so the zoom stays on it even if the hand drifts.
    if (g.long) {
      return
    }

    if (!g.moved && Math.hypot(event.clientX - g.startX, event.clientY - g.startY) > SLOP) {
      g.moved = true
      consumed.current = true
      window.clearTimeout(g.hold)
      setHover(null)
      setDragging(true)
    }

    if (g.moved) {
      // Degrees per screen pixel, from the figure's size on screen (the theme and the zoom scale it). One way
      // everywhere: the near side of the orbits always goes the way the hand goes, wherever the press landed.
      const width = figureRef.current?.getBoundingClientRect().width || 1
      const degrees = (-(event.clientX - g.lastX) * SPIN_PER_WIDTH) / (width * state().camera.k)
      const now = performance.now()

      spinner.turn(degrees)
      g.lastX = event.clientX
      g.trail.push({ at: now, turned: g.trail[g.trail.length - 1].turned + degrees })

      while (g.trail.length > 2 && now - g.trail[1].at > FLING_WINDOW_MS) {
        g.trail.shift()
      }
    }
  }

  /** The gesture ends: `at` is where the pointer let go, or null when it was taken away (cancel, focus lost). */
  const end = (at: Point | null) => {
    const g = gesture.current

    detach.current?.()
    detach.current = null

    if (!g) {
      return
    }

    gesture.current = null
    window.clearTimeout(g.hold)
    setDragging(false)

    // Let go of something carried: it stays where it was set down (taken away, it still stays: it is on an orbit).
    if (g.carrying) {
      carrier.drop()

      return
    }

    // Let go of a hold while still on what it zoomed in on: the zoom stays. Anywhere else, or taken away: home.
    if (g.zooming) {
      if (at && g.held && overHeld(g.held, at.x, at.y)) {
        kept.current = g.held
        state().spring = SETTLE
        state().goal = { ...state().camera }
        run()
      } else {
        kept.current = null
        glide(home(), SPRING_BACK)
      }
    } else if (kept.current && (!at || !overHeld(kept.current, at.x, at.y))) {
      unkeep()
    }

    // Let go of a spin: the orbits run on. A plain click changes nothing.
    if (g.moved) {
      const now = performance.now()
      const last = g.trail[g.trail.length - 1]
      const first = g.trail.find(point => now - point.at <= FLING_WINDOW_MS) ?? last
      const span = (last.at - first.at) / 1000

      spinner.release(at && span > 0 && now - last.at < FLING_WINDOW_MS ? (last.turned - first.turned) / span : 0)
    }
  }

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    const target = event.target as Element

    if (
      event.button !== 0 ||
      !target.closest('.intro-orbit-hit, .intro-orbit-hub, .intro-orbit-grab, .intro-launcher')
    ) {
      return
    }

    // No text selection while the hand drags across the copy; the click still comes.
    event.preventDefault()

    // A press somewhere else lets go of a kept zoom.
    if (kept.current && !overHeld(kept.current, event.clientX, event.clientY)) {
      unkeep()
    }

    end(null)
    consumed.current = false
    spinner.hold()

    const m = state()
    const point = local(event.clientX, event.clientY)
    // A memory or a door zooms when held; an orbit only spins. A galaxy or a door can be picked up and moved.
    const held = target.closest('.intro-orbit-grab') ? null : target.closest(HELD)
    const seat = held?.closest('[data-seat]')?.getAttribute('data-seat') ?? null

    const g = {
      carrying: false,
      held,
      hold: 0,
      lastX: event.clientX,
      long: false,
      moved: false,
      point,
      rate: 0,
      seat,
      startX: event.clientX,
      startY: event.clientY,
      trail: [{ at: performance.now(), turned: 0 }],
      zooming: false
    }

    g.hold = window.setTimeout(() => {
      if (held && gesture.current === g && !g.moved) {
        g.long = true
        consumed.current = true
        setHover(null)

        if (!reducedMotion()) {
          g.zooming = true
          m.spring = FOLLOW
          run()
        }
      }
    }, HOLD_MS)
    gesture.current = g

    const onUp = (up: PointerEvent) => end({ x: up.clientX, y: up.clientY })
    const onCancel = () => end(null)

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onCancel)
    window.addEventListener('blur', onCancel)

    detach.current = () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onCancel)
      window.removeEventListener('blur', onCancel)
    }
  }

  return { isGestureClick: () => consumed.current, onPointerDown }
}

/** Everything that can be moved on the orbits, by seat key: the memory's kinds and the doors. */
const SEAT_KEYS = [...(Object.keys(SEATS) as AtlasMode[]), ...LAUNCHER_KINDS] as const
const DEFAULT_SEATS: Record<string, IntroSeat> = { ...SEATS, ...LAUNCHER_SEATS }

/** The seats: where each movable thing sits (the owner's moves, else its default), live for the bodies, and the
 *  carrier a held press uses to pick one up, carry it along the orbits and set it down where it stays. */
function useSeats(box: { height: number; width: number } | null, spinner: OrbitSpin) {
  const saved = useStore($introSeats)

  const [seats] = useState(
    () =>
      Object.fromEntries(
        SEAT_KEYS.map(key => [key, { angle: motionValue(DEFAULT_SEATS[key].angle), rx: motionValue(0) }])
      ) as Record<string, Seat>
  )

  const seatOf = useCallback(
    (key: string): IntroSeat => {
      const seat = saved[key]

      return seat && seat.orbit >= 0 && seat.orbit < ORBITS.length ? seat : DEFAULT_SEATS[key]
    },
    [saved]
  )

  const carried = useRef<{ key: string; orbit: number } | null>(null)

  useLayoutEffect(() => {
    if (!box) {
      return
    }

    for (const key of SEAT_KEYS) {
      if (carried.current?.key !== key) {
        seats[key].angle.set(seatOf(key).angle)
        seats[key].rx.set(box.width * ORBITS[seatOf(key).orbit])
      }
    }
  }, [box, seatOf, seats])

  const lift = (key: string, on: boolean) =>
    document.querySelector(`.intro-orbit-body[data-seat='${key}']`)?.toggleAttribute('data-carried', on)

  const carrier: Carrier = {
    drop: () => {
      const held = carried.current

      carried.current = null

      if (held) {
        lift(held.key, false)
        setIntroSeat(held.key, { angle: wrapTurn(seats[held.key].angle.get()), orbit: held.orbit })
      }
    },
    move: point => {
      const held = carried.current

      if (!held || !box) {
        return
      }

      // The point in the orbits' own frame: untilted, unflattened. Its distance picks the nearest orbit, its
      // direction the place on it.
      const dx = point.x - box.width * CENTRE.x
      const dy = point.y - box.height * CENTRE.y
      const x = dx * Math.cos(TILT) + dy * Math.sin(TILT)
      const y = (-dx * Math.sin(TILT) + dy * Math.cos(TILT)) / FLATTEN
      const reach = Math.hypot(x, y) / box.width

      const orbit = ORBITS.reduce(
        (best, share, i) => (Math.abs(share - reach) < Math.abs(ORBITS[best] - reach) ? i : best),
        0
      )

      seats[held.key].angle.set((Math.atan2(y, x) * 180) / Math.PI - spinner.spin.get())

      if (orbit !== held.orbit) {
        held.orbit = orbit

        void animate(seats[held.key].rx, box.width * ORBITS[orbit], { damping: 26, stiffness: 320, type: 'spring' })
      }
    },
    pick: key => {
      carried.current = { key, orbit: seatOf(key).orbit }
      lift(key, true)
    }
  }

  return { carrier, seatOf, seats }
}

/** The orbits, the memory clusters on them, the tethers into the brain's own glints and the two doors — apps and
 *  projects — on the outer orbit. Sits in the figure's own box, over the drawing, so the glints it lights are the
 *  drawing's. */
export function IntroOrbit({
  art,
  children,
  clusters
}: {
  /** The drawing, so the lines across the brain can follow its channels. */
  art?: string
  children: React.ReactNode
  clusters: MemoryCluster[]
}) {
  const [hover, setHover] = useState<Hover | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  const figureRef = useRef<HTMLDivElement>(null)
  const viewRef = useRef<HTMLDivElement>(null)
  const [dragging, setDragging] = useState(false)
  const spinner = useOrbitSpin()
  const field = useBrainField(art)
  const [box, setBox] = useState<{ height: number; width: number } | null>(null)
  const { carrier, seatOf, seats: liveSeats } = useSeats(box, spinner)

  const { isGestureClick, onPointerDown } = useFigureView(figureRef, viewRef, setHover, setDragging, spinner, carrier)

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

        return { angle: seed * 360, r: 0.6 + hash(`r-${ring}-${i}`) * 1.3, seed }
      })

      return { dust, rx, satellite: 150 + ring * 77 }
    })

    const glints = GLINTS.map(([x, y]) => ({ x: x * box.width, y: y * box.height }))
    const direction = (point: Point) => Math.atan2(point.y - centre.y, point.x - centre.x)

    const rim = (point: Point) =>
      Math.hypot((point.x - centre.x) / (box.width / 2), (point.y - centre.y) / (box.height / 2))

    const placed = clusters.map(cluster => {
      const seat = seatOf(cluster.mode)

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

      // Each line across the brain follows its channels rather than cutting straight.
      const web = regionWeb(members, members.indexOf(synapse), pool, cluster.mode).map(glint => ({
        ...glint,
        path: glint.parent ? brainChannel(glint.parent, glint, box, field) : ''
      }))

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
  }, [box, clusters, field, seatOf])

  return (
    // The figure takes the memories' presses (the splash itself lets the pointer through).
    <div className="intro-figure" onPointerDown={onPointerDown} ref={figureRef}>
      <div className="intro-view" ref={viewRef}>
        {children}
        <div className="intro-orbit" data-active={hover?.cluster.mode} data-dragging={dragging || undefined} ref={ref}>
          {geometry && (
            <>
              <svg aria-hidden className="intro-orbit-rings" height={box?.height} width={box?.width}>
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
                        <OrbitMote
                          angle={dust.angle}
                          centre={geometry.centre}
                          className="intro-orbit-dust"
                          key={dust.seed}
                          r={dust.r}
                          rx={ring.rx}
                          spin={spinner.spin}
                        />
                      ))}
                      <OrbitMote
                        angle={ring.satellite}
                        centre={geometry.centre}
                        className="intro-orbit-satellite"
                        r={4.5}
                        rx={ring.rx}
                        spin={spinner.spin}
                      />
                    </g>
                  ))}
                </g>
                {/* A wide, unseen band along each orbit: take hold of it anywhere to spin them. */}
                {geometry.rings.map(ring => (
                  <ellipse
                    className="intro-orbit-grab"
                    cx={geometry.centre.x}
                    cy={geometry.centre.y}
                    key={`grab-${ring.rx}`}
                    rx={ring.rx}
                    ry={ring.rx * FLATTEN}
                    transform={`rotate(${TILT_DEG} ${geometry.centre.x} ${geometry.centre.y})`}
                  />
                ))}
                {geometry.seats.map(({ cluster, synapse, web }, i) => {
                  return (
                    <g
                      className="intro-orbit-tether-group"
                      data-mode={cluster.mode}
                      key={cluster.mode}
                      style={{ '--intro-orbit-i': i } as CSSProperties}
                    >
                      <Tether
                        centre={geometry.centre}
                        mode={cluster.mode}
                        seat={liveSeats[cluster.mode]}
                        span={geometry.span}
                        spin={spinner.spin}
                        synapse={synapse}
                      />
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
                            <path className="intro-orbit-axon" d={glint.path} />
                            <path className="intro-orbit-axon-pulse" d={glint.path} pathLength={100} />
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
              {geometry.seats.map(({ cluster }, i) => (
                <OrbitBody
                  centre={geometry.centre}
                  key={cluster.mode}
                  seat={liveSeats[cluster.mode]}
                  seatKey={cluster.mode}
                  spin={spinner.spin}
                  width={geometry.width}
                >
                  <div aria-hidden className="intro-orbit-cluster" data-mode={cluster.mode}>
                    <ClusterBurst
                      cluster={cluster}
                      held={hover?.cluster.mode === cluster.mode ? hover.key : undefined}
                      index={i}
                      onHover={setHover}
                      span={geometry.span}
                    />
                  </div>
                </OrbitBody>
              ))}
              {LAUNCHER_KINDS.map((kind, i) => (
                <OrbitBody
                  centre={geometry.centre}
                  key={kind}
                  seat={liveSeats[kind]}
                  seatKey={kind}
                  spin={spinner.spin}
                  width={geometry.width}
                >
                  <div className="intro-launcher-seat" style={{ '--intro-orbit-i': i } as CSSProperties}>
                    <IntroLauncher
                      isGestureClick={isGestureClick}
                      kind={kind}
                      span={Math.round(geometry.width * LAUNCHER_SPAN)}
                    />
                  </div>
                </OrbitBody>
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
