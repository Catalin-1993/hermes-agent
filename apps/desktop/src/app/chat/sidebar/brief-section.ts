import { useStore } from '@nanostores/react'
import { atom, type WritableAtom } from 'nanostores'
import { type FocusEvent, useEffect, useRef, useState } from 'react'

import { $sidebarRecentsOpen, setSidebarRecentsOpen } from '@/store/layout'

export const BRIEF_SECTION_MS = 5000

/** Set by the icon rail's folder: the Projects list is wanted open the next time it is drawn. */
export const $projectsWanted = atom(false)

const NEVER_WANTED = atom(false)

/** A sidebar list that stays out of the way: closed until asked for, and closed again a few seconds after
 *  the pointer and the focus have left it, so the menu goes back to its short form on its own. `hold` goes
 *  on an element around the section; menus opened from it are its React children, so they hold it too. */
export function useBriefSection(wanted: WritableAtom<boolean> = NEVER_WANTED) {
  const [open, setOpen] = useState(false)
  const asked = useStore(wanted)
  const hovered = useRef(false)
  const timer = useRef(0)

  const cancel = () => window.clearTimeout(timer.current)

  const arm = () => {
    cancel()
    timer.current = window.setTimeout(() => setOpen(false), BRIEF_SECTION_MS)
  }

  useEffect(() => () => window.clearTimeout(timer.current), [])

  useEffect(() => {
    if (asked) {
      wanted.set(false)
      setOpen(true)
    }
  }, [asked, wanted])

  return {
    open,
    toggle: () => {
      cancel()
      setOpen(value => !value)
    },
    hold: {
      onBlur: (event: FocusEvent) => {
        if (!hovered.current && !event.currentTarget.contains(event.relatedTarget)) {
          arm()
        }
      },
      onFocus: cancel,
      onPointerEnter: () => {
        hovered.current = true
        cancel()
      },
      onPointerLeave: () => {
        hovered.current = false
        arm()
      }
    }
  }
}

/** The chats list's fold: Brain's rail keeps it brief (closed until asked for), the chat sidebar proper
 *  remembers its own. `hold` is empty where the list is not brief. */
export function useRecentsSection(brief: boolean) {
  const remembered = useStore($sidebarRecentsOpen)
  const briefSection = useBriefSection()

  return brief ? briefSection : { hold: {}, open: remembered, toggle: () => setSidebarRecentsOpen(!remembered) }
}
