/**
 * Page-owned header controls (#123597). A page route can render in the
 * workspace pane, whose zone paints `WORKSPACE_PAGE_HEADER_AREA` as the page
 * header, or in a route tile, where nothing reads that area. The control asks
 * WHERE it renders instead of reading the window-global `$workspaceIsPage`,
 * which can't tell a tile's mount from the workspace's.
 */

import { createContext, type ReactNode, useContext } from 'react'

import { PaneTab } from '@/components/ui/pane-tab'
import { Contribute } from '@/contrib/react/contribute'

import { WORKSPACE_PAGE_HEADER_AREA } from '../routes'

/** True inside the workspace pane's routes, whose zone paints the page header.
 *  Provided only by the workspace pane registration (controller.tsx). The
 *  default is false, so any other host fails safe to rendering inline. */
export const WorkspacePageHeaderHostContext = createContext(false)

/** The area a hosted control projects into: the workspace page header, or the
 *  area a page that gathers other pages paints in its own header row
 *  (`EmbeddedRoute`'s `headerArea`). Read only where the host context is true. */
export const PageHeaderAreaContext = createContext(WORKSPACE_PAGE_HEADER_AREA)

/** Page-owned control: projected into the workspace page header when this
 *  subtree is hosted by it — standing in the header as its active tab, or
 *  `bare` when the control brings its own tabs — and rendered inline, in
 *  place, anywhere else. */
export function WorkspacePageHeaderControl({
  bare = false,
  children,
  id
}: {
  bare?: boolean
  children: ReactNode
  id: string
}) {
  const area = useContext(PageHeaderAreaContext)

  return useContext(WorkspacePageHeaderHostContext) ? (
    <Contribute area={area} id={id}>
      {bare ? children : <PaneTab active>{children}</PaneTab>}
    </Contribute>
  ) : (
    <>{children}</>
  )
}
