/**
 * Tabs that stand in their strip whole or not at all: the ones there is no room for go to a list at the
 * strip's end, so no name is cut and none has to be scrolled to.
 */

import { type RefObject, useCallback, useLayoutEffect, useRef, useState } from 'react'

import { useResizeObserver } from '@/hooks/use-resize-observer'

export interface TabStripRoom {
  activeId: string
  /** In the order they stand. */
  ids: readonly string[]
  /** What the list's own button takes. */
  listRoom: number
  room: number
  widths: ReadonlyMap<string, number>
}

/** The tabs left out, in their order. The open one always stands; the others follow from the first on, until one
 *  does not fit. */
export function tabsWithoutRoom({ activeId, ids, listRoom, room, widths }: TabStripRoom): string[] {
  const width = (id: string) => widths.get(id) ?? 0

  if (ids.reduce((sum, id) => sum + width(id), 0) <= room) {
    return []
  }

  let left = room - listRoom - width(activeId)

  return ids.filter(id => {
    if (id !== activeId && left >= 0) {
      left -= width(id)
    }

    return id !== activeId && left < 0
  })
}

/** Before the list's button has been drawn once. */
const LIST_ROOM_GUESS = 48

const NONE: readonly string[] = []

interface TabStripFit {
  activeId: string
  enabled: boolean
  ids: readonly string[]
  /** Around the list's button, while there is one. */
  listRef: RefObject<HTMLElement | null>
  /** The row the tabs stand in (`role="tablist"`). */
  stripRef: RefObject<HTMLElement | null>
}

/** The tabs `stripRef` has no room for now. One left out counts with the width it had when it last stood. */
export function useTabsWithoutRoom({ activeId, enabled, ids, listRef, stripRef }: TabStripFit): readonly string[] {
  const widths = useRef(new Map<string, number>())
  const [away, setAway] = useState(NONE)
  const order = ids.join('\n')

  const measure = useCallback(() => {
    const strip = stripRef.current

    if (!enabled || !strip) {
      setAway(NONE)

      return
    }

    for (const tab of strip.querySelectorAll<HTMLElement>('[data-tree-tab], [data-narrow-overlay-tab]')) {
      widths.current.set(tab.dataset.treeTab ?? tab.dataset.narrowOverlayTab!, tab.getBoundingClientRect().width)
    }

    const { paddingInlineEnd, paddingInlineStart } = getComputedStyle(strip)
    const listWidth = listRef.current?.getBoundingClientRect().width ?? 0

    const next = tabsWithoutRoom({
      activeId,
      ids: order.split('\n'),
      listRoom: listWidth || LIST_ROOM_GUESS,
      room: strip.clientWidth + listWidth - parseFloat(paddingInlineStart) - parseFloat(paddingInlineEnd),
      widths: widths.current
    })

    setAway(current => (current.join('\n') === next.join('\n') ? current : next))
  }, [activeId, enabled, listRef, order, stripRef])

  // Again once the tabs left out changed: the open one is wider than it was, and the list's button has come or gone.
  useLayoutEffect(measure, [away, measure])
  useResizeObserver(measure, stripRef)

  return away
}
