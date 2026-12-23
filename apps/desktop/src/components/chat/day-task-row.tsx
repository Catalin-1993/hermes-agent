/** Brain (Pro Mode): the rest of the day, one quiet row each, and the row the next one is written in. */

import { useSortable } from '@dnd-kit/sortable'

import { Button } from '@/components/ui/button'
import { Codicon } from '@/components/ui/codicon'
import { Tip } from '@/components/ui/tooltip'
import { useI18n } from '@/i18n'
import { triggerHaptic } from '@/lib/haptics'
import { ArrowUp, X } from '@/lib/icons'
import { cn } from '@/lib/utils'
import { type DayTask, moveDayTask, removeDayTask } from '@/store/day-plan'

import { DayAddField, DayTaskCheck, DayTaskGrip, DayTaskWords, holdStill, useDayTaskEditing } from './day-task-parts'

/** The columns both kinds of row share, so boxes and words line up down to the add field. */
const ROW = 'relative flex min-h-7.5 items-center gap-2.5 rounded-lg px-1 text-[0.8125rem] leading-5'

interface DayTaskRowProps {
  /** Its place in the whole list, priorities included. */
  index: number
  task: DayTask
}

export function DayTaskRow({ index, task }: DayTaskRowProps) {
  const { t } = useI18n()
  const copy = t.dayDashboard
  const sortable = useSortable({ id: task.id, strategy: holdStill })
  const { editing, onPointerDown, setEditing } = useDayTaskEditing(sortable)
  const dropEdge = sortable.isOver && !sortable.isDragging ? (sortable.activeIndex < index ? 'after' : 'before') : null

  return (
    <li
      className={cn(
        ROW,
        'group/day-task transition-colors duration-100 hover:bg-(--ui-row-hover-background) hover:transition-none',
        sortable.isDragging && 'opacity-40'
      )}
      data-slot="day-task"
      onPointerDown={onPointerDown}
      ref={sortable.setNodeRef}
    >
      {dropEdge && (
        <span
          aria-hidden
          className={cn(
            'pointer-events-none absolute inset-x-2 z-10 h-0.5 rounded-full bg-(--ui-accent)',
            dropEdge === 'before' ? '-top-px' : '-bottom-px'
          )}
        />
      )}
      <DayTaskCheck task={task} />
      <DayTaskWords
        className={cn('flex-1 text-(--ui-text-secondary)', !editing && 'truncate')}
        editing={editing}
        onEditing={setEditing}
        task={task}
      />
      {!editing && (
        <span className="flex shrink-0 items-center opacity-0 group-focus-within/day-task:opacity-100 group-hover/day-task:opacity-100">
          <DayTaskGrip sortable={sortable} task={task} />
          {!task.done && (
            <Tip label={copy.pin}>
              <Button
                aria-label={copy.pin}
                onClick={() => {
                  triggerHaptic('selection')
                  moveDayTask(task.id, 0)
                }}
                size="icon-xs"
                variant="ghost"
              >
                <ArrowUp />
              </Button>
            </Tip>
          )}
          <Button aria-label={copy.remove} onClick={() => removeDayTask(task.id)} size="icon-xs" variant="ghost">
            <X />
          </Button>
        </span>
      )}
    </li>
  )
}

interface DayAddRowProps {
  onAdd: (text: string) => void
  placeholder: string
  ref?: React.Ref<HTMLTextAreaElement>
}

export function DayAddRow({ onAdd, placeholder, ref }: DayAddRowProps) {
  return (
    <div className={cn(ROW, 'shrink-0')}>
      <span aria-hidden className="grid size-4 shrink-0 place-items-center text-(--ui-text-tertiary)">
        <Codicon name="add" size="0.875rem" />
      </span>
      <DayAddField onAdd={onAdd} placeholder={placeholder} ref={ref} />
    </div>
  )
}
