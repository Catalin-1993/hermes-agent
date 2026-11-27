import { createContext, type ReactNode, useContext } from 'react'

/**
 * Brain: true inside a pane whose `titlebarContent` the zone is drawing in its titlebar band (the zone sits on the
 * window's top edge, its tabs if any on the row below). The pane then leaves that content out of its own body; anywhere
 * else — below another zone, too narrow, minimized, kept alive in a slot — it is false and the pane keeps it.
 */
export const PaneTitlebarContentContext = createContext(false)

export const usePaneTitlebarContentShown = () => useContext(PaneTitlebarContentContext)

interface TitlebarBandInput {
  activeHosted: boolean
  headerVisible: boolean
  measuredBelowControls: boolean
  minimized: boolean
  tabsBelowControls: boolean
  topEdge: boolean
  verticalCollapse: boolean
}

/** Whether the active pane's heading goes in the band: the zone is on the top edge with no strip in the band, not
 *  collapsed, and the band is measured and wide enough (both read as `measuredBelowControls`). A pane hosted in a
 *  keep-alive slot does not hear whether it is shown there, so it keeps its heading in its body. */
const titlebarBandShown = (input: TitlebarBandInput) =>
  input.topEdge &&
  (!input.headerVisible || input.tabsBelowControls) &&
  !input.verticalCollapse &&
  !input.minimized &&
  !input.measuredBelowControls &&
  !input.activeHosted

/** The active pane's heading when it goes in the band, else undefined (the pane keeps it in its body). */
export const titlebarBandHeading = (content: (() => ReactNode) | undefined, input: TitlebarBandInput) =>
  content && titlebarBandShown(input) ? content : undefined

/** The heading in the band row (a strip below it keeps its own row), between the window's two control clusters. Only
 *  the heading itself takes clicks (it marks itself no-drag); the band around it still moves the window. */
export function TitlebarBand({ content, height }: { content?: () => ReactNode; height: number }) {
  if (!content) {
    return null
  }

  return (
    <div
      className="pointer-events-none absolute top-0 flex items-center justify-center overflow-hidden px-0.5"
      data-panel-titlebar-content=""
      style={{ height, left: 'var(--panel-titlebar-left, 0px)', right: 'var(--panel-titlebar-right, 0px)' }}
    >
      {content()}
    </div>
  )
}
