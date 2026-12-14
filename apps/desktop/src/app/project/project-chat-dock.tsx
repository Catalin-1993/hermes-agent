/**
 * What a chat in a project adds to the chat surface: the one Project hub button and the hub panel it opens (unless
 * a plugin draws the project's panel in the side panel: contrib/project-panel.ts). Brain names the project first in
 * the column's tab row (project-tab-lead.tsx). Chats outside a named project show nothing, and neither does a chat
 * still on the project's page (`onPage`), which shows all of that itself. Also keeps the composer's "+" menu
 * offering your agents.
 *
 * The button sits at the right end of the window's top row, over the chat's own column, before the window's
 * controls, in a portal placed from the live layout (lib/tracked-spot.ts), so the shell's tab strip and titlebar
 * stay untouched. Where the column has no top row to share, it falls back to a slim bar at the top of the chat.
 *
 * In the community (Portal) interface the name and button always take the slim bar: that top row carries Portal's
 * own controls (the right sidebar toggle among them), and Brain never draws over the community chrome.
 */

import { useStore } from '@nanostores/react'
import { type CSSProperties, type ReactNode, useRef } from 'react'
import { createPortal } from 'react-dom'

import { Button } from '@/components/ui/button'
import { Codicon } from '@/components/ui/codicon'
import { PROJECT_PANEL_AREA } from '@/contrib/project-panel'
import { useContributions } from '@/contrib/react/use-contributions'
import { useTrackedSpot } from '@/lib/tracked-spot'
import { $showsAdvancedChrome } from '@/store/interface-mode'
import { $projectHubOpen, setProjectHubOpen } from '@/store/project-hub'
import { $projectTree, projectIdForCwd } from '@/store/projects'
import { $portalShell } from '@/store/shell-variant'

import { AgentMenuRows } from './agent-menu-rows'
import { PROJECT } from './copy'
import { ProjectHub } from './project-hub'

/** The hub button's height (Button size `sm`). */
const HUB_PX = 28
/** Room kept between the name, the tabs before it and the controls after the button. */
const GAP_PX = 12

interface RowSpot {
  height: number
  hubRight: number
  top: number
}

const right = (el: Element) => el.getBoundingClientRect().right

/** The chat's column top row (its zone header), minus its tabs and the window's controls over it. */
function rowSpot(anchor: HTMLElement | null): null | RowSpot {
  const zone = anchor?.closest('[data-tree-group]')
  const header = zone?.querySelector<HTMLElement>('[data-panel-header]')
  const row = header?.getBoundingClientRect()

  if (!header || !row || row.height < 24) {
    return null
  }

  const tabs = [...header.querySelectorAll('[role="tab"], [role="tablist"] button')].map(right)
  const nameLeft = Math.max(row.left + GAP_PX, ...tabs.map(edge => edge + GAP_PX))

  // The window's own controls (right sidebar toggle, bell …) float over the row's right end.
  const controls = [...document.querySelectorAll('[data-titlebar-cluster]')]
    .map(el => el.getBoundingClientRect())
    .filter(box => box.width > 0 && box.left > nameLeft && box.left < row.right && box.top < row.bottom)
    .map(box => box.left)

  const end = Math.min(row.right, ...controls) - GAP_PX / 2

  return {
    height: Math.round(row.height),
    hubRight: Math.round(window.innerWidth - end),
    top: Math.round(row.top)
  }
}

function ProjectName({ color, icon, label }: { color: string; icon?: null | string; label: string }) {
  return (
    <>
      <span
        className="grid size-6 shrink-0 place-items-center rounded-md"
        style={{ backgroundColor: `color-mix(in srgb, ${color} 18%, transparent)`, color }}
      >
        <Codicon name={icon || 'folder-library'} size="0.9rem" />
      </span>
      <h1 className="min-w-0 truncate text-[1.0625rem] font-semibold tracking-tight text-foreground">{label}</h1>
    </>
  )
}

function HubButton({ className, open, style }: { className?: string; open: boolean; style?: CSSProperties }) {
  return (
    <Button
      aria-pressed={open}
      className={[open ? 'ring-1 ring-(--ui-stroke-secondary)' : '', className].filter(Boolean).join(' ')}
      onClick={() => setProjectHubOpen(!open)}
      onPointerDown={event => event.stopPropagation()}
      size="sm"
      style={style}
      variant="secondary"
    >
      <Codicon name="layout-sidebar-right" size="0.8125rem" />
      {PROJECT.hub}
    </Button>
  )
}

interface Named {
  color?: null | string
  icon?: null | string
  id: string
  label: string
}

/** The name and the button: up in the column's top row, or a slim bar at the top of the chat where there is none. */
function ProjectBar({
  children,
  hub,
  named,
  open
}: {
  children?: ReactNode
  hub: boolean
  named: Named
  open: boolean
}) {
  const anchor = useRef<HTMLDivElement>(null)
  // Portal's Engineer chat bar names the project first in its tab row (project-tab-lead.tsx); its Simple mode has
  // no tab row, so the name stays in this bar there.
  const portal = useStore($portalShell)
  const advanced = useStore($showsAdvancedChrome)
  const namedHere = portal && !advanced
  const color = named.color || 'var(--ui-text-secondary)'

  // Read live on each re-read (the hook keeps its first closure), so switching the interface moves the bar too.
  const spot = useTrackedSpot(
    () => ($portalShell.get() ? null : rowSpot(anchor.current)),
    () => [anchor.current?.closest('[data-tree-group]') ?? null]
  )

  return (
    // The hub drops from the top of the chat.
    <div className="relative z-10 shrink-0" data-project-bar={named.id} ref={anchor}>
      {spot
        ? // The name stands first in this row already (project-tab-lead.tsx): only the hub button joins it.
          hub &&
          createPortal(
            <HubButton
              className="fixed z-40 [-webkit-app-region:no-drag]"
              open={open}
              style={{ right: spot.hubRight, top: spot.top + (spot.height - HUB_PX) / 2 }}
            />,
            document.body
          )
        : spot === null &&
          (namedHere || hub) && (
            <div className="flex h-11 items-center gap-2.5 px-4">
              {namedHere && <ProjectName color={color} icon={named.icon} label={named.label} />}
              <span className="flex-1" />
              {hub && <HubButton open={open} />}
            </div>
          )}
      {children}
    </div>
  )
}

export function ProjectChatDock({ cwd, onPage = false }: { cwd: string; onPage?: boolean }) {
  const tree = useStore($projectTree)
  const open = useStore($projectHubOpen)
  const id = projectIdForCwd(cwd || '')
  const project = tree.find(node => node.id === id)
  const named = project && !project.isAuto && !project.isNoProject ? project : null
  // A plugin drawing the project's panel in the side panel takes the hub's place.
  const hub = useContributions(PROJECT_PANEL_AREA).length === 0

  return (
    <>
      <AgentMenuRows />
      {named && !onPage && (
        <ProjectBar hub={hub} named={named} open={open}>
          {hub && open && <ProjectHub project={named} />}
        </ProjectBar>
      )}
    </>
  )
}
