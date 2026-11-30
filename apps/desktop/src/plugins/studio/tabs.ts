/**
 * Studio's tabs, as one table: each tab names the page it gathers (its route) and the plugin that
 * owns that page. Everything else — which sidebar rows Studio hides, where a gathered page's own
 * route sends the owner, which tab a Studio address opens — is read from this table.
 */

export const STUDIO_ROUTE = '/studio'

export type StudioTabId = 'automations' | 'home' | 'idea' | 'library' | 'results' | 'work'

export interface StudioTab {
  /** Drawn as its icon alone (its name stays its accessible label and tooltip). */
  compact?: boolean
  icon: string
  id: StudioTabId
  /** The plugin that owns the page; its own sidebar row is hidden while Studio is on. */
  plugin?: string
  /** The page drawn in the tab. */
  route?: string
}

export const TABS: readonly StudioTab[] = [
  // The house reads without a word, and leaves the header's room to the five named steps.
  { compact: true, icon: 'home', id: 'home' },
  { icon: 'lightbulb-sparkle', id: 'idea', plugin: 'whiteboard', route: '/whiteboard' },
  { icon: 'project', id: 'work', plugin: 'kanban', route: '/kanban' },
  { icon: 'type-hierarchy-sub', id: 'automations', plugin: 'workflows', route: '/workflows' },
  { icon: 'graph', id: 'results', plugin: 'data', route: '/data' },
  // The Library keeps its own sidebar row: it is the owner's whole library, not only Studio's.
  { icon: 'library', id: 'library', route: '/artifacts' }
]

/** The four steps from an idea to a result, in order. */
export const STEPS: readonly StudioTab[] = TABS.filter(tab => tab.plugin)

export const DEFAULT_TAB: StudioTabId = 'home'

/** Sidebar rows Studio stands in for (`<plugin>:nav`, the id each plugin registers its row under). */
export const HIDDEN_NAV: readonly string[] = STEPS.map(tab => `${tab.plugin}:nav`)

const TAB_BY_ROUTE = new Map(STEPS.map(tab => [tab.route, tab.id]))
const TAB_IDS = new Set<string>(TABS.map(tab => tab.id))

/** The app's address for a tab. */
export function tabHref(id: StudioTabId): string {
  return id === DEFAULT_TAB ? STUDIO_ROUTE : `${STUDIO_ROUTE}?tab=${id}`
}

/** A hash route (`#/studio?tab=idea`) as its path and its query. */
function readHash(hash: string): { path: string; query: URLSearchParams } {
  const route = hash.replace(/^#/, '')
  const at = route.indexOf('?')

  return at < 0
    ? { path: route, query: new URLSearchParams() }
    : { path: route.slice(0, at), query: new URLSearchParams(route.slice(at + 1)) }
}

/** The tab a Studio address opens; the default tab for any other address or an unknown tab. */
export function tabFromHash(hash: string): StudioTabId {
  const { path, query } = readHash(hash)
  const tab = query.get('tab') ?? ''

  return path === STUDIO_ROUTE && TAB_IDS.has(tab) ? (tab as StudioTabId) : DEFAULT_TAB
}

/** Where an address for a page Studio gathers goes instead: its tab in Studio. Null for any other
 *  address. A gathered page that sends the owner to itself (Data's "Pin to board" opens the
 *  Whiteboard) therefore keeps them in Studio. */
export function studioRedirect(hash: string): null | string {
  const tab = TAB_BY_ROUTE.get(readHash(hash).path)

  return tab ? tabHref(tab) : null
}
