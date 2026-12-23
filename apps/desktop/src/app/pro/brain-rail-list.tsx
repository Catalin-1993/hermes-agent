/**
 * Brain (Pro Mode): the left menu's destinations, arranged by their owner (store/rail-nav.ts). Press a row and drag
 * it: it lifts out of the list to be put elsewhere, or let go on More. A right click offers the same
 * moves by name, and Alt+↑ / Alt+↓ do them from the keyboard. More opens beside the menu, so the list never grows.
 */

import './brain-rail.css'

import {
  closestCenter,
  type CollisionDetection,
  DndContext,
  type DragEndEvent,
  MeasuringStrategy,
  PointerSensor,
  pointerWithin,
  useDroppable,
  useSensor,
  useSensors
} from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { useStore } from '@nanostores/react'
import { type ComponentType, type KeyboardEvent, type ReactNode, useMemo, useRef, useState } from 'react'

import { Codicon } from '@/components/ui/codicon'
import { ContextMenuItem } from '@/components/ui/context-menu'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Tip } from '@/components/ui/tooltip'
import { useI18n } from '@/i18n'
import { triggerHaptic } from '@/lib/haptics'
import { $brainProjectsOpen } from '@/store/brain-chats'
import { setGlobalNavCollapsed } from '@/store/global-nav'
import {
  $railNavPrefs,
  arrangeRailNav,
  bringRailNavRowBack,
  moveRailNavRow,
  putRailNavRowAway,
  RAIL_NAV_LOCKED,
  type RailNavRows,
  resetRailNav
} from '@/store/rail-nav'

import { useSortableBindings } from '../chat/sidebar/reorderable-list'

import { SolidGlyph } from './solid-glyph'

const MORE = 'brain-rail:more'

/** A press that stays put is a click: the row rises under it (brain-rail.css) and travels from the first few pixels. */
const LIFT = { distance: 5 }

const MEASURING = { droppable: { strategy: MeasuringStrategy.Always } }

/** More takes a row only under the pointer itself; everywhere else the row lands at the nearest place in the list. */
const collisions: CollisionDetection = args => {
  const only = (more: boolean) => args.droppableContainers.filter(container => (container.id === MORE) === more)
  const onMore = pointerWithin({ ...args, droppableContainers: only(true) })

  return onMore.length ? onMore : closestCenter({ ...args, droppableContainers: only(false) })
}

export interface BrainRailItem {
  active: boolean
  icon: ComponentType<{ className?: string }>
  id: string
  label: string
}

interface BrainRailListProps<T extends BrainRailItem> {
  /** What always closes the list, after More (the Projects icon while only icons show). */
  children?: ReactNode
  /** Only the icons are showing: names stand in tips. */
  collapsed: boolean
  items: readonly T[]
  onOpen: (item: T) => void
  /** A row its host draws elsewhere (New chat above the scroll): still arranged, not listed here. */
  omit?: string
  /** One row, with the arranging actions its right-click menu starts with. */
  renderRow: (item: T, arrange: ReactNode) => ReactNode
}

export function BrainRailList<T extends BrainRailItem>({
  children,
  collapsed,
  items,
  omit,
  onOpen,
  renderRow
}: BrainRailListProps<T>) {
  const prefs = useStore($railNavPrefs)
  const rows = useMemo(() => arrangeRailNav(items, prefs), [items, prefs])
  const listed = rows.shown.filter(item => item.id !== omit)
  const ids = listed.map(item => item.id)
  const [dragging, setDragging] = useState<null | string>(null)
  const list = useRef<HTMLDivElement>(null)
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: LIFT }))

  const drop = ({ active, over }: DragEndEvent) => {
    setDragging(null)
    // The browser leaves focus on the row let go of, which would keep its ring on.
    ;(document.activeElement as HTMLElement | null)?.blur()

    if (!over) {
      return
    }

    if (over.id === MORE) {
      putRailNavRowAway(rows, String(active.id))
    } else {
      moveRailNavRow(rows, String(active.id), String(over.id))
    }

    triggerHaptic('tap')
  }

  return (
    <DndContext
      collisionDetection={collisions}
      measuring={MEASURING}
      onDragCancel={() => setDragging(null)}
      onDragEnd={drop}
      onDragMove={({ delta }) => list.current?.style.setProperty('--brain-drag-y', `${delta.y}px`)}
      onDragStart={({ active }) => {
        triggerHaptic('tap')
        setDragging(String(active.id))
      }}
      sensors={sensors}
    >
      <div
        className="portal-rail-group brain-rail"
        data-arranging={dragging ? '' : undefined}
        data-slot="rail-core"
        ref={list}
      >
        <SortableContext items={ids} strategy={verticalListSortingStrategy}>
          {listed.map(item => (
            <RailItem id={item.id} key={item.id} neighbours={ids} rows={rows}>
              {renderRow(item, <ArrangeActions id={item.id} ids={ids} rows={rows} />)}
            </RailItem>
          ))}
        </SortableContext>
        <RailMore
          collapsed={collapsed}
          onOpen={onOpen}
          receiving={dragging !== null && dragging !== RAIL_NAV_LOCKED}
          rows={rows}
        />
        {children}
      </div>
    </DndContext>
  )
}

/** Projects in the icon rail: its list needs the room, so the icon opens the sidebar. */
export function BrainRailProjects({ shown }: { shown: boolean }) {
  const label = useI18n().t.sidebar.projects.sectionLabel

  if (!shown) {
    return null
  }

  return (
    <Tip label={label} placement="left-rail">
      <button
        aria-label={label}
        className="portal-nav-row"
        data-slot="brain-rail-projects"
        onClick={() => {
          $brainProjectsOpen.set(true)
          setGlobalNavCollapsed(false)
        }}
        type="button"
      >
        <span aria-hidden className="portal-nav-row-icon">
          <SolidGlyph name="folder" />
        </span>
        <span className="portal-nav-row-label">{label}</span>
      </button>
    </Tip>
  )
}

interface RailItemProps {
  children: ReactNode
  id: string
  neighbours: readonly string[]
  rows: RailNavRows<BrainRailItem>
}

function RailItem({ children, id, neighbours, rows }: RailItemProps) {
  const { dragging, dragHandleProps, ref, style } = useSortableBindings(id)

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key]

    if (!event.altKey || !step) {
      return
    }

    event.preventDefault()
    event.stopPropagation()
    moveRailNavRow(rows, id, neighbours[neighbours.indexOf(id) + step] ?? id)
  }

  return (
    <div
      className="brain-rail-item"
      data-dragging={dragging ? '' : undefined}
      data-rail-item={id}
      onKeyDown={onKeyDown}
      // The row inside stays the one control: the shell only takes the pointer, not dnd-kit's own role and tab stop.
      onPointerDown={dragHandleProps.onPointerDown}
      ref={ref}
      // Over More there is no place in the list to stand at, so the row follows the pointer itself.
      style={dragging ? { ...style, transform: 'translate3d(0, var(--brain-drag-y, 0px), 0)' } : style}
    >
      {children}
    </div>
  )
}

interface ArrangeActionsProps {
  id: string
  ids: readonly string[]
  rows: RailNavRows<BrainRailItem>
}

/** The same moves by name, for the row's right-click menu. */
function ArrangeActions({ id, ids, rows }: ArrangeActionsProps) {
  const s = useI18n().t.sidebar
  const at = ids.indexOf(id)

  return (
    <>
      <ContextMenuItem disabled={at === 0} onSelect={() => moveRailNavRow(rows, id, ids[at - 1])}>
        <Codicon name="arrow-up" />
        {s.navMoveUp}
      </ContextMenuItem>
      <ContextMenuItem disabled={at === ids.length - 1} onSelect={() => moveRailNavRow(rows, id, ids[at + 1])}>
        <Codicon name="arrow-down" />
        {s.navMoveDown}
      </ContextMenuItem>
      {id !== RAIL_NAV_LOCKED && (
        <ContextMenuItem onSelect={() => putRailNavRowAway(rows, id)}>
          <Codicon name="ellipsis" />
          {s.navMoveToMore}
        </ContextMenuItem>
      )}
    </>
  )
}

interface RailMoreProps<T extends BrainRailItem> {
  collapsed: boolean
  onOpen: (item: T) => void
  /** A row that may be let go here is on the move. */
  receiving: boolean
  rows: RailNavRows<T>
}

/** The list's last row: what does not fit, or was put away, in a menu beside it. */
function RailMore<T extends BrainRailItem>({ collapsed, onOpen, receiving, rows }: RailMoreProps<T>) {
  const s = useI18n().t.sidebar
  const prefs = useStore($railNavPrefs)
  const open = receiving || rows.more.length > 0
  const { isOver, setNodeRef } = useDroppable({ disabled: !receiving, id: MORE })
  const arranged = prefs.order.length > 0 || prefs.more.length > 0

  return (
    <div
      aria-hidden={open ? undefined : true}
      className="brain-rail-more"
      data-open={open ? '' : undefined}
      data-over={isOver ? '' : undefined}
      data-slot="brain-rail-more"
      ref={setNodeRef}
    >
      <div>
        <DropdownMenu>
          <Tip disabled={!collapsed} label={s.navMore} placement="left-rail">
            <DropdownMenuTrigger asChild>
              <button
                aria-current={rows.more.some(item => item.active) ? 'page' : undefined}
                aria-label={s.navMore}
                className="portal-nav-row"
                tabIndex={open ? undefined : -1}
                type="button"
              >
                <span aria-hidden className="portal-nav-row-icon">
                  <Codicon name="ellipsis" />
                </span>
                <span className="portal-nav-row-label">{s.navMore}</span>
              </button>
            </DropdownMenuTrigger>
          </Tip>
          <DropdownMenuContent align="end" className="min-w-52" collisionPadding={12} side="right" sideOffset={12}>
            {rows.more.map(item => (
              <DropdownMenuItem
                aria-current={item.active ? 'page' : undefined}
                className="group/away"
                key={item.id}
                onSelect={() => onOpen(item)}
              >
                <item.icon className="size-4 shrink-0" />
                <span className="flex-1 truncate">{item.label}</span>
                <Tip label={s.navEditTitle}>
                  <button
                    aria-label={`${s.navEditTitle}: ${item.label}`}
                    className="-my-1 grid size-6 cursor-pointer place-items-center rounded text-(--ui-text-tertiary) opacity-0 hover:bg-(--ui-control-hover-background) hover:text-(--ui-text-primary) focus-visible:opacity-100 group-hover/away:opacity-100 group-focus/away:opacity-100"
                    onClick={event => {
                      event.preventDefault()
                      event.stopPropagation()
                      bringRailNavRowBack(rows, item.id)
                    }}
                    onPointerDown={event => event.stopPropagation()}
                    onPointerUp={event => event.stopPropagation()}
                    type="button"
                  >
                    <Codicon name="pin" size="0.8125rem" />
                  </button>
                </Tip>
              </DropdownMenuItem>
            ))}
            {arranged && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={resetRailNav}>
                  <Codicon className="shrink-0" name="discard" />
                  {s.navReset}
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  )
}
