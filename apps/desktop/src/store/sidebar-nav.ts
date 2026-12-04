import type { Contribution } from '@/contrib/types'
import { Codecs, persistentAtom } from '@/lib/persisted'

// Sidebar-nav preferences — the `sidebarNav.prefs` registry area. A plugin
// (the sidebar manager) hides nav rows or re-orders them by CONTRIBUTING a
// preference; core still owns rendering and merges every contribution at
// render, so a preference only ever moves or drops a row that would otherwise
// render, and an id naming a row that does not exist is inert.
//
// Why a contribution and not a persisted `host.sidebar.hide()` store: the
// `host` singleton cannot tell which plugin wrote a preference, so a persisted
// write would outlive the plugin that made it (a hidden row with nothing left
// to restore it) and two plugins would overwrite each other's order. A
// contribution is attributed, merged with a stated rule, and dropped by the
// loader's per-plugin disposer on disable/reload — the rows come back on their
// own. The USER's choices persist in the plugin's own `ctx.storage`; the plugin
// re-contributes them on register.

export const SIDEBAR_NAV_PREFS_AREA = 'sidebarNav.prefs'

/** Payload (`data`) of a `sidebarNav.prefs` contribution. Ids are the nav rows'
 *  own ids: the core rows `'new-session' | 'capabilities' | 'messaging' |
 *  'artifacts' | 'cron'` (see `SidebarNavId`) or a `sidebar.nav` contribution's
 *  REGISTERED id — `ctx.register` namespaces it to `${pluginId}:${id}`. */
export interface SidebarNavPrefsContribution {
  /** Rows to drop. Merged as the UNION across contributions; `capabilities`
   *  (the row that hosts the Plugins tab) is never dropped. */
  hide?: string[]
  /** Rows to place first, in this order. Contributions apply in the registry's
   *  area order (lowest `Contribution.order`, then registration); the first
   *  order wins, later ones place only ids not yet placed. */
  order?: string[]
}

/** Rows a preference may move but never hide: `capabilities` hosts the Plugins
 *  tab, the user's only path to a plugin's own off-switch. */
const NEVER_HIDDEN: ReadonlySet<string> = new Set(['capabilities'])

const cleanIds = (ids: unknown): string[] =>
  Array.isArray(ids) ? ids.filter((id): id is string => typeof id === 'string' && id.trim() !== '') : []

/** Put each contributed row that `replaces` a core row in that row's place (the
 *  first contribution naming it wins); every other contributed row follows the
 *  core rows. A `replaces` naming no core row is inert. Pure, for the same
 *  reason as `applySidebarNavPrefs`: the plugin that stands in for a core page
 *  keeps its spot, and disabling it brings the core row straight back. */
export function placeReplacingNavRows<T extends { id: string; replaces?: string }>(
  core: readonly T[],
  contributed: readonly T[]
): T[] {
  const coreIds = new Set(core.map(row => row.id))
  const byReplaced = new Map<string, T>()

  for (const row of contributed) {
    if (row.replaces && coreIds.has(row.replaces) && !byReplaced.has(row.replaces)) {
      byReplaced.set(row.replaces, row)
    }
  }

  const placed = new Set(byReplaced.values())

  return [...core.map(row => byReplaced.get(row.id) ?? row), ...contributed.filter(row => !placed.has(row))]
}

/** Apply every `sidebarNav.prefs` contribution to the nav rows, in the order
 *  given (the caller passes `registry.getArea`, so lowest `order` first, then
 *  registration). Pure so the arbitration is testable without a DOM:
 *  hidden = union of every `hide` minus `NEVER_HIDDEN` (hide beats order);
 *  `order` = first contribution first, later contributions place only ids not
 *  yet placed; rows no order names keep their default relative order after
 *  the named ones; unknown ids are inert. */
export function applySidebarNavPrefs<T extends { id: string }>(
  items: readonly T[],
  contributions: readonly Contribution[]
): T[] {
  const hidden = new Set<string>()
  const order: string[] = []

  for (const c of contributions) {
    const prefs = c.data as SidebarNavPrefsContribution | undefined

    cleanIds(prefs?.hide).forEach(id => {
      if (!NEVER_HIDDEN.has(id)) {
        hidden.add(id)
      }
    })
    order.push(...cleanIds(prefs?.order))
  }

  const byId = new Map(items.map(item => [item.id, item]))
  const placed = new Set<string>()
  const ordered: T[] = []

  for (const id of order) {
    const item = byId.get(id)

    if (item && !hidden.has(id) && !placed.has(id)) {
      ordered.push(item)
      placed.add(id)
    }
  }

  for (const item of items) {
    if (!hidden.has(item.id) && !placed.has(item.id)) {
      ordered.push(item)
    }
  }

  return ordered
}

// ── The user's own pins ────────────────────────────────────────────────────
// The sidebar's Edit menu decides which destinations sit in the main list (pinned) and which rest
// under More. Absent = the row's own default (its `group`). Nothing is ever hidden outright: an
// unpinned row is one click away under More.

/** The row the sidebar cannot do without: it stays pinned whatever the preference says. */
const ALWAYS_PINNED = 'new-session'

export const $sidebarNavPins = persistentAtom<Record<string, boolean>>(
  'hermes.desktop.sidebar-nav-pins.v1',
  {},
  Codecs.json(value =>
    value && typeof value === 'object' && !Array.isArray(value)
      ? Object.fromEntries(
          Object.entries(value).filter((entry): entry is [string, boolean] => typeof entry[1] === 'boolean')
        )
      : {}
  )
)

export function setSidebarNavPinned(id: string, pinned: boolean): void {
  $sidebarNavPins.set({ ...$sidebarNavPins.get(), [id]: pinned })
}

/** Move each row to the main list or under More as the user chose; rows they never touched keep their own group. */
export function applySidebarNavPins<T extends { group?: 'more'; id: string }>(
  items: readonly T[],
  pins: Readonly<Record<string, boolean>>
): T[] {
  return items.map(item => {
    const pinned = item.id === ALWAYS_PINNED ? true : (pins[item.id] ?? item.group !== 'more')

    return pinned === (item.group !== 'more') ? item : { ...item, group: pinned ? undefined : 'more' }
  })
}

export const isSidebarNavLocked = (id: string): boolean => id === ALWAYS_PINNED
