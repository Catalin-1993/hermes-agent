/**
 * The menu under your name. With a `place` (Brain's left menu, app/pro/pro-rail-foot.tsx) its rows rise there as rows of
 * the menu itself, on the frame's own ground, and all that stood over them but Brain and New chat is out of sight until it
 * closes. Without one it floats over the row.
 */

import './account-menu.css'

import { createContext, type ReactNode, useContext, useEffect, useLayoutEffect } from 'react'

import { Codicon } from '@/components/ui/codicon'
import { DropdownMenuContent, DropdownMenuInPlaceContent } from '@/components/ui/dropdown-menu'
import { $brainMenuAside } from '@/store/brain-chats'

import { SolidGlyph } from '../../pro/solid-glyph'

const RAIL = '[data-slot="global-nav"]'
const OWN = '.brain-account-place, [data-slot="profile-switcher"]'

const inRail = (target: EventTarget | null) => target instanceof Element && Boolean(target.closest(RAIL))

const InPlace = createContext(false)

/** The menu's rows stand in the left menu, not in a floating one. */
export const useAccountMenuInPlace = () => useContext(InPlace)

/** A row's icon: solid among the left menu's own rows, outlined where the menu floats. */
export function AccountMenuIcon({ name }: { name: string }) {
  return useAccountMenuInPlace() ? (
    <SolidGlyph name={name} />
  ) : (
    <Codicon aria-hidden="true" name={name} size="0.875rem" />
  )
}

interface AccountMenuProps {
  children: ReactNode
  onClose: () => void
  open: boolean
  place: HTMLElement | null
}

export function AccountMenu({ children, onClose, open, place }: AccountMenuProps) {
  const inPlace = open && place !== null

  useLayoutEffect(() => {
    if (!inPlace) {
      return
    }

    $brainMenuAside.set(true)

    return () => $brainMenuAside.set(false)
  }, [inPlace])

  // A click elsewhere in the left menu does what it says first, and only then closes this: closing on the press would
  // bring the rest of the menu back and move the row out from under the pointer.
  useEffect(() => {
    if (!inPlace) {
      return
    }

    const onClick = ({ target }: MouseEvent) => {
      if (inRail(target) && !(target as Element).closest(OWN)) {
        onClose()
      }
    }

    document.addEventListener('click', onClick)

    return () => document.removeEventListener('click', onClick)
  }, [inPlace, onClose])

  if (place) {
    return (
      <DropdownMenuInPlaceContent
        className="brain-account-menu"
        container={place}
        onInteractOutside={event => {
          if (inRail(event.target)) {
            event.preventDefault()
          }
        }}
      >
        <InPlace value>{children}</InPlace>
      </DropdownMenuInPlaceContent>
    )
  }

  return (
    <DropdownMenuContent
      align="start"
      className="profile-menu min-w-56 max-w-72"
      collisionPadding={8}
      side="top"
      sideOffset={6}
    >
      {children}
    </DropdownMenuContent>
  )
}
