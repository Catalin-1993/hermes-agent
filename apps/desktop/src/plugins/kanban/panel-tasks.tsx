/**
 * All tasks, sized for the side panel: the Board's four stages as groups (Working first, then what needs you, what
 * is up next, what is done), one compact row per card with its status chip and who has it. A row opens the card.
 * The four-column Board, with dragging and bulk moves, stays in the full project view.
 */

import { Button, cn, Codicon } from '@hermes/plugin-sdk'
import { useState } from 'react'

import { NewTaskDialog } from './board'
import { CardStatus } from './board-previews'
import { PANEL } from './panel-copy'
import { STAGE_COPY, STAGE_TONE } from './stage-copy'
import { stageColumns, type StageId } from './stage-model'
import type { KanbanBoard, KanbanTask } from './types'
import { ago, arcState, Avatar } from './ui'

const ORDER: StageId[] = ['progress', 'needs', 'todo', 'done']
const DONE_SHOWN = 8

function TaskRow({ onOpen, task }: { onOpen: (id: string) => void; task: KanbanTask }) {
  const done = task.status === 'done' || task.status === 'archived'

  return (
    <li>
      <button
        className={cn(
          'flex w-full cursor-pointer flex-col gap-1.5 rounded-xl border border-(--ui-stroke-tertiary) bg-(--ui-bg-elevated) px-3 py-2.5 text-left hover:border-(--ui-stroke-secondary)',
          done && 'opacity-70'
        )}
        onClick={() => onOpen(task.id)}
        type="button"
      >
        <span className="flex items-center gap-2">
          <CardStatus arc={arcState(task, '')} task={task} />
          <span className="ml-auto text-[0.6875rem] text-(--ui-text-tertiary)">{ago(task.created_at)}</span>
        </span>
        <span className="line-clamp-2 text-[0.8125rem] leading-snug font-medium text-foreground">{task.title}</span>
        {task.assignee && (
          <span className="flex items-center gap-1.5 text-[0.6875rem] text-(--ui-text-tertiary)">
            <Avatar name={task.assignee} size="1rem" />
            {task.assignee}
            {task.progress && task.progress.total > 0 && (
              <span className="ml-auto tabular-nums">
                {task.progress.done} / {task.progress.total}
              </span>
            )}
          </span>
        )}
      </button>
    </li>
  )
}

export function PanelTasks({ board, onOpen }: { board: KanbanBoard; onOpen: (id: string) => void }) {
  const [adding, setAdding] = useState<null | string>(null)
  const stages = new Map(stageColumns(board.columns).map(col => [col.name, col.tasks]))
  const total = [...stages.values()].reduce((sum, tasks) => sum + tasks.length, 0)
  const parents = board.columns.flatMap(col => col.tasks).map(task => ({ id: task.id, title: task.title }))

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto" data-kanban-panel-tasks="">
      <div className="flex flex-col gap-4 px-4 pt-3 pb-5">
        <div className="flex items-center">
          <span className="text-[0.8125rem] text-(--ui-text-secondary)">{PANEL.menuValue.tasks(total)}</span>
          <Button className="kanban-gold-button ml-auto" onClick={() => setAdding('triage')} size="xs">
            <Codicon name="add" size="0.75rem" />
            {PANEL.tasks.add}
          </Button>
        </div>
        {total === 0 && <p className="text-xs text-(--ui-text-tertiary)">{PANEL.tasks.empty}</p>}
        {ORDER.map(id => {
          const tasks = stages.get(id) ?? []
          const shown = id === 'done' ? tasks.slice(0, DONE_SHOWN) : tasks

          return tasks.length === 0 ? null : (
            <section className="flex flex-col gap-2" key={id}>
              <h3 className="flex items-center gap-2 text-[0.6875rem] font-semibold tracking-[0.08em] text-(--ui-text-tertiary) uppercase">
                <span className="size-1.5 rounded-full" style={{ background: STAGE_TONE[id] }} />
                {STAGE_COPY[id].label}
                <span className="text-(--ui-text-secondary)">{tasks.length}</span>
              </h3>
              <ul className="flex flex-col gap-1.5">
                {shown.map(task => (
                  <TaskRow key={task.id} onOpen={onOpen} task={task} />
                ))}
              </ul>
            </section>
          )
        })}
      </div>
      <NewTaskDialog onClose={() => setAdding(null)} parents={parents} target={adding} />
    </div>
  )
}
