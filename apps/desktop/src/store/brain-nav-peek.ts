import { atom } from 'nanostores'

import { $globalNavHidden, toggleGlobalNavHidden } from './global-nav'
import {
  SIDEBAR_PEEK_CLOSE_GRACE_MS,
  SIDEBAR_PEEK_EDGE_DWELL_MS,
  SIDEBAR_PEEK_EDGE_PX,
  SIDEBAR_PEEK_FLOATING
} from './sidebar-peek'

/** Brain (Pro Mode): the left menu put away comes out while the pointer is on its button, the window's left edge or the
 *  menu itself, floating over the page, and goes back when the pointer leaves them. A press on the button keeps it out,
 *  docked; the next press puts it away. The same gestures as Brain's sessions sidebar (sidebar-peek.ts). */
export const $brainNavPeek = atom(false)

/** What counts as the menu: the menu, its window buttons, and whatever it opened over the page. */
const MENU = `[data-slot='global-nav'], [data-slot='brain-window-nav'], ${SIDEBAR_PEEK_FLOATING}`

let closeTimer: null | number = null
let dwellTimer: null | number = null
/** A press just happened with the pointer still on the button: resting there must not undo it. */
let suppressed = false
const pointer = { x: -1, y: -1 }

const clear = (timer: null | number) => {
  if (timer !== null) {
    window.clearTimeout(timer)
  }

  return null
}

const pointerOnMenu = () => Boolean(document.elementFromPoint(pointer.x, pointer.y)?.closest(MENU))

function endPeek() {
  closeTimer = null

  if (!pointerOnMenu()) {
    $brainNavPeek.set(false)
  }
}

/** The pointer reached the button or the window's edge: the menu comes out at once. */
export function peekBrainNav() {
  closeTimer = clear(closeTimer)
  dwellTimer = clear(dwellTimer)

  if (!suppressed && $globalNavHidden.get()) {
    $brainNavPeek.set(true)
  }
}

/** The pointer left the button: the menu goes back shortly, unless the pointer went into it. */
export function leaveBrainNav() {
  suppressed = false

  if ($brainNavPeek.get() && closeTimer === null) {
    closeTimer = window.setTimeout(endPeek, SIDEBAR_PEEK_CLOSE_GRACE_MS)
  }
}

/** The button was pressed: a menu that is out stays out, docked; otherwise the press puts it away or brings it back. */
export function pressBrainNavButton() {
  closeTimer = clear(closeTimer)
  dwellTimer = clear(dwellTimer)
  suppressed = true

  if ($brainNavPeek.get()) {
    $globalNavHidden.set(false)
  } else {
    toggleGlobalNavHidden()
  }
}

/** Watch the pointer for leaving the menu and for resting on the window's left edge. Returns the way to stop. */
export function installBrainNavPeek(): () => void {
  const onMove = (event: PointerEvent) => {
    pointer.x = event.clientX
    pointer.y = event.clientY

    // A held button is a drag (a row, the menu's edge): nothing comes or goes under it.
    if (event.buttons !== 0) {
      dwellTimer = clear(dwellTimer)

      return
    }

    if ($brainNavPeek.get()) {
      if (pointerOnMenu()) {
        closeTimer = clear(closeTimer)
      } else if (closeTimer === null) {
        closeTimer = window.setTimeout(endPeek, SIDEBAR_PEEK_CLOSE_GRACE_MS)
      }

      return
    }

    if (event.clientX <= SIDEBAR_PEEK_EDGE_PX && $globalNavHidden.get()) {
      dwellTimer ??= window.setTimeout(peekBrainNav, SIDEBAR_PEEK_EDGE_DWELL_MS)
    } else {
      dwellTimer = clear(dwellTimer)
    }
  }

  const onWindowLeave = (event: MouseEvent) => {
    if (!event.relatedTarget) {
      dwellTimer = clear(dwellTimer)
      leaveBrainNav()
    }
  }

  // Brought back some other way (the keyboard, a press): there is nothing left to peek.
  const stopOnShown = $globalNavHidden.listen(hidden => {
    if (!hidden) {
      $brainNavPeek.set(false)
    }
  })

  window.addEventListener('pointermove', onMove, { passive: true })
  document.documentElement.addEventListener('mouseleave', onWindowLeave)

  return () => {
    window.removeEventListener('pointermove', onMove)
    document.documentElement.removeEventListener('mouseleave', onWindowLeave)
    stopOnShown()
    closeTimer = clear(closeTimer)
    dwellTimer = clear(dwellTimer)
    suppressed = false
    $brainNavPeek.set(false)
  }
}
