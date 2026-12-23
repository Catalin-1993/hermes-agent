/** Brain (Pro Mode): one of the day's three priorities — filled, waiting to be written, or still open. Set like the
 *  lines of a programme: a large rank, the words at reading size, a hairline between; no box of its own. */

import { useSortable } from '@dnd-kit/sortable'

import { Button } from '@/components/ui/button'
import { useI18n } from '@/i18n'
import { X } from '@/lib/icons'
import { cn } from '@/lib/utils'
import { type DayTask, removeDayTask } from '@/store/day-plan'

import { DayAddField, DayTaskCheck, DayTaskGrip, DayTaskWords, holdStill, useDayTaskEditing } from './day-task-parts'

const ROW =
  'relative flex min-h-14 min-w-0 items-center gap-4 border-b border-(--ui-stroke-tertiary) px-1 py-2 [@media(max-height:46rem)]:min-h-11 [@media(max-height:46rem)]:py-1.5'

const WORDS = 'text-base leading-5.5 font-medium tracking-[-0.01em]'

/** The rank, in the display face like the page's title. */
function Rank({ className, value }: { className?: string; value: number }) {
  return (
    <span
      aria-hidden
      className={cn(
        'w-6.5 shrink-0 font-display text-[2rem] leading-none italic [@media(max-height:46rem)]:text-[1.625rem]',
        className
      )}
    >
      {value}
    </span>
  )
}

interface PriorityRowProps {
  index: number
  /** The first one still open: the one to work on. */
  now: boolean
  task: DayTask
}

export function PriorityRow({ index, now, task }: PriorityRowProps) {
  const { t } = useI18n()
  const sortable = useSortable({ id: task.id, strategy: holdStill })
  const { editing, onPointerDown, setEditing } = useDayTaskEditing(sortable)

  return (
    <li
      className={cn(ROW, 'group/day-task', sortable.isDragging && 'opacity-40')}
      data-slot="day-priority"
      onPointerDown={onPointerDown}
      ref={sortable.setNodeRef}
    >
      {/* The row's own rule turns to ink: under the one to work on, and fully under the place a task would land. */}
      <span
        aria-hidden
        className={cn(
          'pointer-events-none absolute inset-x-0 -bottom-px h-px origin-left bg-(--ui-accent) transition-[scale,opacity] duration-300 ease-out',
          sortable.isOver && !sortable.isDragging ? 'h-0.5' : now ? 'scale-x-[0.18]' : 'scale-x-0 opacity-0'
        )}
      />
      <Rank
        className={cn(
          'transition-colors duration-200',
          task.done ? 'text-(--ui-text-quaternary)' : now ? 'text-(--ui-accent)' : 'text-(--ui-text-tertiary)'
        )}
        value={index + 1}
      />
      <DayTaskWords
        className={cn(
          WORDS,
          'flex-1',
          now || editing ? 'text-(--ui-text-primary)' : 'text-(--ui-text-secondary)',
          !editing && 'line-clamp-2'
        )}
        editing={editing}
        onEditing={setEditing}
        task={task}
      />
      <span className="flex shrink-0 items-center gap-1">
        <DayTaskGrip sortable={sortable} task={task} />
        <Button
          aria-label={t.dayDashboard.remove}
          className="opacity-0 group-hover/day-task:opacity-100 focus-visible:opacity-100"
          onClick={() => removeDayTask(task.id)}
          size="icon-xs"
          variant="ghost"
        >
          <X />
        </Button>
        <DayTaskCheck className="ml-2 size-4.5" task={task} />
      </span>
    </li>
  )
}

interface PriorityAddRowProps {
  index: number
  onAdd: (text: string) => void
  placeholder: string
  ref?: React.Ref<HTMLTextAreaElement>
}

/** The first free place: a line you write on. */
export function PriorityAddRow({ index, onAdd, placeholder, ref }: PriorityAddRowProps) {
  return (
    <li className={cn(ROW, 'transition-colors duration-200 focus-within:border-(--ui-accent)')}>
      <Rank className="text-(--ui-accent)" value={index + 1} />
      <DayAddField className={cn(WORDS, 'placeholder:font-normal')} onAdd={onAdd} placeholder={placeholder} ref={ref} />
    </li>
  )
}

/** A place not reached yet, so the limit of three is plain before it is. */
export function PriorityOpenRow({ index }: { index: number }) {
  return (
    <li aria-hidden className={ROW}>
      <Rank className="text-(--ui-text-quaternary) opacity-60" value={index + 1} />
    </li>
  )
}
