import { type ReactNode, type RefObject, useRef } from 'react'

import { usePaneTabKeyboard } from '@/components/ui/pane-tab-keyboard'
import { useProMode } from '@/store/pro-mode'

import { useTabsWithoutRoom } from './tab-strip-fit'
import type { paneChrome } from './track-model'

interface FittedTabs {
  activeId: string
  /** In the order they stand. */
  ids: readonly string[]
  /** The group the tabs open. */
  ref: RefObject<HTMLElement | null>
  stripRef: RefObject<HTMLDivElement | null>
  /** The button for the tabs without room; without one the strip scrolls instead. */
  zoneHeader: { tabsLeftOut?: (count: number) => ReactNode }
}

/** A group's tab strip: which tabs stand in it, the list that holds the rest, and the keyboard across the ones there. */
export function useFittedTabs({ activeId, ids, ref, stripRef, zoneHeader }: FittedTabs) {
  const { tabsLeftOut } = zoneHeader
  const listRef = useRef<HTMLSpanElement>(null)
  const brain = useProMode()
  const leftOut = useTabsWithoutRoom({ activeId, enabled: Boolean(tabsLeftOut), ids, listRef, stripRef })
  const stands = (id: string) => !leftOut.includes(id)

  return {
    keyboard: usePaneTabKeyboard(ids.filter(stands), activeId, ref),
    leadOf: (chrome: ReturnType<typeof paneChrome>) => chrome.tabLead?.(brain),
    list: leftOut.length > 0 && (
      <span className="flex shrink-0" ref={listRef}>
        {tabsLeftOut?.(leftOut.length)}
      </span>
    ),
    stands,
    strip: { 'data-whole-tabs': tabsLeftOut ? '' : undefined, listRef: stripRef }
  }
}
