/**
 * What the chart's drawings are made of, TradingView style: the point(s) each one is anchored by, where
 * they land on screen for the chart's current zoom (`Projector`), what a click on them hits (a handle, to
 * stretch it, or the body, to move it whole) and how they move. Pure — the canvas paints from `geometry`
 * and the pointer handling asks `hitDrawings`; both are tested without a browser.
 */

import { fibLevels } from './indicators'
import type { ChartPoint, Drawing } from './studio-model'

export type DrawingType = Drawing['type']

export interface Pt {
  x: number
  y: number
}

/** The plot area, in pixels: the lines that run edge to edge stop at it. */
export interface Bounds {
  height: number
  width: number
}

/** Time and price to pixels and back, for the chart's current zoom and scroll. Null when off the scale. */
export interface Projector {
  /** How many bars lie between two times (negative going back). */
  bars: (from: number, to: number) => number
  price: (y: number) => null | number
  time: (x: number) => null | number
  x: (time: number) => null | number
  y: (price: number) => null | number
}

export type Tone = 'gain' | 'loss'

export interface Box {
  /** Green or red instead of the drawing's own colour. */
  tone?: Tone
  x1: number
  x2: number
  y1: number
  y2: number
}

export interface Geometry {
  fill?: Box
  /** More filled boxes (a position's profit and loss). */
  boxes?: Box[]
  /** What the drawing reads out, centred on a point. */
  notes?: { at: Pt; text: string; tone?: Tone }[]
  handles: Pt[]
  levels?: { price: number; ratio: number; x1: number; x2: number; y: number }[]
  segments: [Pt, Pt][]
}

export type Hit = { id: string; part: 'body' } | { id: string; index: number; part: 'handle' }

export const DRAWING_COLOR = '#60a5fa'
export const HANDLE_RADIUS = 5
const HIT = 7

/** How many points each drawing is anchored by. */
/** A channel and a position get their third point (the other side, the stop) made for them. */
export const pointsNeeded = (type: DrawingType): 1 | 2 => (type === 'hline' || type === 'vline' ? 1 : 2)

/** The tools that make a drawing (the rest of the toolbar is the cursor, the note and the alert). */
export const DRAWING_TOOLS: DrawingType[] = [
  'trend',
  'ray',
  'extended',
  'channel',
  'hline',
  'vline',
  'rect',
  'fib',
  'position',
  'measure'
]

export const isDrawingTool = (tool: string): tool is DrawingType => (DRAWING_TOOLS as string[]).includes(tool)

/** The point a channel or a position starts with besides the two that were clicked: a channel opens 3% wide,
 *  a position risks half of what it aims for. Both are then dragged by their handle. */
function thirdPoint(type: DrawingType, start: ChartPoint, end: ChartPoint): ChartPoint[] {
  if (type === 'channel') {
    return [{ price: start.price * 0.97, time: start.time }]
  }

  return type === 'position'
    ? [{ price: Math.max(start.price - (end.price - start.price) / 2, Number.MIN_VALUE), time: end.time }]
    : []
}

export function makeDrawing(type: DrawingType, id: string, start: ChartPoint, end: ChartPoint = start): Drawing {
  const points = pointsNeeded(type) === 1 ? [start] : [start, end, ...thirdPoint(type, start, end)]

  return { color: null, id, label: '', points, type }
}

/** Bar times to a fractional chart position and back: a time between two bars is between their positions,
 *  and one past either end continues at the spacing of the last two bars. */
export function timeToLogical(times: readonly number[], time: number): number {
  const n = times.length

  if (n < 2) {
    return 0
  }

  if (time <= times[0]) {
    return (time - times[0]) / (times[1] - times[0] || 1)
  }

  if (time >= times[n - 1]) {
    return n - 1 + (time - times[n - 1]) / (times[n - 1] - times[n - 2] || 1)
  }

  let low = 0
  let high = n - 1

  while (high - low > 1) {
    const mid = (low + high) >> 1

    if (times[mid] <= time) {
      low = mid
    } else {
      high = mid
    }
  }

  return low + (time - times[low]) / (times[high] - times[low])
}

export function logicalToTime(times: readonly number[], logical: number): number {
  const n = times.length

  if (n < 2) {
    return times[0] ?? 0
  }

  if (logical <= 0) {
    return Math.round(times[0] + logical * (times[1] - times[0]))
  }

  if (logical >= n - 1) {
    return Math.round(times[n - 1] + (logical - (n - 1)) * (times[n - 1] - times[n - 2]))
  }

  const i = Math.floor(logical)

  return Math.round(times[i] + (logical - i) * (times[i + 1] - times[i]))
}

const at = (proj: Projector, point: ChartPoint): null | Pt => {
  const x = proj.x(point.time)
  const y = proj.y(point.price)

  return x === null || y === null ? null : { x, y }
}

const boxOf = (a: Pt, b: Pt, tone?: Tone): Box => ({
  tone,
  x1: Math.min(a.x, b.x),
  x2: Math.max(a.x, b.x),
  y1: Math.min(a.y, b.y),
  y2: Math.max(a.y, b.y)
})

const outline = ({ x1, x2, y1, y2 }: Box): [Pt, Pt][] => {
  const corners = [
    { x: x1, y: y1 },
    { x: x2, y: y1 },
    { x: x2, y: y2 },
    { x: x1, y: y2 }
  ]

  return corners.map((corner, i) => [corner, corners[(i + 1) % 4]])
}

const plain = new Intl.NumberFormat('ro-RO', { maximumSignificantDigits: 5 })
const signed = new Intl.NumberFormat('ro-RO', { maximumSignificantDigits: 5, signDisplay: 'exceptZero' })
const share = new Intl.NumberFormat('ro-RO', { maximumFractionDigits: 2, signDisplay: 'exceptZero' })
const change = (from: number, to: number) => `${share.format((to / from - 1) * 100)}%`

/** "3 z 4 h": how long lies between two bar times. */
export function spanText(seconds: number): string {
  const minutes = Math.round(Math.abs(seconds) / 60)
  const [days, hours] = [Math.floor(minutes / 1440), Math.floor((minutes % 1440) / 60)]

  return days ? `${days} z${hours ? ` ${hours} h` : ''}` : hours ? `${hours} h ${minutes % 60} min` : `${minutes} min`
}

/** The ruler: a box from one point to the other, with the move in price and percent, and the bars and time. */
function measureShape(drawing: Drawing, a: Pt, b: Pt, proj: Projector): Geometry {
  const [from, to] = drawing.points
  const tone: Tone = to.price >= from.price ? 'gain' : 'loss'
  const box = boxOf(a, b, tone)
  const middle = (box.x1 + box.x2) / 2
  const past = b.y <= a.y ? { first: box.y1 - 34, second: box.y1 - 16 } : { first: box.y2 + 16, second: box.y2 + 34 }
  const bars = Math.round(proj.bars(from.time, to.time))

  return {
    fill: box,
    handles: [a, b],
    notes: [
      {
        at: { x: middle, y: past.first },
        text: `${signed.format(to.price - from.price)} (${change(from.price, to.price)})`,
        tone
      },
      { at: { x: middle, y: past.second }, text: `${bars} bare · ${spanText(to.time - from.time)}`, tone }
    ],
    segments: [
      [
        { x: middle, y: a.y },
        { x: middle, y: b.y }
      ],
      [
        { x: a.x, y: (box.y1 + box.y2) / 2 },
        { x: b.x, y: (box.y1 + box.y2) / 2 }
      ]
    ]
  }
}

/** A trade planned on the chart: entry, target and stop, with what each side is worth and the ratio. */
function positionShape(drawing: Drawing, a: Pt, b: Pt, proj: Projector): Geometry | null {
  const [entry, target, stop] = drawing.points
  const c = stop ? at(proj, stop) : null

  if (!c) {
    return null
  }

  const right = { x: b.x, y: a.y }
  const [gain, loss] = [boxOf(a, b, 'gain'), boxOf(a, { x: b.x, y: c.y }, 'loss')]
  const middle = (gain.x1 + gain.x2) / 2
  const risk = Math.abs(entry.price - stop.price)
  const outward = (y: number) => (y <= a.y ? y - 12 : y + 12)

  return {
    boxes: [gain, loss],
    handles: [a, b, { x: b.x, y: c.y }],
    notes: [
      {
        at: { x: middle, y: outward(b.y) },
        text: `Țintă ${plain.format(target.price)} (${change(entry.price, target.price)})`,
        tone: 'gain'
      },
      {
        at: { x: middle, y: a.y },
        text: `Risc / câștig 1 : ${plain.format(risk ? Math.abs(target.price - entry.price) / risk : 0)}`
      },
      {
        at: { x: middle, y: outward(c.y) },
        text: `Stop ${plain.format(stop.price)} (${change(entry.price, stop.price)})`,
        tone: 'loss'
      }
    ],
    segments: [[a, right]]
  }
}

/** Two parallel lines: the one drawn, and the one through the third point. */
function channelShape(drawing: Drawing, a: Pt, b: Pt, proj: Projector): Geometry | null {
  const c = drawing.points[2] ? at(proj, drawing.points[2]) : null

  if (!c) {
    return null
  }

  const far = { x: c.x + (b.x - a.x), y: c.y + (b.y - a.y) }

  return {
    handles: [a, b, c],
    segments: [
      [a, b],
      [c, far]
    ]
  }
}

function fibShape(drawing: Drawing, a: Pt, b: Pt, proj: Projector): Geometry {
  const [pa, pb] = drawing.points
  const { x1, x2 } = boxOf(a, b)

  const levels = fibLevels(pa.price, pb.price).flatMap(level => {
    const y = proj.y(level.price)

    return y === null ? [] : [{ price: level.price, ratio: level.ratio, x1, x2, y }]
  })

  return { handles: [a, b], levels, segments: [[a, b]] }
}

type Shape = (drawing: Drawing, a: Pt, b: Pt, proj: Projector, bounds: Bounds) => Geometry | null

/** The shape of each drawing anchored by two points or more. */
const SHAPES: Record<Exclude<DrawingType, 'hline' | 'vline'>, Shape> = {
  channel: channelShape,
  extended: (_drawing, a, b, _proj, bounds) => ({
    handles: [a, b],
    segments: [[extend(b, a, bounds), extend(a, b, bounds)]]
  }),
  fib: fibShape,
  measure: measureShape,
  position: positionShape,
  ray: (_drawing, a, b, _proj, bounds) => ({ handles: [a, b], segments: [[a, extend(a, b, bounds)]] }),
  rect: (_drawing, a, b) => ({ fill: boxOf(a, b), handles: [a, b], segments: outline(boxOf(a, b)) }),
  trend: (_drawing, a, b) => ({ handles: [a, b], segments: [[a, b]] })
}

/** Where a drawing is on screen, as handles, lines to stroke, boxes to fill, levels and what it reads out. */
export function geometry(drawing: Drawing, proj: Projector, bounds: Bounds): Geometry | null {
  const a = at(proj, drawing.points[0])

  if (!a) {
    return null
  }

  if (drawing.type === 'hline' || drawing.type === 'vline') {
    const line: [Pt, Pt] =
      drawing.type === 'hline'
        ? [
            { x: 0, y: a.y },
            { x: bounds.width, y: a.y }
          ]
        : [
            { x: a.x, y: 0 },
            { x: a.x, y: bounds.height }
          ]

    return { handles: [a], segments: [line] }
  }

  const b = drawing.points[1] ? at(proj, drawing.points[1]) : null

  return b ? SHAPES[drawing.type](drawing, a, b, proj, bounds) : null
}

/** The far end of the ray from `a` through `b`, where it leaves the plot. */
function extend(a: Pt, b: Pt, bounds: Bounds): Pt {
  const dx = b.x - a.x
  const dy = b.y - a.y

  if (dx === 0 && dy === 0) {
    return b
  }

  const reach = Math.max(bounds.width, bounds.height) * 20 + 1000
  const scale = reach / Math.hypot(dx, dy)

  return { x: a.x + dx * scale, y: a.y + dy * scale }
}

function distanceToSegment(p: Pt, [a, b]: [Pt, Pt]): number {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const length = dx * dx + dy * dy
  const t = length === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / length))

  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy))
}

/** What the pointer at (x, y) is on, in one drawing: a handle first, then a line or the inside of a box. */
export function hitGeometry(shape: Geometry, x: number, y: number, withHandles: boolean): 'body' | null | number {
  const p = { x, y }

  if (withHandles) {
    const index = shape.handles.findIndex(handle => Math.hypot(handle.x - x, handle.y - y) <= HIT + 2)

    if (index >= 0) {
      return index
    }
  }

  if (shape.segments.some(segment => distanceToSegment(p, segment) <= HIT)) {
    return 'body'
  }

  const boxes = [...(shape.fill ? [shape.fill] : []), ...(shape.boxes ?? [])]

  if (boxes.some(box => x >= box.x1 && x <= box.x2 && y >= box.y1 && y <= box.y2)) {
    return 'body'
  }

  const onLevel = shape.levels?.some(
    level => x >= level.x1 - HIT && x <= level.x2 + HIT && Math.abs(y - level.y) <= HIT
  )

  return onLevel ? 'body' : null
}

/** The topmost drawing under the pointer; the selected one answers for its handles before anything else. */
export function hitDrawings(
  drawings: readonly Drawing[],
  selectedId: null | string,
  proj: Projector,
  bounds: Bounds,
  x: number,
  y: number
): Hit | null {
  const selected = drawings.find(drawing => drawing.id === selectedId)
  const shape = selected ? geometry(selected, proj, bounds) : null
  const onHandle = selected && shape ? hitGeometry(shape, x, y, true) : null

  if (selected && typeof onHandle === 'number') {
    return { id: selected.id, index: onHandle, part: 'handle' }
  }

  for (let i = drawings.length - 1; i >= 0; i--) {
    const found = geometry(drawings[i], proj, bounds)

    if (found && hitGeometry(found, x, y, false)) {
      return { id: drawings[i].id, part: 'body' }
    }
  }

  return null
}

/** A drawing with one of its points moved. */
export function withPoint(drawing: Drawing, index: number, point: ChartPoint): Drawing {
  return { ...drawing, points: drawing.points.map((existing, i) => (i === index ? point : existing)) }
}

/** A drawing shifted whole by the way the pointer moved from `from` to `to`. */
export function shifted(drawing: Drawing, from: ChartPoint, to: ChartPoint): Drawing {
  const dt = to.time - from.time
  const dp = to.price - from.price

  return {
    ...drawing,
    points: drawing.points.map(point => ({
      price: Math.max(point.price + dp, Number.MIN_VALUE),
      time: point.time + dt
    }))
  }
}
