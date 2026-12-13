import { useEffect, useState } from 'react'

/**
 * All shown as the agent's memory (its graph and the memory at a glance) instead of the items: Graph view, in the
 * View menu. It is a look on request, held by one Library view alone (the page and a split tile never flip each
 * other) and never remembered: the Library always opens on its items. It belongs to All's root, so leaving it for
 * a section, a folder, a saved search or an opened item shows the items again.
 */
export function useMemoryView(atAllRoot: boolean, openRoot: () => void) {
  const [on, setOn] = useState(false)
  // Opened from another section: asked for now, shown once the Library has arrived at All's root.
  const [wanted, setWanted] = useState(false)

  useEffect(() => {
    if (on && !atAllRoot) {
      setOn(false)
    }
  }, [atAllRoot, on])

  useEffect(() => {
    if (wanted && atAllRoot) {
      setOn(true)
      setWanted(false)
    }
  }, [atAllRoot, wanted])

  return {
    close: () => {
      setOn(false)
      setWanted(false)
    },
    open: () => {
      openRoot()
      setWanted(true)
    },
    showing: on && atAllRoot
  }
}
