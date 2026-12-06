import { type RefObject, useEffect, useState } from 'react'

import type { TimelineEntry } from '@/components/assistant-ui/thread/timeline-data'
import { TimelineRail } from '@/components/assistant-ui/thread/timeline-rail'

/* The chat's timeline rail, on a Library page: a tick per block with words, its first line under the
   pointer, a click to glide there. The ticks are read from the editor as drawn, so they follow every edit. */

const PREVIEW_MAX = 120
// Fewer blocks than this fit on a screen or two: the rail would only be noise.
const MIN_ENTRIES = 4
const READ_DEBOUNCE_MS = 250
// How far below the scroller's top a block counts as the one being read.
const READING_LINE = 96

interface PageBlock extends TimelineEntry {
  element: HTMLElement
}

/** The page's top-level blocks that hold words, in order. */
function readBlocks(scroller: HTMLElement): PageBlock[] {
  const outers = scroller.querySelectorAll<HTMLElement>(
    '.library-editor .bn-editor > .bn-block-group > .bn-block-outer'
  )

  return [...outers].flatMap(element => {
    const own = element.querySelector<HTMLElement>(':scope > .bn-block > .bn-block-content')
    const text = (own?.innerText ?? '').replace(/\s+/g, ' ').trim()
    const id = element.dataset.id

    if (!text || !id) {
      return []
    }

    return [{ element, id, preview: text.length > PREVIEW_MAX ? `${text.slice(0, PREVIEW_MAX - 1)}…` : text }]
  })
}

/** The block being read: the last one whose top has passed the reading line. */
function readingIndex(scroller: HTMLElement, blocks: PageBlock[]): number {
  const line = scroller.getBoundingClientRect().top + READING_LINE
  let index = 0

  blocks.forEach((block, at) => {
    if (block.element.getBoundingClientRect().top <= line) {
      index = at
    }
  })

  return index
}

export function PageRail({ scroller }: { scroller: RefObject<HTMLDivElement | null> }) {
  const [blocks, setBlocks] = useState<PageBlock[]>([])
  const [active, setActive] = useState(0)

  // Read the blocks once the editor has drawn, and again after edits settle.
  useEffect(() => {
    const element = scroller.current

    if (!element) {
      return
    }

    let timer = 0

    const read = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => {
        const next = readBlocks(element)

        setBlocks(current =>
          current.length === next.length &&
          current.every((block, i) => block.id === next[i].id && block.preview === next[i].preview)
            ? current
            : next
        )
      }, READ_DEBOUNCE_MS)
    }

    const observer = new MutationObserver(read)

    observer.observe(element, { characterData: true, childList: true, subtree: true })
    read()

    return () => {
      observer.disconnect()
      window.clearTimeout(timer)
    }
  }, [scroller])

  // The tick for the block in view follows the scroll.
  useEffect(() => {
    const element = scroller.current

    if (!element || blocks.length === 0) {
      return
    }

    let frame = 0

    const follow = () => {
      if (!frame) {
        frame = requestAnimationFrame(() => {
          frame = 0
          setActive(readingIndex(element, blocks))
        })
      }
    }

    follow()
    element.addEventListener('scroll', follow, { passive: true })

    return () => {
      element.removeEventListener('scroll', follow)
      cancelAnimationFrame(frame)
    }
  }, [blocks, scroller])

  if (blocks.length < MIN_ENTRIES) {
    return null
  }

  const jump = (id: string) => {
    const block = blocks.find(entry => entry.id === id)

    if (!block) {
      return
    }

    block.element.scrollIntoView({ behavior: 'smooth', block: 'start' })
    // A brief glow says which block the jump landed on.
    block.element.removeAttribute('data-rail-landed')
    void block.element.offsetWidth
    block.element.setAttribute('data-rail-landed', '')
    window.setTimeout(() => block.element.removeAttribute('data-rail-landed'), 1200)
  }

  return (
    <nav
      aria-label="Page outline"
      className="library-page-rail"
      style={{ height: `min(${blocks.length * 0.4375}rem, 50%)` }}
    >
      <TimelineRail activeIndex={active} entries={blocks} loadingId={null} onJump={jump} />
    </nav>
  )
}
