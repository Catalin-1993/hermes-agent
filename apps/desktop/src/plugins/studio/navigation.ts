/**
 * Which Studio tab is open, kept in step with the app's address. The address is the one source:
 * a tab click navigates (so Back returns to the previous tab and a palette entry can open a tab),
 * and `$studioTab` follows the address.
 */

import { atom, host, pluginSettingsHref } from '@hermes/plugin-sdk'

import { studioRedirect, type StudioTabId, tabFromHash, tabHref } from './tabs'

export const $studioTab = atom<StudioTabId>(tabFromHash(window.location.hash))

export function openTab(id: StudioTabId): void {
  host.navigate(tabHref(id))
}

export function openPluginSettings(plugin: string): void {
  host.navigate(pluginSettingsHref(plugin))
}

/** Follow the address: a page Studio gathers is opened as its Studio tab — replacing the entry,
 *  so Back does not land on the page that redirected — and a Studio address picks its tab. */
export function followAddress(): void {
  const to = studioRedirect(window.location.hash)

  if (to) {
    window.location.replace(`#${to}`)
    host.navigate(to)
  }

  // Set now, not on the hashchange the replace queues: the tab is right from the first frame.
  $studioTab.set(tabFromHash(to ? `#${to}` : window.location.hash))
}
