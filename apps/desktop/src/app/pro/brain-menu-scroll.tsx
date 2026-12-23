/**
 * Brain (Pro Mode): what scrolls in the left menu. A project's chat stands in two of its lists, its project's and
 * Chats; the one it was last opened from marks it (pro-nav-sections.css), so one row alone is ever the open one.
 * While the menu under your name is open, none of it is in sight; it comes back where it was being read.
 */

import { useStore } from '@nanostores/react'
import { type MouseEvent, type ReactNode, useState } from 'react'

import { $brainMenuAside } from '@/store/brain-chats'

const PROJECT = '[data-sessions-project]'

/** What opens a chat here: its row, or its project's name. The buttons on a row do something else. */
const OPENS = `:is(.portal-session-row, ${PROJECT}) :not([data-row-actions], [data-row-actions] *)`

export function BrainMenuScroll({ children }: { children: ReactNode }) {
  const [openedFrom, setOpenedFrom] = useState<'chats' | 'projects'>('chats')
  const aside = useStore($brainMenuAside)

  const note = ({ target }: MouseEvent) => {
    if (target instanceof Element && target.matches(OPENS)) {
      setOpenedFrom(target.closest(PROJECT) ? 'projects' : 'chats')
    }
  }

  return (
    <div
      className="brain-menu-scroll"
      data-opened-from={openedFrom}
      data-slot="brain-menu-scroll"
      inert={aside}
      onClickCapture={note}
    >
      {children}
    </div>
  )
}
