import { useStore } from '@nanostores/react'
import { atom } from 'nanostores'
import { useEffect } from 'react'

import {
  ATLAS_MODES,
  type AtlasLink,
  type AtlasMode,
  type AtlasNode,
  fetchAtlasGraph,
  fetchAtlasOverview
} from '@/app/library/home/atlas-data'
import { $activeGatewayProfile } from '@/store/profile'
import { $gatewayState } from '@/store/session'

/** One kind of memory as the empty chat draws it: its strongest records and the links among them. */
export interface MemoryCluster {
  links: AtlasLink[]
  mode: AtlasMode
  nodes: AtlasNode[]
  /** The next strongest records after `nodes`: they live on the brain's own glints, in this kind's region. */
  reserve: AtlasNode[]
  /** Every record of this kind, not only the ones drawn. */
  total: number
}

interface IntroMemorySnapshot {
  at: number
  clusters: MemoryCluster[]
  profile: string
}

/** How many records each kind shows around the figure: enough to read as a cluster, few enough to stay light. */
export const CLUSTER_SIZE = 26
/** How many more each kind keeps for the brain's glints. */
export const RESERVE_SIZE = 14

// A new chat opens often; the memory changes slowly. One read per profile serves the splash for a while.
const FRESH_MS = 120_000

/** The last read of the active profile's memory, for the splash. Read-only; the Library owns the full view. */
export const $introMemory = atom<IntroMemorySnapshot | null>(null)

let inflight: { profile: string; promise: Promise<void> } | null = null

function strongest(nodes: AtlasNode[], links: AtlasLink[]): Pick<MemoryCluster, 'links' | 'nodes' | 'reserve'> {
  const ranked = [...nodes].sort((a, b) => b.weight - a.weight)
  const picked = ranked.slice(0, CLUSTER_SIZE)
  const ids = new Set(picked.map(node => node.id))

  return {
    links: links.filter(link => ids.has(link.source) && ids.has(link.target)),
    nodes: picked,
    reserve: ranked.slice(CLUSTER_SIZE, CLUSTER_SIZE + RESERVE_SIZE)
  }
}

async function readIntroMemory(profile: string): Promise<void> {
  const overview = await fetchAtlasOverview()

  // A resting or absent memory stays as it is: the splash never wakes the daemon behind the user's back.
  if (overview.state !== 'ready' || !overview.overview) {
    $introMemory.set({ at: Date.now(), clusters: [], profile })

    return
  }

  const { counts } = overview.overview

  const graphs = await Promise.all(ATLAS_MODES.map(mode => fetchAtlasGraph(mode).catch(() => null)))

  const clusters = ATLAS_MODES.flatMap((mode, index): MemoryCluster[] => {
    const graph = graphs[index]

    if (graph?.state !== 'ready' || !graph.nodes?.length) {
      return []
    }

    const total = mode === 'entities' ? counts.entities : counts[mode]

    return [{ mode, total: Math.max(total, graph.nodes.length), ...strongest(graph.nodes, graph.links ?? []) }]
  })

  if ($activeGatewayProfile.get() === profile) {
    $introMemory.set({ at: Date.now(), clusters, profile })
  }
}

/** The active profile's memory clusters for the splash, read once the backend is connected. */
export function useIntroMemory(): MemoryCluster[] {
  const snapshot = useStore($introMemory)
  const profile = useStore($activeGatewayProfile)
  const connected = useStore($gatewayState) === 'open'

  useEffect(() => {
    const current = $introMemory.get()

    if (!connected || (current?.profile === profile && Date.now() - current.at < FRESH_MS)) {
      return
    }

    if (inflight?.profile === profile) {
      return
    }

    const promise = readIntroMemory(profile)
      .catch(() => undefined)
      .finally(() => {
        if (inflight?.promise === promise) {
          inflight = null
        }
      })

    inflight = { profile, promise }
  }, [connected, profile])

  return snapshot?.profile === profile ? snapshot.clusters : []
}
