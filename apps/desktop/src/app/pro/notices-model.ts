/**
 * Brain (Pro Mode): what the bell's page says, before it is drawn. The agent writes its news about the installation
 * for a terminal and the feed keeps one entry per event; here the two become rows a person can read: one row per
 * thing, a short title, a sentence, and the technical text kept for Details.
 */

import type { FeedItem } from '@/store/notification-feed'
import type { StartupNotice } from '@/store/startup-notices'

export type PluginNoticeState = 'failed' | 'needsHermes' | 'needsReview' | 'updated'

/** What one line about plugins says (hermes_cli/plugins_cadence.py `_notice_lines`). */
interface PluginNotice {
  names: string[]
  state: PluginNoticeState
}

const PLUGIN_TROUBLE: readonly [RegExp, Exclude<PluginNoticeState, 'updated'>][] = [
  [/^Plugin update for (.+?) needs your review\b/, 'needsReview'],
  [/^Plugin update for (.+?) needs a newer Hermes\b/, 'needsHermes'],
  [/^Plugin update for (.+?) could not be applied\b/, 'failed']
]

const PLUGINS_UPDATED = /^Plugins updated automatically: (.+)$/

/** `hermes-genui` as a name: "Hermes genui". */
const pluginName = (id: string) => {
  const words = id.trim().replace(/[-_]+/g, ' ')

  return words.charAt(0).toUpperCase() + words.slice(1)
}

export function readPluginNotice(title: string): null | PluginNotice {
  const updated = PLUGINS_UPDATED.exec(title)

  if (updated) {
    // "name (from → to)", or the name alone.
    const names = updated[1].split(', ').map(part => pluginName(part.replace(/\s*\(.*$/, '')))

    return { names, state: 'updated' }
  }

  for (const [pattern, state] of PLUGIN_TROUBLE) {
    const name = pattern.exec(title)?.[1]

    if (name) {
      return { names: [pluginName(name)], state }
    }
  }

  return null
}

export interface NoticeEntry {
  /** Everything said about it, newest first: put away together. */
  notices: StartupNotice[]
  plugin: null | PluginNotice
}

/** One entry per thing: the newest word on a plugin leads, the older ones stay under it. */
export function groupStartupNotices(notices: readonly StartupNotice[]): NoticeEntry[] {
  const entries = new Map<string, NoticeEntry>()

  for (const notice of [...notices].sort((a, b) => b.at - a.at)) {
    const plugin = readPluginNotice(notice.title)
    const key = plugin && plugin.state !== 'updated' ? `plugin:${plugin.names[0]}` : notice.id
    const known = entries.get(key)

    if (known) {
      known.notices.push(notice)
    } else {
      entries.set(key, { notices: [notice], plugin })
    }
  }

  return [...entries.values()]
}

export const needsPerson = ({ notices: [lead] }: NoticeEntry) => lead.kind === 'warning' || lead.kind === 'error'

export interface FeedEntryGroup {
  /** Newest first. */
  items: FeedItem[]
  unread: number
}

const ASKS: ReadonlySet<FeedItem['kind']> = new Set(['approval', 'question'])

/** A chat waits on an answer until its row was opened, or the chat itself was looked at. */
export const feedAsks = (item: FeedItem) => ASKS.has(item.kind) && !item.read

/** The same thing again (a chat that answered twice, a job that ran five times) is one row with a count. */
export function groupFeed(items: readonly FeedItem[]): FeedEntryGroup[] {
  const groups = new Map<string, FeedEntryGroup>()

  for (const item of items) {
    const place =
      item.kind === 'scheduled' || item.target?.kind !== 'session' ? item.title : item.target.storedSessionId
    const key = JSON.stringify([item.kind, Boolean(item.failed), place])
    const known = groups.get(key)

    if (known) {
      known.items.push(item)
    } else {
      groups.set(key, { items: [item], unread: 0 })
    }
  }

  for (const group of groups.values()) {
    group.unread = group.items.filter(item => !item.read).length
  }

  return [...groups.values()]
}

/** The feed already lists this routine's run, whose session is named after it (cron/scheduler.py). */
export const feedHasRoutine = (items: readonly FeedItem[], jobId: string) =>
  items.some(({ target }) => target?.kind === 'session' && target.storedSessionId.startsWith(`cron_${jobId}_`))

/** The start of a written answer as one plain sentence: no headings, marks or links to read around. */
export function plainLine(text: string): string {
  return text
    .replace(/```[\s\S]*?(```|$)/g, ' ')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^\s*(#{1,6}|>|[-*+]|\d+\.)\s+/gm, '')
    .replace(/\*\*|__|`/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}
