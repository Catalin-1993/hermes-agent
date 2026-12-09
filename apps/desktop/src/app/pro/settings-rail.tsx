/**
 * Brain (Pro Mode) in the community (Portal) interface: while Settings is open, its list of pages (Models, Chat,
 * Appearance, Workspace, Safety, Browser …) stands in the left rail, where Brain's projects and chat history are the
 * rest of the time — not as a second column inside the page, beside the rail.
 *
 * The rail owns an empty slot (`SettingsRailSlot`, mounted by pro-nav-sections.tsx); Settings draws its own list
 * into it (`useSettingsRailSlot`, a portal), so the list keeps Settings' state and routing and is not copied. With
 * the rail folded away there is no slot and Settings keeps its list beside the page.
 */

import './pro-nav-sections.css'

import { useStore } from '@nanostores/react'
import { atom } from 'nanostores'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'

import { useProMode } from '@/store/pro-mode'

import { OverlayNav, type OverlayNavGroup } from '../overlays/overlay-split-layout'

const $settingsRailSlot = atom<HTMLElement | null>(null)

export function SettingsRailSlot() {
  return (
    <div
      className="brain-settings-rail"
      data-slot="brain-settings-rail"
      data-tour="overlay-nav"
      ref={element => $settingsRailSlot.set(element)}
    />
  )
}

/** The rail's slot for Settings' list, or null when Settings keeps its list beside the page. */
export function useSettingsRailSlot(): HTMLElement | null {
  const slot = useStore($settingsRailSlot)

  return useProMode() ? slot : null
}

/** Settings' list of pages, drawn into the rail's slot (nothing while the rail is folded away). */
export function SettingsRailList({ footer, groups }: { footer?: ReactNode; groups: OverlayNavGroup[] }) {
  const slot = useSettingsRailSlot()

  return slot ? createPortal(<OverlayNav footer={footer} groups={groups} inRail />, slot) : null
}
