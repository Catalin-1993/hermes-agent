/**
 * How tight Studio's one header row has to be to fit. The row holds the project, the places, the front page's own
 * buttons and the step's next move, and the width they need depends on what is in them (a project's name, a badge
 * count, which page is in front), so no fixed breakpoint is right for all of them. This measures instead: when the
 * row's content is wider than the row, the next step of tightening is taken, one at a time, until it fits; when the
 * row has grown well past the width that forced a step, that step is given back.
 *
 * The steps, in the order they are taken — each hides words and keeps the icon:
 *   1 action   the next-step button's words
 *   2 page     the words on the front page's own buttons (its CSS reads `[data-tight-page]` on the row)
 *   3 tabs     the places' names
 *   4 project  the project's name is cut short
 *   5 dot      the project's name goes, its colour dot stays (its name is the button's tooltip)
 */

import { type RefObject, useCallback, useLayoutEffect, useRef, useState } from 'react'

export const FIT_STEPS = 5

/** How much wider than the width that forced a step the row must be before the step is given back. */
const GIVE_BACK_SLACK = 24

/** The number of tightening steps the row needs now (0 = everything shown). */
export function useFit(ref: RefObject<HTMLElement | null>): number {
  const [step, setStep] = useState(0)
  const stepRef = useRef(0)
  // widthAt[n] — the row's width when step n was taken.
  const widthAt = useRef<number[]>([])

  const settle = useCallback(() => {
    const row = ref.current

    if (!row) {
      return
    }

    const width = row.clientWidth
    const now = stepRef.current

    if (row.scrollWidth > width + 1) {
      if (now < FIT_STEPS) {
        widthAt.current[now + 1] = width
        stepRef.current = now + 1
        setStep(now + 1)
      }
    } else if (now > 0 && width > (widthAt.current[now] ?? 0) + GIVE_BACK_SLACK) {
      stepRef.current = now - 1
      setStep(now - 1)
    }
  }, [ref])

  // After every commit: a step taken or given back changes what is wider than the row, so look again.
  useLayoutEffect(settle)

  useLayoutEffect(() => {
    const row = ref.current

    if (!row || typeof ResizeObserver === 'undefined') {
      return undefined
    }

    // The page in front changes its own buttons (a badge count, a plan to run) without this row rendering.
    let frame = 0

    const later = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(settle)
    }

    const resize = new ResizeObserver(settle)
    const mutations = new MutationObserver(later)

    resize.observe(row)
    mutations.observe(row, { characterData: true, childList: true, subtree: true })

    return () => {
      resize.disconnect()
      mutations.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [ref, settle])

  return step
}
