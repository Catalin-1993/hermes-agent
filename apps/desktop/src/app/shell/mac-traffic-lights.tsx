import type { CSSProperties, PointerEvent } from 'react'
import { createPortal } from 'react-dom'

import { MACOS_TRAFFIC_LIGHTS_HEIGHT } from './titlebar'

/** Between two native lights, in window points. */
const LIGHTS_GAP = 9

const LIGHT =
  'grid size-full place-items-center rounded-full p-0 text-[0.5rem] leading-none text-black/60 [-webkit-app-region:no-drag]'

// Same as the other titlebar tools: keep the drag region off the press, never preventDefault.
const stopTitlebarDrag = (event: PointerEvent<HTMLButtonElement>) => event.stopPropagation()

/**
 * macOS native fullscreen hides the traffic lights; the app keeps them on
 * screen in the same spot (`windowButtonPosition`). Red closes, yellow
 * minimizes (main leaves fullscreen first — macOS cannot minimize a
 * fullscreen window), green leaves fullscreen. Glyphs show on hover, as on
 * the native ones. Native sizes are window points, which the page's zoom does
 * not touch, so they are divided by it; Pro Mode's shared line wins over the
 * reported position, which is rounded to a whole point.
 *
 * Drawn last in the document: Electron reads `-webkit-app-region` in document order, so the rail's and the tab
 * strip's drag regions, which come after the shell, would otherwise lie over the lights and turn a press on them
 * into a window drag.
 */
export function MacTrafficLights({ position }: { position: { x: number; y: number } }) {
  const controls = window.hermesDesktop?.windowControls

  if (!controls) {
    return null
  }

  const zoom = window.hermesDesktop?.zoom?.factor?.() || 1
  const size = MACOS_TRAFFIC_LIGHTS_HEIGHT / zoom
  const middle = position.y / zoom + size / 2

  return createPortal(
    <div
      className="group/lights fixed z-80 grid [-webkit-app-region:no-drag]"
      data-slot="mac-traffic-lights"
      style={
        {
          columnGap: LIGHTS_GAP / zoom,
          gridTemplateColumns: `repeat(3, ${size}px)`,
          height: size,
          left: position.x / zoom,
          top: `calc(var(--brain-window-line, ${middle}px) - ${size / 2}px)`
        } satisfies CSSProperties
      }
    >
      <button
        aria-label="Close window"
        className={`${LIGHT} bg-[#ff5f57]`}
        onClick={() => controls.close()}
        onPointerDown={stopTitlebarDrag}
        type="button"
      >
        <span className="opacity-0 group-hover/lights:opacity-100">✕</span>
      </button>
      <button
        aria-label="Minimize window"
        className={`${LIGHT} bg-[#febc2e]`}
        onClick={() => controls.minimize()}
        onPointerDown={stopTitlebarDrag}
        type="button"
      >
        <span className="opacity-0 group-hover/lights:opacity-100">−</span>
      </button>
      <button
        aria-label="Exit full screen"
        className={`${LIGHT} bg-[#28c840]`}
        onClick={() => controls.exitFullscreen()}
        onPointerDown={stopTitlebarDrag}
        type="button"
      >
        <span className="opacity-0 group-hover/lights:opacity-100">⤡</span>
      </button>
    </div>,
    document.body
  )
}
