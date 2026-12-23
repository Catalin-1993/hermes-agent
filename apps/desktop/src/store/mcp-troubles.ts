import { atom, computed } from 'nanostores'

import { Codecs, persistentAtom } from '@/lib/persisted'

/**
 * The MCP servers that need the person (a sign-in, or a server that is not answering), one row each in Brain's bell
 * for as long as that lasts. Written by the background check (store/mcp-health.ts); without Pro Mode the check shows
 * a toast instead.
 */
export type McpTroubleStatus = 'error' | 'needs-auth'

export interface McpTrouble {
  at: number
  /** When the person put it away. It stays away a while, unless the server recovers and fails again. */
  clearedAt?: number
  name: string
  /** The connection and profile whose server it is: a same-named one elsewhere is another. */
  source: string
  status: McpTroubleStatus
}

const CLEARED_FOR_MS = 7 * 24 * 60 * 60 * 1000

const isTrouble = (value: unknown): value is McpTrouble =>
  Boolean(value) &&
  typeof value === 'object' &&
  typeof (value as McpTrouble).name === 'string' &&
  typeof (value as McpTrouble).source === 'string' &&
  typeof (value as McpTrouble).at === 'number' &&
  ['error', 'needs-auth'].includes((value as McpTrouble).status)

const $kept = persistentAtom<McpTrouble[]>(
  'hermes.desktop.mcp-troubles.v1',
  [],
  Codecs.json(value => (Array.isArray(value) ? value.filter(isTrouble) : []))
)

/** The source last read: only its rows are listed, because only its servers can be opened or disabled from here. */
const $source = atom<null | string>(null)

export const $mcpTroubles = computed([$kept, $source], (kept, source) =>
  kept.filter(trouble => trouble.source === source && !trouble.clearedAt)
)

/** The newest arrival, put away or not: clearing a row is not news. */
export const $mcpTroubleNews = computed([$kept, $source], (kept, source) =>
  String(Math.max(0, ...kept.filter(trouble => trouble.source === source).map(({ at }) => at)))
)

/** What one read of `source` found. A `null` status is not known yet (still connecting) and changes nothing; a server
 *  that is well, disabled or gone loses its row. */
export function setMcpTroubles(
  source: string,
  servers: ReadonlyMap<string, McpTroubleStatus | null>,
  now = Date.now()
): void {
  const kept = $kept.get()
  const next = kept.filter(trouble => trouble.source !== source)

  for (const [name, status] of servers) {
    const known = kept.find(trouble => trouble.source === source && trouble.name === name)

    const stands =
      known &&
      (status === null || status === known.status) &&
      !(known.clearedAt && now - known.clearedAt > CLEARED_FOR_MS)

    if (stands) {
      next.push(known)
    } else if (status) {
      next.push({ at: now, name, source, status })
    }
  }

  $kept.set(next)
  $source.set(source)
}

/** Another profile or machine is being opened: nothing of the last one is listed until this one was read. */
export function leaveMcpSource(): void {
  $source.set(null)
}

export function clearMcpTrouble({ name, source }: McpTrouble, now = Date.now()): void {
  $kept.set(
    $kept
      .get()
      .map(trouble => (trouble.source === source && trouble.name === name ? { ...trouble, clearedAt: now } : trouble))
  )
}

/** The server was disabled: nothing to remember. */
export function dropMcpTrouble(source: string, name: string): void {
  $kept.set($kept.get().filter(trouble => trouble.source !== source || trouble.name !== name))
}
