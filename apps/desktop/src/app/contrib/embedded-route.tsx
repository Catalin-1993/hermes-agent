/**
 * A page route drawn INSIDE another page — a plugin page that gathers other pages as its own tabs
 * (Studio). The embedded page is the same view its route draws (built-in, or its `ROUTES_AREA`
 * contribution), with one difference: its own header controls stay inline at its top instead of
 * projecting into the host page's header, so the host's tabs keep the header and a page kept alive
 * behind another tab never adds controls to it.
 */

import type { ReactNode } from 'react'

import { hasRoutePage, RouteTilePane } from '@/app/chat/route-tile'
import { useContributions } from '@/contrib/react/use-contributions'

import { ROUTES_AREA } from '../routes'

import { WorkspacePageHeaderHostContext } from './workspace-page-header'

/** True while `path` has a page to draw — false when its plugin is off or not installed. */
export function useRoutePageAvailable(path: string): boolean {
  return hasRoutePage(path, useContributions(ROUTES_AREA))
}

/** The page at `path`, drawn in place; `fallback` while no page is registered there. */
export function EmbeddedRoute({ fallback = null, path }: { fallback?: ReactNode; path: string }) {
  if (!useRoutePageAvailable(path)) {
    return <>{fallback}</>
  }

  return (
    <WorkspacePageHeaderHostContext.Provider value={false}>
      <RouteTilePane path={path} />
    </WorkspacePageHeaderHostContext.Provider>
  )
}
