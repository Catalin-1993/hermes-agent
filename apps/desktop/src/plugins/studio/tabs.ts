/**
 * Studio's places, as two tables. The TABS are its own levels: Home (the project's dashboard) and the three steps
 * from an idea to a result. The TOOLS are the pages it gathers — each plugin's whole page. A step whose zone Studio
 * draws itself (`zone`) keeps its tool for the full page, opened from inside the zone; a step without one draws its
 * tool's page as the tab, and that tool opens there. A tool with no step (Workflows, the Library) opens over the
 * place the owner is on, from where it is offered: the Work zone's automations, the dashboard's Library.
 *
 * Everything else — which sidebar rows Studio hides, where a gathered page's own address leads, which tab and
 * tool a Studio address opens — is read from these tables.
 */

export const STUDIO_ROUTE = '/studio'

export type StudioTabId = 'home' | 'idea' | 'results' | 'work'

export type ToolId = 'data' | 'kanban' | 'library' | 'whiteboard' | 'workflows'

export interface StudioTool {
  icon: string
  id: ToolId
  /** The plugin that owns the page; its own sidebar row is hidden while Studio is on. */
  plugin?: string
  route: string
  /** The step tab that draws this page itself, while that step has no zone of its own. */
  tab?: StudioTabId
}

export interface StudioTab {
  /** Drawn as its icon alone (its name stays its accessible label and tooltip). */
  compact?: boolean
  icon: string
  id: StudioTabId
  /** The plugin page behind the step. */
  tool?: ToolId
  /** Studio draws the step's zone itself; its tool opens over it, in full, on demand. */
  zone?: boolean
}

export const TOOLS: readonly StudioTool[] = [
  { icon: 'lightbulb-sparkle', id: 'whiteboard', plugin: 'whiteboard', route: '/whiteboard', tab: 'idea' },
  { icon: 'project', id: 'kanban', plugin: 'kanban', route: '/kanban' },
  // The automations live in the Work zone; their editor opens over it.
  { icon: 'type-hierarchy-sub', id: 'workflows', plugin: 'workflows', route: '/workflows' },
  { icon: 'graph', id: 'data', plugin: 'data', route: '/data', tab: 'results' },
  // The Library keeps its own sidebar row: it is the owner's whole library, not only Studio's.
  { icon: 'library', id: 'library', route: '/artifacts' }
]

export const TABS: readonly StudioTab[] = [
  // The house reads without a word, and leaves the header's room to the three named steps.
  { compact: true, icon: 'home', id: 'home' },
  { icon: 'lightbulb-sparkle', id: 'idea', tool: 'whiteboard' },
  { icon: 'project', id: 'work', tool: 'kanban', zone: true },
  { icon: 'graph', id: 'results', tool: 'data' }
]

/** Places an earlier Studio had, and the place that holds them now: its automations are the Work zone's panel. */
const LEGACY_TABS: Readonly<Record<string, StudioTabId>> = { automations: 'work' }

/** The three steps from an idea to a result, in order. */
export const STEPS: readonly StudioTab[] = TABS.filter(tab => tab.tool)

export const DEFAULT_TAB: StudioTabId = 'home'

const TOOL_BY_ID = new Map(TOOLS.map(tool => [tool.id, tool]))
// Only the plugins' pages: the Library's own address keeps opening the Library page.
const TOOL_BY_ROUTE = new Map(TOOLS.filter(tool => tool.plugin).map(tool => [tool.route, tool]))
const TAB_IDS = new Set<string>(TABS.map(tab => tab.id))

export function toolOf(id: ToolId): StudioTool {
  return TOOL_BY_ID.get(id)!
}

/** Sidebar rows Studio stands in for (`<plugin>:nav`, the id each plugin registers its row under). */
export const HIDDEN_NAV: readonly string[] = TOOLS.filter(tool => tool.plugin).map(tool => `${tool.plugin}:nav`)

/** The app's address for a tab, with a tool open over it or not. */
export function studioHref(tab: StudioTabId, tool: null | ToolId = null): string {
  const query = new URLSearchParams()

  if (tab !== DEFAULT_TAB) {
    query.set('tab', tab)
  }

  if (tool) {
    query.set('tool', tool)
  }

  const search = query.toString()

  return search ? `${STUDIO_ROUTE}?${search}` : STUDIO_ROUTE
}

/** The address of a tab alone. */
export const tabHref = (id: StudioTabId): string => studioHref(id)

/** The Work zone with its automations open beside the board. */
export const automationsHref = (): string => `${studioHref('work')}&panel=automations`

/** Where opening a tool leads: the tab that draws it, or the tool over the tab the owner is on. */
export function toolHref(id: ToolId, from: StudioTabId): string {
  const tab = toolOf(id).tab

  return tab ? studioHref(tab) : studioHref(from, id)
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
  const asked = query.get('tab') ?? ''
  const tab = LEGACY_TABS[asked] ?? asked

  return path === STUDIO_ROUTE && TAB_IDS.has(tab) ? (tab as StudioTabId) : DEFAULT_TAB
}

/** Whether a Studio address asks for the automations beside the board — its own, or an earlier Automations tab's. */
export function automationsFromHash(hash: string): boolean {
  const { path, query } = readHash(hash)

  return path === STUDIO_ROUTE && (query.get('panel') === 'automations' || query.get('tab') === 'automations')
}

/** The tool a Studio address opens over its tab; null for none, an unknown one, or one its tab draws. */
export function toolFromHash(hash: string): null | ToolId {
  const { path, query } = readHash(hash)
  const tool = TOOL_BY_ID.get((query.get('tool') ?? '') as ToolId)

  return path === STUDIO_ROUTE && tool && !tool.tab ? tool.id : null
}

/** Where an address for a page Studio gathers goes instead: into Studio, on the owner's current tab `from`.
 *  Null for any other address. A gathered page that sends the owner to another (Data's "Pin to board" opens the
 *  Whiteboard) therefore keeps them in Studio. */
export function studioRedirect(hash: string, from: StudioTabId = DEFAULT_TAB): null | string {
  const tool = TOOL_BY_ROUTE.get(readHash(hash).path)

  return tool ? toolHref(tool.id, from) : null
}
