import { useStore } from '@nanostores/react'
import { atom, type ReadableAtom } from 'nanostores'

/**
 * Leaf seam for the shell presentation, read by low-level modules — the icon layer in
 * `@/lib/icons`, `Codicon`, and the i18n catalog resolver — that 200+ files import. Importing
 * `shell-variant` from there would pull the app stores into every importer and cycle back through
 * i18n, so this module imports nothing but nanostores. `shell-variant.ts` provides `$portalShell`
 * here when it loads (at boot, before the first render); the reference is stored, not subscribed,
 * so nothing evaluates at import.
 */
let source: ReadableAtom<boolean> = atom(false)

export function providePortalPresentation(store: ReadableAtom<boolean>): void {
  source = store
}

/** The root error boundary's way back to classic, provided by `shell-variant`: the boundary must
 *  not import the app stores whose failure it reports (and lives in chunks that never load them). */
let recoverToClassic: null | (() => void) = null

export function provideClassicRecovery(recover: () => void): void {
  recoverToClassic = recover
}

export function requestClassicRecovery(): void {
  recoverToClassic?.()
}

let brainSource: ReadableAtom<boolean> = atom(false)

/** Pro Mode's own icon set, provided by `pro-mode` the same way (stored, not subscribed). */
export function provideBrainPresentation(store: ReadableAtom<boolean>): void {
  brainSource = store
}

/** Whether icons are drawn in Brain's outline set instead of the redesign's pixel one, and names are Brain's. */
export function useBrainPresentation(): boolean {
  return useStore(brainSource)
}

/** The current value, for code outside React (the runtime translator). */
export function brainPresentation(): boolean {
  return brainSource.get()
}

export function usePortalPresentation(): boolean {
  return useStore(source)
}

/** The current value, for code outside React (the runtime translator). */
export function portalPresentation(): boolean {
  return source.get()
}
