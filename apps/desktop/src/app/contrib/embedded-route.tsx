/**
 * A page route drawn INSIDE another page — a plugin page that gathers other pages as its own tabs
 * (Studio). The embedded page is the same view its route draws (built-in, or its `ROUTES_AREA`
 * contribution), with one difference: its own header controls never reach the workspace header. They
 * stay inline at its top, or — while the host names a `headerArea` — project into that area, which the
 * host paints in its own header row (a `Slot`). The host names one only for the page in front, so a
 * page kept alive behind another tab never adds controls to it.
 */

import type { ReactNode } from 'react'

import { hasRoutePage, RouteTilePane } from '@/app/chat/route-tile'
import { useContributions } from '@/contrib/react/use-contributions'

import { ROUTES_AREA } from '../routes'

import { PageHeaderAreaContext, WorkspacePageHeaderHostContext } from './workspace-page-header'

/** True while `path` has a page to draw — false when its plugin is off or not installed. */
export function useRoutePageAvailable(path: string): boolean {
  return hasRoutePage(path, useContributions(ROUTES_AREA))
}

/** The page at `path`, drawn in place; `fallback` while no page is registered there. With `headerArea`, its
 *  header controls project into that area instead of standing inline at its top. */
export function EmbeddedRoute({
  fallback = null,
  headerArea,
  path
}: {
  fallback?: ReactNode
  headerArea?: string
  path: string
}) {
  if (!useRoutePageAvailable(path)) {
    return <>{fallback}</>
  }

  const page = (
    <WorkspacePageHeaderHostContext.Provider value={Boolean(headerArea)}>
      <RouteTilePane path={path} />
    </WorkspacePageHeaderHostContext.Provider>
  )

  return headerArea ? <PageHeaderAreaContext.Provider value={headerArea}>{page}</PageHeaderAreaContext.Provider> : page
}
