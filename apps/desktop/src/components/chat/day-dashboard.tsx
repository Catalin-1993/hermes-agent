/**
 * Brain (Pro Mode): the day's dashboard, in the place of the brain and its greeting on an empty chat.
 *
 * Everything the day holds is one list; its first three are the priorities, three tiles across the top however long
 * the rest grows (only the rest scrolls). Drag a task onto a tile, or send it up, and the third makes room.
 */

import {
  closestCenter,
  type CollisionDetection,
  DndContext,
  type DragEndEvent,
  DragOverlay,
  KeyboardSensor,
  type Modifier,
  PointerSensor,
  pointerWithin,
  useSensor,
  useSensors
} from '@dnd-kit/core'
import { SortableContext, sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { useStore } from '@nanostores/react'
import { useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import { useI18n } from '@/i18n'
import { triggerHaptic } from '@/lib/haptics'
import { $dayPlan, addDayTask, moveDayTask, openPlan, PRIORITY_COUNT } from '@/store/day-plan'

import { PriorityAddTile, PriorityOpenTile, PriorityTile } from './day-priority-tile'
import { DayAddRow, DayTaskRow } from './day-task-row'
import { DayClock, DayLive, DayPanel, DayProgress } from './day-widgets'
import { usePlanDay } from './use-plan-day'

/** The place under the pointer takes the task. A row is far wider than a tile, so its own centre would pick the
 *  neighbour; only the keyboard, which has no pointer, goes by it. */
const underPointer: CollisionDetection = args => (args.pointerCoordinates ? pointerWithin(args) : closestCenter(args))

/** The card in hand is small and hangs from the pointer, wherever along the row it was picked up. */
const hangFromPointer: Modifier = ({ activatorEvent, draggingNodeRect, transform }) =>
  activatorEvent instanceof PointerEvent && draggingNodeRect
    ? {
        ...transform,
        x: transform.x + activatorEvent.clientX - draggingNodeRect.left - 16,
        y: transform.y + activatorEvent.clientY - draggingNodeRect.top - 20
      }
    : transform

export function DayDashboard() {
  const { t } = useI18n()
  const copy = t.dayDashboard
  const { date, day: today } = usePlanDay()
  const { tasks } = openPlan(useStore($dayPlan), today)
  const [draggedId, setDraggedId] = useState<null | string>(null)
  const addRef = useRef<HTMLTextAreaElement>(null)
  const keepTyping = useRef(false)

  const sensors = useSensors(
    // A few pixels of travel before a press becomes a drag, so a click still opens the words for editing.
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  const priorities = tasks.slice(0, PRIORITY_COUNT)
  const rest = tasks.slice(PRIORITY_COUNT)
  const now = priorities.find(task => !task.done)
  const dragged = tasks.find(task => task.id === draggedId)
  const free = PRIORITY_COUNT - priorities.length

  // The field moves from the priorities to the rest with the third task; whoever was typing goes on typing.
  useLayoutEffect(() => {
    if (keepTyping.current) {
      keepTyping.current = false
      addRef.current?.focus()
    }
  }, [tasks.length])

  const add = (text: string) => {
    keepTyping.current = document.activeElement === addRef.current
    triggerHaptic('selection')
    addDayTask(text)
  }

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    setDraggedId(null)

    if (over && over.id !== active.id) {
      triggerHaptic('selection')
      moveDayTask(
        String(active.id),
        tasks.findIndex(task => task.id === over.id)
      )
    }
  }

  return (
    <div
      className="absolute inset-0 flex flex-col items-center justify-center overflow-y-auto px-6 pt-12 pb-[calc(var(--composer-resting-height,var(--composer-measured-height))+2rem)]"
      data-slot="day-dashboard"
    >
      <section
        aria-labelledby="day-dashboard-title"
        className="@container flex min-h-0 w-full max-w-[60rem] flex-col duration-500 animate-in fade-in-0 slide-in-from-bottom-1"
      >
        <header className="flex shrink-0 flex-wrap items-center justify-between gap-x-8 gap-y-4 px-1 pb-6 [@media(max-height:46rem)]:pb-4">
          <h1
            className="font-display text-[clamp(1.75rem,6cqi,2.75rem)] leading-none tracking-[-0.03em] whitespace-nowrap text-[color-mix(in_srgb,var(--ui-text-primary)_84%,var(--ui-accent))] italic"
            id="day-dashboard-title"
          >
            {copy.title}
          </h1>
          <div className="flex items-center gap-6">
            <DayProgress tasks={tasks} />
            <span aria-hidden className="h-9 w-px bg-(--ui-stroke-tertiary)" />
            <DayClock date={date} />
          </div>
        </header>

        <DndContext
          collisionDetection={underPointer}
          onDragCancel={() => setDraggedId(null)}
          onDragEnd={handleDragEnd}
          onDragStart={({ active }) => setDraggedId(String(active.id))}
          sensors={sensors}
        >
          <SortableContext items={tasks.map(task => task.id)}>
            <ol className="grid shrink-0 gap-3 @lg:grid-cols-3">
              {priorities.map((task, index) => (
                <PriorityTile index={index} key={task.id} now={task === now} task={task} />
              ))}
              {free > 0 && (
                <PriorityAddTile
                  index={priorities.length}
                  onAdd={add}
                  placeholder={tasks.length === 0 ? copy.addFirst : copy.addNext}
                  ref={addRef}
                />
              )}
              {Array.from({ length: Math.max(free - 1, 0) }, (_, offset) => (
                <PriorityOpenTile index={priorities.length + 1 + offset} key={offset} />
              ))}
            </ol>

            <div className="mt-3 grid min-h-0 grid-rows-[minmax(0,1fr)] gap-3 @2xl:grid-cols-[minmax(0,1fr)_17rem]">
              <DayPanel
                title={copy.rest}
                trailing={rest.length > 0 && <span className="tabular-nums">{rest.length}</span>}
              >
                {free > 0 ? (
                  <p className="px-2 py-1.5 text-[0.8125rem] leading-5 text-(--ui-text-tertiary)">{copy.restEmpty}</p>
                ) : (
                  <>
                    {rest.length > 0 && (
                      <ol className="scroll-fade-y min-h-9 overflow-y-auto overscroll-contain">
                        {rest.map((task, index) => (
                          <DayTaskRow index={PRIORITY_COUNT + index} key={task.id} task={task} />
                        ))}
                      </ol>
                    )}
                    <DayAddRow onAdd={add} placeholder={copy.addRest} ref={addRef} />
                  </>
                )}
              </DayPanel>
              <DayPanel className="hidden @2xl:flex" title={copy.live}>
                <DayLive />
              </DayPanel>
            </div>
          </SortableContext>

          {/* On the body: the chat pane is a containment box, which would clip the row in hand and offset it. */}
          {createPortal(
            <DragOverlay dropAnimation={null} modifiers={[hangFromPointer]}>
              {dragged && (
                <div className="flex min-h-10 w-fit max-w-72 cursor-grabbing items-center rounded-lg border border-(--stroke-nous) bg-background px-4 text-sm font-medium text-(--ui-text-primary) shadow-nous">
                  <span className="truncate">{dragged.text}</span>
                </div>
              )}
            </DragOverlay>,
            document.body
          )}
        </DndContext>
      </section>
    </div>
  )
}
