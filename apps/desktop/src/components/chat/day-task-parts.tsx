/** Brain (Pro Mode): what a task is made of wherever it is drawn, so a priority's tile and a list's row act alike. */

import type { useSortable } from '@dnd-kit/sortable'
import { useState } from 'react'

import { Checkbox } from '@/components/ui/checkbox'
import { Codicon } from '@/components/ui/codicon'
import { RowButton } from '@/components/ui/row-button'
import { useI18n } from '@/i18n'
import { triggerHaptic } from '@/lib/haptics'
import { cn } from '@/lib/utils'
import { type DayTask, renameDayTask, setDayTaskDone } from '@/store/day-plan'

const MAX_CHARS = 200

// A textarea as tall as its words, so a long priority is written the way it will read.
const FIELD =
  'field-sizing-content block w-full min-w-0 resize-none bg-transparent p-0 text-(--ui-text-primary) outline-none placeholder:text-(--ui-text-tertiary)'

/** Tasks hold still while one is in hand; the place it would land is marked instead. */
export const holdStill = () => null

export function DayTaskCheck({ className, task }: { className?: string; task: DayTask }) {
  return (
    <Checkbox
      aria-label={task.text}
      checked={task.done}
      // On this page the control's own hairline all but disappears in light themes; here the box is the task.
      className={cn('border-(--ui-text-quaternary)', className)}
      onCheckedChange={checked => {
        triggerHaptic(checked === true ? 'success' : 'selection')
        setDayTaskDone(task.id, checked === true)
      }}
    />
  )
}

type Sortable = ReturnType<typeof useSortable>

interface DayTaskGripProps {
  className?: string
  sortable: Pick<Sortable, 'attributes' | 'listeners' | 'setActivatorNodeRef'>
  task: DayTask
}

/** The keyboard's handle. The pointer may take a task by any part, but keys on the whole of it would eat Space. */
export function DayTaskGrip({ className, sortable, task }: DayTaskGripProps) {
  const { t } = useI18n()

  return (
    <button
      {...sortable.attributes}
      aria-label={t.dayDashboard.reorder(task.text)}
      className={cn(
        'grid size-5 shrink-0 cursor-grab place-items-center rounded-md text-(--ui-text-tertiary) opacity-0 group-hover/day-task:opacity-100 focus-visible:opacity-100',
        className
      )}
      onKeyDown={event => sortable.listeners?.onKeyDown?.(event)}
      ref={sortable.setActivatorNodeRef}
      type="button"
    >
      <Codicon name="gripper" size="0.875rem" />
    </button>
  )
}

interface DayTaskWordsProps {
  className?: string
  editing: boolean
  onEditing: (editing: boolean) => void
  task: DayTask
}

/** The task's words: read as text, a click away from being edited in place. Escape or nothing typed keeps them. */
export function DayTaskWords({ className, editing, onEditing, task }: DayTaskWordsProps) {
  const { t } = useI18n()

  if (!editing) {
    return (
      <RowButton
        className={cn(
          'min-w-0 cursor-text text-left transition-colors duration-200',
          className,
          task.done && 'text-(--ui-text-tertiary) line-through decoration-(--ui-stroke-primary)'
        )}
        onClick={() => onEditing(true)}
      >
        {task.text}
      </RowButton>
    )
  }

  return (
    <textarea
      aria-label={t.dayDashboard.edit}
      autoFocus
      className={cn(FIELD, className)}
      defaultValue={task.text}
      maxLength={MAX_CHARS}
      onBlur={event => {
        renameDayTask(task.id, event.currentTarget.value)
        onEditing(false)
      }}
      onKeyDown={event => {
        if (event.nativeEvent.isComposing || (event.key !== 'Enter' && event.key !== 'Escape')) {
          return
        }

        event.preventDefault()

        if (event.key === 'Escape') {
          event.stopPropagation()
          event.currentTarget.value = task.text
        }

        event.currentTarget.blur()
      }}
      rows={1}
    />
  )
}

/** Whether a task's words are being edited, and the pointer handlers that step aside meanwhile. */
export function useDayTaskEditing(sortable: Pick<Sortable, 'listeners'>) {
  const [editing, setEditing] = useState(false)

  return {
    editing,
    setEditing,
    onPointerDown: editing
      ? undefined
      : (event: React.PointerEvent<HTMLElement>) => sortable.listeners?.onPointerDown?.(event)
  }
}

interface DayAddFieldProps {
  className?: string
  onAdd: (text: string) => void
  placeholder: string
  ref?: React.Ref<HTMLTextAreaElement>
}

/** Where the next task is written. Enter adds it, and so does leaving: nothing typed is dropped. */
export function DayAddField({ className, onAdd, placeholder, ref }: DayAddFieldProps) {
  // Uncontrolled and emptied as it is read: Enter can move this field to the list below, and the blur that comes
  // with it must find nothing left to add again.
  const commit = (field: HTMLTextAreaElement) => {
    const text = field.value.trim()
    field.value = ''

    if (text) {
      onAdd(text)
    }
  }

  return (
    <textarea
      aria-label={placeholder}
      className={cn(FIELD, className)}
      maxLength={MAX_CHARS}
      onBlur={event => commit(event.currentTarget)}
      onKeyDown={event => {
        if (event.nativeEvent.isComposing) {
          return
        }

        if (event.key === 'Enter') {
          event.preventDefault()
          commit(event.currentTarget)
        }

        if (event.key === 'Escape') {
          event.stopPropagation()
          event.currentTarget.value = ''
          event.currentTarget.blur()
        }
      }}
      placeholder={placeholder}
      ref={ref}
      rows={1}
    />
  )
}
