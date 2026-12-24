// The titlebar band each app window's native chrome is laid out for. The
// renderer draws the band (src/app/shell/titlebar.ts, same numbers); main
// places the macOS traffic lights and sizes the macOS overlay band, while
// Windows/Linux/WSLg draw their own 34px caption cluster in the renderer
// (src/app/shell/window-controls.tsx). The shell choice comes from the machine's
// shared UI preferences (ui-preferences.ts) — read at window creation so the
// first paint is right, and re-applied when the choice changes.

import { PORTAL_SHELL_RELEASE_ENABLED } from '../../shared/src/portal-shell-flag'

/** Shared-preferences key of the redesign opt-out (src/store/shell-variant.ts). */
export const SHELL_CHOICE_KEY = 'hermes.desktop.agentShell.v1'
/** Shared-preferences key of Brain's Pro Mode (src/store/pro-mode.ts). */
export const PRO_MODE_KEY = 'hermes.desktop.pro-mode.v2'
/** Shared-preferences key of the frame around Pro Mode's window (src/store/window-frame.ts). */
export const WINDOW_FRAME_KEY = 'hermes.desktop.window-frame.v1'
/** Pro Mode has no band: its window controls stand level with the tabs, in the middle of the 30px one that hangs from
 *  the window's top, or from its sheet 8px under it when the window wears its frame, in CSS px (`--brain-window-line`,
 *  app/pro/brain-rail.css; the renderer's own buttons stand on the same line). */
export const PRO_WINDOW_LINE = 15
export const PRO_FRAMED_WINDOW_LINE = 23
/** Where the lights start in Pro Mode: over the left menu's own glyphs. */
export const PRO_LIGHTS_START = 18
/** Classic: Electron's compact band. */
export const CLASSIC_TITLEBAR_HEIGHT = 34
/** Redesign: Figma's 60px header (906:19463). */
export const PORTAL_TITLEBAR_HEIGHT = 60
/** Native traffic-light cluster height on macOS. */
export const MACOS_TRAFFIC_LIGHTS_HEIGHT = 14

/** Windows that render the app shell follow the shell choice; the popped-out
 *  Browser keeps the classic layout in every mode (as the renderer does). */
export type WindowChromeKind = 'browser' | 'chat'

/** The redesign is on unless the release kill switch is off or the user rolled it back
 *  (`'false'`), matching the renderer's `$portalPreferred`. */
export function portalShellPreferred(
  values: Readonly<Record<string, string>> | null | undefined,
  enabled: boolean = PORTAL_SHELL_RELEASE_ENABLED
): boolean {
  return enabled && values?.[SHELL_CHOICE_KEY] !== 'false'
}

/** Brain's Pro Mode is on (off until the user turns it on, as the renderer's `$proMode`). */
export function proModePreferred(values: Readonly<Record<string, string>> | null | undefined): boolean {
  return values?.[PRO_MODE_KEY] === 'true'
}

/** The frame around Pro Mode's window is on (off until the user turns it on, as the renderer's `$windowFrame`). */
export function windowFramePreferred(values: Readonly<Record<string, string>> | null | undefined): boolean {
  return values?.[WINDOW_FRAME_KEY] === 'true'
}

export function windowTitlebarHeight({ kind, portal }: { kind: WindowChromeKind; portal: boolean }): number {
  return portal && kind === 'chat' ? PORTAL_TITLEBAR_HEIGHT : CLASSIC_TITLEBAR_HEIGHT
}

/** Traffic lights vertically centred in the band, and horizontally centred
 *  inside the 80px global rail (58px macOS cluster at x = 11 leaves 11px on
 *  both sides, aligned with the 48px rail buttons centred at x = 40). Pro Mode's line is the page's,
 *  so it moves with the page's zoom; the lights themselves keep their size. */
export function windowButtonPosition(
  titlebarHeight: number,
  pro = false,
  zoom = 1,
  framed = false
): { x: number; y: number } {
  if (pro && titlebarHeight === PORTAL_TITLEBAR_HEIGHT) {
    const line = framed ? PRO_FRAMED_WINDOW_LINE : PRO_WINDOW_LINE

    return {
      x: PRO_LIGHTS_START,
      y: Math.max(0, Math.round(line * zoom - MACOS_TRAFFIC_LIGHTS_HEIGHT / 2))
    }
  }

  return {
    x: titlebarHeight === PORTAL_TITLEBAR_HEIGHT ? 11 : 12,
    y: Math.round(titlebarHeight / 2 - MACOS_TRAFFIC_LIGHTS_HEIGHT / 2)
  }
}
