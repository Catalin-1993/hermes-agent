/**
 * Which Studio tab is open, and which tool over it, kept in step with the app's address. The address is the one
 * source: a click navigates (so Back returns to the previous place and a palette entry can open one), and
 * `$studioTab` / `$studioTool` follow the address.
 */

import { atom, host, pluginSettingsHref } from '@hermes/plugin-sdk'

import {
  automationsFromHash,
  automationsHref,
  studioHref,
  studioRedirect,
  type StudioTabId,
  tabFromHash,
  tabHref,
  toolFromHash,
  toolHref,
  type ToolId
} from './tabs'

export const $studioTab = atom<StudioTabId>(tabFromHash(window.location.hash))
export const $studioTool = atom<null | ToolId>(toolFromHash(window.location.hash))
/** The Work zone's automations panel is open. An address can open it; closing it is the zone's own. */
export const $automationsOpen = atom(automationsFromHash(window.location.hash))

export function openTab(id: StudioTabId): void {
  host.navigate(tabHref(id))
}

/** The Work zone, with its automations beside the board. */
export function openAutomations(): void {
  $automationsOpen.set(true)
  host.navigate(automationsHref())
}

/** A plugin's whole page: over the tab the owner is on, or as the step tab that draws it. */
export function openTool(id: ToolId): void {
  host.navigate(toolHref(id, $studioTab.get()))
}

/** Back from a tool to the tab under it. */
export function closeTool(): void {
  host.navigate(studioHref($studioTab.get()))
}

export function openPluginSettings(plugin: string): void {
  host.navigate(pluginSettingsHref(plugin))
}

/** Follow the address: a page Studio gathers opens inside Studio — replacing the entry, so Back does not land on
 *  the page that redirected — and a Studio address picks its tab and tool. */
export function followAddress(): void {
  const to = studioRedirect(window.location.hash, $studioTab.get())

  if (to) {
    window.location.replace(`#${to}`)
    host.navigate(to)
  }

  // Set now, not on the hashchange the replace queues: the place is right from the first frame.
  const hash = to ? `#${to}` : window.location.hash

  $studioTab.set(tabFromHash(hash))
  $studioTool.set(toolFromHash(hash))

  if (automationsFromHash(hash)) {
    $automationsOpen.set(true)
  }
}
