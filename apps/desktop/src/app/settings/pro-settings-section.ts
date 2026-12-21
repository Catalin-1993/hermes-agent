/**
 * Brain (Pro Mode): the Settings home is Settings' one menu, so it also lists the pages the community keeps on each
 * agent's own page and Brain keeps for every agent: chat, safety, browser, memory and the rest.
 */

import { useI18n } from '@/i18n'
import { MessageCircle, Network, ShieldLock, Wrench } from '@/lib/icons'
import { useProMode } from '@/store/pro-mode'

import { SECTIONS } from './constants'
import type { HomeSection } from './settings-home'
import { useWebAccessAvailable } from './web-access-settings'

const CONFIG_SECTIONS = ['chat', 'workspace', 'safety', 'browser', 'memory', 'voice'] as const

export function useProSettingsSection(openTab: (tab: string) => void): HomeSection[] {
  const { t } = useI18n()
  const pro = useProMode()
  const webAccess = useWebAccessAvailable()
  const copy = t.pro.settings
  const nav = t.settings.nav

  if (!pro) {
    return []
  }

  const row = (id: string, label: string, description: string, icon: HomeSection['rows'][number]['icon']) => ({
    description,
    icon,
    id,
    label,
    onSelect: () => openTab(id)
  })

  return [
    {
      description: copy.description,
      id: 'pro',
      rows: [
        ...SECTIONS.flatMap(section => {
          const id = CONFIG_SECTIONS.find(known => known === section.id)
          const label = t.settings.sections[section.id] ?? section.label

          return id ? [row(`config:${id}`, label, copy.rows[id], section.icon)] : []
        }),
        row('vault', nav.vault, copy.rows.vault, ShieldLock),
        row('messaging', nav.messaging, copy.rows.messaging, MessageCircle),
        row('keys', nav.apiKeys, copy.rows.keys, Wrench),
        ...(webAccess ? [row('web-access', t.settings.gateway.webAccess.title, copy.rows.webAccess, Network)] : [])
      ],
      title: copy.title
    }
  ]
}
