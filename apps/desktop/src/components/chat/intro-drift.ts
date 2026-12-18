import { useEffect } from 'react'

/* The pointer passing through a galaxy stirs its stars like particles: the ones near it drift a little away (and a
   little round it), slowly, and settle back to their places when it has gone. They never leave their group: the
   push fades to nothing at `radius` and is at most `push`. Heard on the window, since the splash lets the pointer
   through; one loop per galaxy runs only while something is still moving, and writes straight to the elements. */

/** Set on a group's seat while it is fully zoomed in (intro-orbit.tsx): its points hold still for the pointer. */
export const ZOOM_FULL_ATTR = 'data-zoom-full'

export interface DriftPoint {
  x: number
  y: number
}

interface DriftOptions {
  /** The points' resting places, in the galaxy's own units. */
  base: readonly DriftPoint[]
  /** Write the current offsets onto the elements (same order as `base`). */
  apply: (offsets: readonly DriftPoint[]) => void
  /** The furthest a star is pushed, and how near the pointer must come to push it, in the galaxy's units. */
  push: number
  radius: number
  /** The pointer in the galaxy's units, or null when it is nowhere near it. */
  toLocal: (clientX: number, clientY: number) => DriftPoint | null
}

/** How slowly a star follows its push or comes back, in seconds: unhurried, like something floating. */
const EASE_S = 0.5
/** A share of the push that turns round the pointer rather than away from it, so the stars swirl a little. */
const SWIRL = 0.35

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

export function useDrift({ apply, base, push, radius, toLocal }: DriftOptions): void {
  useEffect(() => {
    if (reducedMotion() || base.length === 0) {
      return
    }

    const offsets = base.map(() => ({ x: 0, y: 0 }))
    let pointer: DriftPoint | null = null
    let frame = 0
    let last = 0

    const tick = (now: number) => {
      const ease = 1 - Math.exp(-Math.min(0.05, (now - last) / 1000) / EASE_S)
      let moving = false

      last = now

      base.forEach((point, i) => {
        let tx = 0
        let ty = 0

        if (pointer) {
          const dx = point.x - pointer.x
          const dy = point.y - pointer.y
          const d = Math.hypot(dx, dy)

          if (d < radius && d > 0.001) {
            const force = (1 - d / radius) ** 2 * push

            tx = (dx / d) * force - (dy / d) * force * SWIRL
            ty = (dy / d) * force + (dx / d) * force * SWIRL
          }
        }

        const offset = offsets[i]

        offset.x += (tx - offset.x) * ease
        offset.y += (ty - offset.y) * ease
        moving ||= Math.abs(tx - offset.x) + Math.abs(ty - offset.y) > 0.02
      })

      apply(offsets)
      frame = moving ? requestAnimationFrame(tick) : 0
    }

    const onMove = (event: PointerEvent) => {
      const next = toLocal(event.clientX, event.clientY)

      // Far away and already at rest: nothing to do.
      if (!next && !pointer) {
        return
      }

      pointer = next

      if (!frame) {
        last = performance.now()
        frame = requestAnimationFrame(tick)
      }
    }

    window.addEventListener('pointermove', onMove, { passive: true })

    return () => {
      window.removeEventListener('pointermove', onMove)
      cancelAnimationFrame(frame)
    }
  }, [apply, base, push, radius, toLocal])
}
