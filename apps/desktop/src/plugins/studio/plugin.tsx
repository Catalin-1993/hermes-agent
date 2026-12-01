/**
 * Studio — one place from an idea to a result: the Whiteboard (Idea), the Kanban board (Work),
 * Workflows (Automations) and Data (Results) gathered as tabs of one page, with the Library beside
 * them. Studio rebuilds none of them: each tab draws that plugin's own page, and a plugin that is
 * off shows the way to its switch.
 *
 * While Studio is on it stands in for them in the sidebar — their own rows are hidden through
 * `sidebarNav.prefs`, and come back the moment Studio is turned off — and an address for one of
 * their pages (a palette entry, a link between them such as Data's "Pin to board") opens its tab.
 */

import {
  type HermesPlugin,
  PALETTE_AREA,
  type PaletteContribution,
  type RouteContribution,
  ROUTES_AREA,
  SIDEBAR_NAV_AREA,
  SIDEBAR_NAV_PREFS_AREA,
  type SidebarNavContribution,
  type SidebarNavPrefsContribution
} from '@hermes/plugin-sdk'

import { bindStudioApi } from './api'
import { copyFor, STUDIO_LOCALES } from './copy'
import { followAddress, openTab } from './navigation'
import { StudioPage } from './page'
import { bindProjectAnnouncer, bindProjectStorage } from './project'
import { HIDDEN_NAV, STUDIO_ROUTE } from './tabs'

const plugin: HermesPlugin = {
  id: 'studio',
  name: 'Studio',
  description:
    'One place from an idea to a result: the Whiteboard, the Kanban board, Workflows and Data as tabs of one page, with the Library beside them.',
  register(ctx) {
    ctx.i18n.register(STUDIO_LOCALES)
    ctx.onDispose(bindStudioApi(ctx.rest))
    ctx.onDispose(bindProjectStorage(ctx.storage))
    ctx.onDispose(bindProjectAnnouncer())

    ctx.registerMany([
      {
        id: 'page',
        area: ROUTES_AREA,
        data: { path: STUDIO_ROUTE } satisfies RouteContribution,
        render: () => <StudioPage />
      },
      {
        id: 'nav-prefs',
        area: SIDEBAR_NAV_PREFS_AREA,
        data: { hide: [...HIDDEN_NAV] } satisfies SidebarNavPrefsContribution
      }
    ])

    // The sidebar row and the palette entry read their label once, so they are registered again
    // when the app's language changes.
    const registerLabels = () => {
      const copy = copyFor(ctx.i18n.t('language'))

      return ctx.registerMany([
        {
          id: 'nav',
          area: SIDEBAR_NAV_AREA,
          order: 40,
          data: { codicon: 'sparkle', label: copy.nav, path: STUDIO_ROUTE } satisfies SidebarNavContribution
        },
        {
          id: 'open',
          area: PALETTE_AREA,
          data: {
            id: 'studio.open',
            label: copy.openCommand,
            keywords: ['studio', 'project', 'proiect', 'idea', 'idee', 'whiteboard', 'kanban', 'workflows', 'data'],
            run: () => openTab('home')
          } satisfies PaletteContribution
        }
      ])
    }

    let disposeLabels = registerLabels()
    ctx.i18n.onLocaleChange(() => {
      disposeLabels()
      disposeLabels = registerLabels()
    })

    ctx.addEventListener(window, 'hashchange', followAddress)
    followAddress()
  }
}

export default plugin
