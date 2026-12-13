/**
 * Brain (Pro Mode): the agent menu's destinations, one plain row each — the agents, the market, the connected apps and
 * the saved logins (which leave the top of the sidebar for here), then the gateways. Adding, importing and managing
 * agents live on the Agents page.
 */

import { useStore } from '@nanostores/react'
import type { ReactNode } from 'react'
import { useNavigate } from 'react-router'

import { useConnectionsCopy } from '@/app/capabilities/connectors/redesign/connections-copy'
import { Codicon } from '@/components/ui/codicon'
import { DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu'
import { PROFILE_IDENTITY_AREA } from '@/contrib/profile-identity'
import { useContributions } from '@/contrib/react/use-contributions'
import { useI18n } from '@/i18n'
import { $identityLinks } from '@/store/identity-links'
import { useProMode } from '@/store/pro-mode'
import { $activeGatewayProfile, normalizeProfileKey } from '@/store/profile'

import { CAPABILITIES_ROUTE, CONNECTIONS_ROUTE, PROFILES_ROUTE, SETTINGS_ROUTE } from '../../routes'

import { IdentityMenu } from './identity-menu'

/** The agent menu's rows below the profile list: Brain's in Pro Mode, otherwise the ones passed in. */
export function AccountMenuRows({ children }: { children: ReactNode }) {
  return useProMode() ? <BrainMenuRows /> : <>{children}</>
}

function BrainMenuRows() {
  const { t } = useI18n()
  const connections = useConnectionsCopy()
  const navigate = useNavigate()
  // Identity takes a row only once it holds something: a connected tool, or a link saved for this agent.
  const identityTools = useContributions(PROFILE_IDENTITY_AREA)
  const profile = normalizeProfileKey(useStore($activeGatewayProfile))
  const links = useStore($identityLinks)[profile]

  const rows = [
    { icon: 'robot', label: t.profiles.title, route: PROFILES_ROUTE },
    { icon: 'plug', label: 'Hermes Market', route: CAPABILITIES_ROUTE },
    { icon: 'symbol-misc', label: connections.page.title, route: CONNECTIONS_ROUTE },
    { icon: 'key', label: t.settings.nav.vault, route: `${SETTINGS_ROUTE}?tab=vault` }
  ]

  const gateways = {
    icon: 'server',
    label: t.profiles.connectGateway.replace(/…$/, ''),
    route: `${SETTINGS_ROUTE}?tab=gateway`
  }

  const row = ({ icon, label, route }: (typeof rows)[number]) => (
    <DropdownMenuItem key={route} onSelect={() => navigate(route)}>
      <Codicon aria-hidden="true" name={icon} size="0.875rem" />
      <span className="truncate">{label}</span>
    </DropdownMenuItem>
  )

  return (
    <>
      {rows.map(row)}
      {(identityTools.length > 0 || Boolean(links?.length)) && <IdentityMenu />}
      <DropdownMenuSeparator />
      {row(gateways)}
    </>
  )
}
