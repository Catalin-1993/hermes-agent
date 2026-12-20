/** Brain (Pro Mode): one of the day's three priorities, as a tile — filled, waiting to be written, or still open. */

import { useSortable } from '@dnd-kit/sortable'

import { Button } from '@/components/ui/button'
import { useI18n } from '@/i18n'
import { X } from '@/lib/icons'
import { cn } from '@/lib/utils'
import { type DayTask, removeDayTask } from '@/store/day-plan'

import { DayAddField, DayTaskCheck, DayTaskGrip, DayTaskWords, holdStill, useDayTaskEditing } from './day-task-parts'

// In a narrow pane the three stack as slim rows; from 32rem on they stand side by side, rank over words.
const TILE =
  'relative flex min-w-0 items-center gap-3 rounded-xl px-4 py-3 @lg:min-h-34 @lg:flex-col @lg:items-stretch @lg:justify-between @lg:gap-4 @lg:p-4 [@media(max-height:46rem)]:@lg:min-h-26 [@media(max-height:46rem)]:@lg:gap-2 [@media(max-height:46rem)]:@lg:p-3'

const WORDS = 'text-[0.9375rem] leading-5.5 font-medium'

/** The rank, in the display face like the page's title. */
function Rank({ className, value }: { className?: string; value: number }) {
  return (
    <span aria-hidden className={cn('font-display text-[2rem] leading-none italic', className)}>
      {value}
    </span>
  )
}

interface PriorityTileProps {
  index: number
  /** The first one still open: the one to work on. */
  now: boolean
  task: DayTask
}

export function PriorityTile({ index, now, task }: PriorityTileProps) {
  const { t } = useI18n()
  const sortable = useSortable({ id: task.id, strategy: holdStill })
  const { editing, onPointerDown, setEditing } = useDayTaskEditing(sortable)

  return (
    <li
      className={cn(
        TILE,
        'group/day-task transition-[background-color,box-shadow] duration-200',
        now
          ? 'bg-[color-mix(in_srgb,var(--ui-accent)_6%,var(--ui-bg-card))] shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--ui-accent)_32%,transparent)]'
          : 'bg-(--ui-bg-card)',
        sortable.isDragging && 'opacity-40',
        // Dropped here, a task takes exactly this place.
        sortable.isOver && !sortable.isDragging && 'shadow-[inset_0_0_0_2px_var(--ui-accent)]'
      )}
      data-slot="day-priority"
      onPointerDown={onPointerDown}
      ref={sortable.setNodeRef}
    >
      <div className="contents @lg:flex @lg:items-start @lg:justify-between">
        <Rank
          className={cn(
            'transition-colors duration-200',
            task.done ? 'text-(--ui-text-quaternary)' : now ? 'text-(--ui-accent)' : 'text-(--ui-text-tertiary)'
          )}
          value={index + 1}
        />
        <span className="order-last flex items-center gap-1 @lg:order-none">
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
          <DayTaskCheck className="ml-1 size-5" task={task} />
        </span>
      </div>
      <DayTaskWords
        className={cn(WORDS, 'flex-1 text-(--ui-text-primary) @lg:flex-none', !editing && 'line-clamp-3')}
        editing={editing}
        onEditing={setEditing}
        task={task}
      />
    </li>
  )
}

interface PriorityAddTileProps {
  index: number
  onAdd: (text: string) => void
  placeholder: string
  ref?: React.Ref<HTMLTextAreaElement>
}

/** The first free place: a tile you write in. */
export function PriorityAddTile({ index, onAdd, placeholder, ref }: PriorityAddTileProps) {
  return (
    <li
      className={cn(
        TILE,
        'bg-(--ui-bg-card) transition-shadow duration-100 focus-within:shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--ui-accent)_55%,transparent)]'
      )}
    >
      <Rank className="text-(--ui-text-tertiary)" value={index + 1} />
      <DayAddField className={cn(WORDS, 'placeholder:font-normal')} onAdd={onAdd} placeholder={placeholder} ref={ref} />
    </li>
  )
}

/** A place not reached yet, so the limit of three is plain before it is. */
export function PriorityOpenTile({ index }: { index: number }) {
  return (
    <li aria-hidden className={cn(TILE, 'bg-(--ui-bg-card) opacity-55')}>
      <Rank className="text-(--ui-text-quaternary)" value={index + 1} />
    </li>
  )
}
