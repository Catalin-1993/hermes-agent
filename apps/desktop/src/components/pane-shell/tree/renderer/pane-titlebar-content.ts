import { createContext, useContext } from 'react'

/**
 * Brain: true inside a pane whose `titlebarContent` the zone is drawing in its titlebar band (the zone sits on the
 * window's top edge, its tabs if any on the row below). The pane then leaves that content out of its own body; anywhere
 * else — below another zone, too narrow, minimized, kept alive in a slot — it is false and the pane keeps it.
 */
export const PaneTitlebarContentContext = createContext(false)

export const usePaneTitlebarContentShown = () => useContext(PaneTitlebarContentContext)
