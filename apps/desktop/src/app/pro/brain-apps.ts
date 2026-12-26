/**
 * Brain (Pro Mode): which plugin pages are apps. The left menu keeps New chat, Automations, Library and Inbox; a page
 * that stands in for one of those takes its row, and every other installed page is an app: in the Apps menu, or a row
 * of its own when that is switched off (store/brain-apps.ts).
 */

import { useContributions } from '@/contrib/react/use-contributions'
import { applySidebarNavPrefs, SIDEBAR_NAV_PREFS_AREA } from '@/store/sidebar-nav'

import { useSimplifiedPluginPages } from '../chat/sidebar/use-simplified-plugin-pages'

/** The core rows a plugin page may stand in for and stay in the left menu. */
const MENU_ROWS: ReadonlySet<string> = new Set(['artifacts', 'cron'])

export type PluginPage = ReturnType<typeof useSimplifiedPluginPages>[number]

/** The pages that take a core row's place (the first one to ask for it), and the apps: all the others. */
export function splitPluginPages<T extends { replaces?: string }>(pages: readonly T[]) {
  const standIns = new Map<string, T>()

  for (const page of pages) {
    if (page.replaces && MENU_ROWS.has(page.replaces) && !standIns.has(page.replaces)) {
      standIns.set(page.replaces, page)
    }
  }

  const placed = new Set(standIns.values())

  return { apps: pages.filter(page => !placed.has(page)), standIns }
}

/** The left menu's plugin pages. The community's has a row for each; in Pro Mode the stand-ins take their core rows, and
 *  the apps have rows only while the Apps menu does not hold them. */
export function railPluginPages<T extends { replaces?: string }>(
  pages: readonly T[],
  pro: boolean,
  appsInMenu: boolean
): { rows: readonly T[]; standIns: Map<string, T> } {
  if (!pro) {
    return { rows: pages, standIns: new Map() }
  }

  const { apps, standIns } = splitPluginPages(pages)

  return { rows: appsInMenu ? [] : apps, standIns }
}

/** Every installed app by name, without the ones a plugin gathers under a page of its own (`sidebarNav.prefs`). */
export function useBrainApps(): PluginPage[] {
  const pages = useSimplifiedPluginPages()
  const prefs = useContributions(SIDEBAR_NAV_PREFS_AREA)

  return applySidebarNavPrefs(splitPluginPages(pages).apps, prefs).toSorted((a, b) => a.label.localeCompare(b.label))
}

const plain = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLocaleLowerCase()

export function matchApps<T extends { label: string }>(apps: readonly T[], query: string): T[] {
  const wanted = plain(query.trim())

  return apps.filter(app => plain(app.label).includes(wanted))
}

const TONES = 6

/** An app keeps its colour whatever else is installed: it comes from its own id. */
export function appTone(id: string): number {
  let hash = 0

  for (const letter of id) {
    hash = (hash * 31 + letter.charCodeAt(0)) >>> 0
  }

  return hash % TONES
}

type Box = Pick<DOMRect, 'left' | 'top' | 'width'>

const middle = (box: Box) => box.left + box.width / 2

/** Where an arrow leads from tile `from`: along the line, or to the nearest tile of the next row; -1 is up and out of
 *  the grid, and an arrow with nowhere to go stays. */
export function tileBeside(boxes: readonly Box[], from: number, key: string, rtl = false): number {
  if (key === 'ArrowLeft' || key === 'ArrowRight') {
    const step = (key === 'ArrowRight') === rtl ? -1 : 1

    return Math.min(boxes.length - 1, Math.max(0, from + step))
  }

  const down = key === 'ArrowDown'
  const here = boxes[from]
  const beyond = boxes.map((box, index) => ({ away: (box.top - here.top) * (down ? 1 : -1), box, index }))
  const ahead = beyond.filter(({ away }) => away > 1)

  if (ahead.length === 0) {
    return down ? from : -1
  }

  const row = Math.min(...ahead.map(({ away }) => away))
  const across = ({ box }: { box: Box }) => Math.abs(middle(box) - middle(here))

  return ahead.filter(({ away }) => away - row < 1).reduce((best, tile) => (across(tile) < across(best) ? tile : best))
    .index
}
