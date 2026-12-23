import { useStore } from '@nanostores/react'

import { Codicon } from '@/components/ui/codicon'
import { useContributions } from '@/contrib/react/use-contributions'
import { $interfaceMode, shownInMode } from '@/store/interface-mode'

import { SIDEBAR_NAV_AREA, type SidebarNavContribution } from '../../routes'

/** The rail's plugin destinations, in registry order. The rail applies `sidebarNav.prefs` over them
 *  together with its own movable destinations, as classic does over its nav rows. */
export function useSimplifiedPluginPages() {
  const contributions = useContributions(SIDEBAR_NAV_AREA)
  const mode = useStore($interfaceMode)

  return contributions.flatMap(contribution => {
    const data = contribution.data as Partial<SidebarNavContribution> | undefined

    if (!data?.path?.startsWith('/') || !data.label || !shownInMode(mode)(data)) {
      return []
    }

    const codicon = data.codicon || 'plug'

    return [
      {
        id: contribution.id,
        label: data.label,
        route: data.path,
        codicon,
        icon: (props: { className?: string }) => <Codicon name={codicon} {...props} />,
        /** The core destination this page stands in for (Automations replaces Routines), as in classic's sidebar. */
        replaces: data.replaces
      }
    ]
  })
}
