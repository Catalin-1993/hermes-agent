import { atom } from 'nanostores'

/** What the graph shows of the memory: set by the tools around it, read by the canvas. */
export interface GraphView {
  /** One group alone, the rest stepped back. */
  group: null | number
  /** Kinds of link left out. */
  hiddenKinds: readonly string[]
  labels: boolean
  /** One record with only what it is linked to. */
  around: null | { id: string; label: string }
}

const WHOLE: GraphView = { around: null, group: null, hiddenKinds: [], labels: true }

export const $graphView = atom<GraphView>(WHOLE)

export const setGraphView = (patch: Partial<GraphView>) => $graphView.set({ ...$graphView.get(), ...patch })

/** Another kind of memory has other groups and links; whether names show is the owner's taste and stays. */
export const resetGraphView = () => $graphView.set({ ...WHOLE, labels: $graphView.get().labels })

export function toggleLinkKind(kind: string) {
  const { hiddenKinds } = $graphView.get()

  setGraphView({
    hiddenKinds: hiddenKinds.includes(kind) ? hiddenKinds.filter(k => k !== kind) : [...hiddenKinds, kind]
  })
}
