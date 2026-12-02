import { useEffect, useState } from 'react'

/* The lines of memory that run across the brain (intro-orbit.tsx's region webs) follow the drawing's own channels
   instead of cutting straight from glint to glint. A line first bends round the brain's curve (it is interpolated
   around the figure's middle, not across it), then each of its points is drawn onto the brightest strand of the
   drawing nearby, and the result is smoothed into one flowing curve. */

interface Point {
  x: number
  y: number
}

interface Box {
  height: number
  width: number
}

/** The drawing's alpha, small: the strands of its web are where it is brightest. */
export interface BrainField {
  alpha: Uint8ClampedArray
  height: number
  width: number
}

const FIELD_WIDTH = 256
/** Where the brain's middle sits in its box (as intro-orbit.tsx's CENTRE). */
const MIDDLE = { x: 0.5, y: 0.46 } as const
/** One point per this many pixels of line. */
const STEP_PX = 11
/** How far, either side, a point may move to find a strand: pixels, and at most this share of the line. */
const REACH_PX = 9
const REACH_SHARE = 0.2
/** How much a point prefers staying near its bent path over a slightly brighter strand further off. */
const STAY = 0.45

async function loadField(url: string): Promise<BrainField | null> {
  const image = new Image()

  image.src = url
  await image.decode()

  const width = FIELD_WIDTH
  const height = Math.round((FIELD_WIDTH * image.naturalHeight) / image.naturalWidth)
  const canvas = document.createElement('canvas')

  canvas.width = width
  canvas.height = height

  const context = canvas.getContext('2d', { willReadFrequently: true })

  if (!context) {
    return null
  }

  context.drawImage(image, 0, 0, width, height)

  // A drawing from another origin (or a file: page) taints the canvas, and its pixels cannot be read: the lines
  // then keep to the brain's curve alone.
  let pixels: ImageData

  try {
    pixels = context.getImageData(0, 0, width, height)
  } catch {
    return null
  }

  const alpha = new Uint8ClampedArray(width * height)

  for (let i = 0; i < alpha.length; i += 1) {
    alpha[i] = pixels.data[i * 4 + 3]
  }

  return { alpha, height, width }
}

/** The drawing's strands, once it has loaded; null before, or when it cannot be read. */
export function useBrainField(url: string | undefined): BrainField | null {
  const [field, setField] = useState<BrainField | null>(null)

  useEffect(() => {
    if (!url) {
      return
    }

    let live = true

    loadField(url).then(
      next => live && setField(next),
      () => live && setField(null)
    )

    return () => {
      live = false
    }
  }, [url])

  return field
}

/** How bright the drawing is at a point of the box, 0–1, over a small neighbourhood. */
function brightness(field: BrainField, box: Box, point: Point): number {
  const fx = Math.round((point.x / box.width) * field.width)
  const fy = Math.round((point.y / box.height) * field.height)
  let sum = 0

  for (let dy = -1; dy <= 1; dy += 1) {
    for (let dx = -1; dx <= 1; dx += 1) {
      const x = Math.min(field.width - 1, Math.max(0, fx + dx))
      const y = Math.min(field.height - 1, Math.max(0, fy + dy))

      sum += field.alpha[y * field.width + x]
    }
  }

  return sum / (9 * 255)
}

/** The line's points bent round the brain: angle and distance from the middle are eased from end to end. */
function aroundTheBrain(from: Point, to: Point, box: Box, count: number): Point[] {
  const mx = box.width * MIDDLE.x
  const my = box.height * MIDDLE.y
  const nx = box.width / 2
  const ny = box.height / 2

  const polar = (p: Point) => ({
    a: Math.atan2((p.y - my) / ny, (p.x - mx) / nx),
    r: Math.hypot((p.x - mx) / nx, (p.y - my) / ny)
  })

  const a = polar(from)
  const b = polar(to)
  const turn = Math.atan2(Math.sin(b.a - a.a), Math.cos(b.a - a.a))

  return Array.from({ length: count + 1 }, (_, i) => {
    const t = i / count
    const angle = a.a + turn * t
    const radius = a.r + (b.r - a.r) * t

    return { x: mx + Math.cos(angle) * radius * nx, y: my + Math.sin(angle) * radius * ny }
  })
}

/** Each inner point drawn sideways onto the brightest strand within reach. */
function ontoStrands(points: Point[], field: BrainField, box: Box, reach: number): Point[] {
  return points.map((point, i) => {
    if (i === 0 || i === points.length - 1) {
      return point
    }

    const before = points[i - 1]
    const after = points[i + 1]
    const length = Math.hypot(after.x - before.x, after.y - before.y) || 1
    const normal = { x: -(after.y - before.y) / length, y: (after.x - before.x) / length }
    let best = point
    let bestScore = -Infinity

    for (let step = -6; step <= 6; step += 1) {
      const offset = (step / 6) * reach
      const candidate = { x: point.x + normal.x * offset, y: point.y + normal.y * offset }
      const score = brightness(field, box, candidate) - STAY * (Math.abs(offset) / reach) * 0.5

      if (score > bestScore) {
        bestScore = score
        best = candidate
      }
    }

    return best
  })
}

/** Two passes of neighbour averaging: the strands' jitter is gone, the ends stay put. */
function smooth(points: Point[]): Point[] {
  let result = points

  for (let pass = 0; pass < 2; pass += 1) {
    result = result.map((point, i) =>
      i === 0 || i === result.length - 1
        ? point
        : {
            x: result[i - 1].x * 0.25 + point.x * 0.5 + result[i + 1].x * 0.25,
            y: result[i - 1].y * 0.25 + point.y * 0.5 + result[i + 1].y * 0.25
          }
    )
  }

  return result
}

/** One flowing curve through the points (Catmull–Rom, as cubic Béziers). */
function curveThrough(points: Point[]): string {
  const at = (i: number) => points[Math.max(0, Math.min(points.length - 1, i))]
  const f = (n: number) => n.toFixed(2)
  let d = `M ${f(points[0].x)} ${f(points[0].y)}`

  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = at(i - 1)
    const p1 = at(i)
    const p2 = at(i + 1)
    const p3 = at(i + 2)

    d += ` C ${f(p1.x + (p2.x - p0.x) / 6)} ${f(p1.y + (p2.y - p0.y) / 6)} ${f(p2.x - (p3.x - p1.x) / 6)} ${f(p2.y - (p3.y - p1.y) / 6)} ${f(p2.x)} ${f(p2.y)}`
  }

  return d
}

/** The path of a line of memory from one glint to another across the brain, along its channels. */
export function brainChannel(from: Point, to: Point, box: Box, field: BrainField | null): string {
  const length = Math.hypot(to.x - from.x, to.y - from.y)
  const count = Math.max(2, Math.min(16, Math.round(length / STEP_PX)))
  const bent = aroundTheBrain(from, to, box, count)
  const reach = Math.min(REACH_PX, length * REACH_SHARE)

  return curveThrough(field ? smooth(ontoStrands(bent, field, box, reach)) : bent)
}
