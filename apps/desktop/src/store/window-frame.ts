import { useStore } from '@nanostores/react'
import { computed } from 'nanostores'

import { Codecs, persistentAtom } from '@/lib/persisted'

import { $proMode } from './pro-mode'

/** Brain (Pro Mode): whether the left menu's paint runs on around the window, as a band along its top, end and floor.
 *  Off, the menu and every column stand straight from the window's top to its bottom. Main reads the key too, to seat
 *  the macOS buttons level with the tabs (electron/window-chrome.ts). */
export const $windowFrame = persistentAtom<boolean>('hermes.desktop.window-frame.v1', false, Codecs.bool)

/** The frame is drawn. What the left menu's last line holds stands in the status bar then (app/pro/brain-status.tsx). */
export const $brainFramed = computed([$proMode, $windowFrame], (pro, frame) => pro && frame)

export const useBrainFramed = (): boolean => useStore($brainFramed)

export function setWindowFrame(on: boolean): void {
  $windowFrame.set(on)
}

/** Mirrors the frame onto `<html data-brain-framed>` for its paint (app/pro/pro-frame.css); called once at boot, before
 *  the first render. */
export function installWindowFrameAttribute(root: HTMLElement = window.document.documentElement): () => void {
  return $brainFramed.subscribe(on => root.toggleAttribute('data-brain-framed', on))
}
