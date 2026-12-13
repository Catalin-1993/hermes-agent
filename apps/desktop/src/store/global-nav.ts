import { atom, computed } from 'nanostores'

import { Codecs, persistentAtom } from '@/lib/persisted'

import { $proMode } from './pro-mode'

/** Global nav sidebar geometry (HADESK-265 / Figma 2660:22050, HADESK-326). */
export const GLOBAL_NAV_DEFAULT_WIDTH = 200
export const GLOBAL_NAV_MIN_WIDTH = 200
export const GLOBAL_NAV_MAX_WIDTH = 240
/** 80px matches Electron window-chrome.ts macOS traffic-light cluster (11px + 58px + 11px) so icons centre at x=40. */
export const GLOBAL_NAV_COLLAPSED_WIDTH = 80
export const GLOBAL_NAV_COLLAPSE_SNAP_PX = 160
export const GLOBAL_NAV_EXPAND_SNAP_PX = 120
/** Over-drag past the maximum gives this much resistance before it springs back. */
export const GLOBAL_NAV_RUBBER_MAX_PX = 16
/** The over-drag distance over which the rubber band approaches its maximum. */
export const GLOBAL_NAV_RUBBER_SLACK_PX = 40
/** Motion budget for a full 80↔200 snap, scaled by the distance actually travelled. */
export const GLOBAL_NAV_EXPAND_MS = 240
export const GLOBAL_NAV_COLLAPSE_MS = 150
/** Brain (Pro Mode): the sidebar grows wider and folds 15% narrower than the community's. */
export const BRAIN_NAV_MAX_WIDTH = 320
export const BRAIN_NAV_COLLAPSED_WIDTH = 68

export const globalNavMaxWidth = (): number => ($proMode.get() ? BRAIN_NAV_MAX_WIDTH : GLOBAL_NAV_MAX_WIDTH)

export const globalNavCollapsedWidth = (): number =>
  $proMode.get() ? BRAIN_NAV_COLLAPSED_WIDTH : GLOBAL_NAV_COLLAPSED_WIDTH

/** How far along the collapsed→expanded width range a pixel width sits, clamped to [0, 1]. */
export function globalNavProgress(width: number): number {
  if (!Number.isFinite(width)) {
    return 0
  }

  const collapsed = globalNavCollapsedWidth()

  return Math.min(1, Math.max(0, (width - collapsed) / (GLOBAL_NAV_MIN_WIDTH - collapsed)))
}

/**
 * Resists a drag past the maximum so the edge still moves while the sidebar refuses to grow:
 * the over-drag folds into an asymptote that never exceeds the rubber allowance.
 */
export function globalNavRubberWidth(width: number): number {
  const max = globalNavMaxWidth()

  if (!Number.isFinite(width) || width <= max) {
    return width
  }

  const over = width - max

  return max + GLOBAL_NAV_RUBBER_MAX_PX * (1 - Math.exp(-over / GLOBAL_NAV_RUBBER_SLACK_PX))
}

/** Width of a live drag: the raw pointer delta, rubber-banded past the max, never narrower than collapsed. */
export function clampGlobalNavDragWidth(width: number): number {
  if (!Number.isFinite(width)) {
    return globalNavCollapsedWidth()
  }

  return Math.max(globalNavCollapsedWidth(), globalNavRubberWidth(width))
}

export function clampGlobalNavWidth(width: number): number {
  if (!Number.isFinite(width)) {
    return GLOBAL_NAV_DEFAULT_WIDTH
  }

  return Math.round(Math.min(globalNavMaxWidth(), Math.max(GLOBAL_NAV_MIN_WIDTH, width)))
}

/** A snap's duration: base expand/collapse timing, scaled 0.6×–1.2× by the distance travelled. */
export function globalNavSnapDuration(from: number, to: number, collapsing: boolean): number {
  const base = collapsing ? GLOBAL_NAV_COLLAPSE_MS : GLOBAL_NAV_EXPAND_MS
  const full = GLOBAL_NAV_MIN_WIDTH - globalNavCollapsedWidth()
  const scale = Math.min(1.2, Math.max(0.6, Math.abs(to - from) / full))

  return base * scale
}

/** Remembered expanded width (200–240px; 200–320px under Pro Mode), persisted across sessions. */
export const $globalNavWidth = persistentAtom<number>(
  'hermes.desktop.globalNavWidth.v1',
  GLOBAL_NAV_DEFAULT_WIDTH,
  Codecs.json<number>(value => (typeof value === 'number' ? clampGlobalNavWidth(value) : GLOBAL_NAV_DEFAULT_WIDTH))
)

/** Whether the global nav sidebar is collapsed to the icon strip. */
export const $globalNavCollapsed = persistentAtom<boolean>('hermes.desktop.globalNavCollapsed.v1', false, Codecs.bool)

/** Brain (Pro Mode): the whole sidebar put away, to the last icon. Apart from `$globalNavCollapsed`, so it comes back
 *  as wide, or as folded, as it was. */
export const $globalNavHidden = persistentAtom<boolean>('hermes.desktop.globalNavHidden.v1', false, Codecs.bool)

export function toggleGlobalNavHidden(): void {
  $globalNavHidden.set(!$globalNavHidden.get())
}

/** Live width during a pointer drag or a release snap, or null when idle. */
export const $globalNavDragWidth = atom<null | number>(null)

/** Effective painted width of the sidebar right now. */
export const $globalNavEffectiveWidth = computed(
  [$globalNavWidth, $globalNavCollapsed, $globalNavDragWidth, $proMode],
  (width, collapsed, dragWidth) => {
    // A drag width is already rubber-banded once in onMove: only bound it linearly here so the
    // under-drag snap and the over-drag asymptote both survive the round trip to the painted width.
    if (dragWidth !== null) {
      return Math.round(
        Math.min(globalNavMaxWidth() + GLOBAL_NAV_RUBBER_MAX_PX, Math.max(globalNavCollapsedWidth(), dragWidth))
      )
    }

    return collapsed ? globalNavCollapsedWidth() : clampGlobalNavWidth(width)
  }
)

/** Shared open trigger for the sidebar's 240px Settings popover menu (HADESK-265 §5). */
export const $globalSettingsMenuOpen = atom(false)

export function setGlobalNavWidth(width: number): void {
  $globalNavWidth.set(clampGlobalNavWidth(width))
}

export function setGlobalNavCollapsed(collapsed: boolean): void {
  $globalNavCollapsed.set(collapsed)
}

export function toggleGlobalNavCollapsed(): void {
  $globalNavCollapsed.set(!$globalNavCollapsed.get())
}

export function openGlobalSettingsMenu(): void {
  $globalSettingsMenuOpen.set(true)
}
