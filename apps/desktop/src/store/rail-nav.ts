import { Codecs, persistentAtom } from '@/lib/persisted'

/**
 * Brain's left menu, arranged by its owner (Pro Mode): the order of its destinations and the ones put away under More.
 * The menu never grows past `RAIL_NAV_LIMIT` rows: whatever comes after them stands at the top of More, so a new
 * plugin page is one click away without making the list longer. Nothing is ever hidden outright.
 */

/** Rows the menu shows before the rest go under More: enough for the everyday pages, with room left for the chats. */
export const RAIL_NAV_LIMIT = 8

/** The row the menu cannot do without: it moves, but never goes under More. */
export const RAIL_NAV_LOCKED = 'chat'

export interface RailNavPrefs {
  /** Ids put away under More. */
  more: readonly string[]
  /** Ids in their chosen order; a row not named here keeps its own place after the named ones. */
  order: readonly string[]
}

const NO_PREFS: RailNavPrefs = { more: [], order: [] }

const ids = (value: unknown): string[] =>
  Array.isArray(value) ? [...new Set(value.filter((id): id is string => typeof id === 'string' && id !== ''))] : []

export const $railNavPrefs = persistentAtom<RailNavPrefs>(
  'hermes.desktop.rail-nav.v1',
  NO_PREFS,
  Codecs.json(value => {
    const prefs = (value ?? {}) as Partial<Record<keyof RailNavPrefs, unknown>>

    return { more: ids(prefs.more), order: ids(prefs.order) }
  })
)

/** Core destinations that open the menu until its owner arranges it; a plugin page stands where the one it replaces would. */
const FIRST_ROWS: readonly string[] = [RAIL_NAV_LOCKED, 'cron', 'profiles', 'artifacts']

/** The menu's order before anyone arranges it: chat, automations, agents, library, then the rest as they come. */
export function defaultRailNavOrder<T extends { id: string; replaces?: string }>(items: readonly T[]): T[] {
  const rank = (item: T) => {
    const at = FIRST_ROWS.indexOf(item.replaces ?? item.id)

    return at < 0 ? FIRST_ROWS.length : at
  }

  return [...items].sort((a, b) => rank(a) - rank(b))
}

export interface RailNavRows<T> {
  more: T[]
  shown: T[]
}

/** The rows as the owner arranged them: what the menu lists, and what rests under More. */
export function arrangeRailNav<T extends { id: string }>(
  items: readonly T[],
  prefs: RailNavPrefs,
  limit = RAIL_NAV_LIMIT
): RailNavRows<T> {
  const byId = new Map(items.map(item => [item.id, item]))
  const named = new Set(prefs.order)

  const ordered = [...prefs.order.flatMap(id => byId.get(id) ?? []), ...items.filter(item => !named.has(item.id))]

  const away = new Set(prefs.more.filter(id => id !== RAIL_NAV_LOCKED))
  const listed = ordered.filter(item => !away.has(item.id))
  const shown = listed.slice(0, limit)
  const locked = listed.slice(limit).find(item => item.id === RAIL_NAV_LOCKED)

  // Dragged or pushed past the limit, the locked row keeps the last place in the list.
  if (locked) {
    shown.splice(limit - 1, 1, locked)
  }

  const inList = new Set(shown.map(item => item.id))

  return {
    more: [...listed.filter(item => !inList.has(item.id)), ...ordered.filter(item => away.has(item.id))],
    shown
  }
}

/** Keep an arrangement. A row that is not on screen right now (its plugin is off) keeps what was chosen for it. */
function save(shown: readonly string[], more: readonly string[]): void {
  const present = new Set([...shown, ...more])
  const prefs = $railNavPrefs.get()

  $railNavPrefs.set({
    more: [...more, ...prefs.more.filter(id => !present.has(id))],
    order: [...shown, ...more, ...prefs.order.filter(id => !present.has(id))]
  })
}

type Rows = RailNavRows<{ id: string }>

const idsOf = (rows: readonly { id: string }[]) => rows.map(row => row.id)

/** Put `id` where `target` stands in the list. */
export function moveRailNavRow(rows: Rows, id: string, target: string): void {
  const shown = idsOf(rows.shown)
  const from = shown.indexOf(id)
  const to = shown.indexOf(target)

  if (from < 0 || to < 0 || from === to) {
    return
  }

  shown.splice(from, 1)
  shown.splice(to, 0, id)
  save(shown, idsOf(rows.more))
}

/** Put `id` away, first under More. */
export function putRailNavRowAway(rows: Rows, id: string): void {
  if (id !== RAIL_NAV_LOCKED) {
    save(
      idsOf(rows.shown).filter(entry => entry !== id),
      [id, ...idsOf(rows.more).filter(entry => entry !== id)]
    )
  }
}

/** Bring `id` back as the last row of the list; a full list sends the row it replaces under More. */
export function bringRailNavRowBack(rows: Rows, id: string, limit = RAIL_NAV_LIMIT): void {
  const shown = idsOf(rows.shown)
  const kept = shown.length < limit ? shown : shown.filter(entry => entry !== leaving(shown))
  const left = shown.filter(entry => !kept.includes(entry))

  save([...kept, id], [...left, ...idsOf(rows.more).filter(entry => entry !== id)])
}

/** The row a full list gives up: its last one that may go. */
const leaving = (shown: readonly string[]) => shown.findLast(id => id !== RAIL_NAV_LOCKED)

export const resetRailNav = (): void => $railNavPrefs.set(NO_PREFS)
