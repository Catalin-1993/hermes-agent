import { parsePath } from 'react-router'

import { $proMode } from '@/store/pro-mode'
import { $portalShell } from '@/store/shell-variant'

import { SETTINGS_ROUTE } from '../routes'

/** Agent pages share /settings but own their navigation (including the unsaved draft guard). */
export function globalSettingsPage(search: string) {
  const params = new URLSearchParams(search)

  if (params.get('agentProfile')) {
    return null
  }

  const tab = params.get('tab')

  return tab === null || tab === 'home' ? 'home' : 'detail'
}

/** Whether Back stays inside Settings. Brain's Settings has its own X, so there the window's Back and Forward walk
 *  through it as through any other page. */
export const settingsKeepBack = ({ pathname, search = '' }: { pathname?: string; search?: string }) =>
  pathname === SETTINGS_ROUTE && $portalShell.get() && !$proMode.get() && globalSettingsPage(search) !== null

/** Consume Back even on the home, where it must not fall through to the window's history. */
export function handleSettingsBack(
  navigate: (to: string, options: { replace: boolean }) => void,
  location = parsePath(window.location.hash.slice(1))
): boolean {
  if (!settingsKeepBack(location)) {
    return false
  }

  if (globalSettingsPage(location.search ?? '') === 'detail') {
    navigate(SETTINGS_ROUTE, { replace: true })
  }

  return true
}
