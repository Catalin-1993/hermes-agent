/**
 * Brain (Pro Mode): what scrolls in the left menu. A project's chat stands in two of its lists, its project's and
 * Chats; the one it was last opened from marks it (pro-nav-sections.css), so one row alone is ever the open one.
 */

import { type MouseEvent, type ReactNode, useState } from 'react'

const PROJECT = '[data-sessions-project]'

/** What opens a chat here: its row, or its project's name. The buttons on a row do something else. */
const OPENS = `:is(.portal-session-row, ${PROJECT}) :not([data-row-actions], [data-row-actions] *)`

export function BrainMenuScroll({ children }: { children: ReactNode }) {
  const [openedFrom, setOpenedFrom] = useState<'chats' | 'projects'>('chats')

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
      onClickCapture={note}
    >
      {children}
    </div>
  )
}
