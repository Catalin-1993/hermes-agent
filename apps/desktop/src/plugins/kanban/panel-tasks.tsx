/**
 * All tasks, sized for the side panel: the Board's four stages as groups (Working first, then what needs you, what
 * is up next, what is done), one line per card: who has it, its title, its status and its progress or age. A row opens the card.
 * The four-column Board, with dragging and bulk moves, stays in the full project view.
 */

import { Button, cn, Codicon, Tip } from '@hermes/plugin-sdk'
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
  const progress = task.progress && task.progress.total > 0 ? `${task.progress.done}/${task.progress.total}` : null

  return (
    <li>
      <button
        className={cn(
          'flex w-full min-w-0 cursor-pointer items-center gap-2 rounded-md px-1.5 py-1.5 text-left transition-colors hover:bg-(--chrome-action-hover)',
          done && 'opacity-65'
        )}
        onClick={() => onOpen(task.id)}
        type="button"
      >
        {task.assignee ? (
          <Avatar name={task.assignee} size="1.125rem" />
        ) : (
          <span className="size-[1.125rem] shrink-0 rounded-full border border-dashed border-(--ui-stroke-secondary)" />
        )}
        <Tip label={task.title}>
          <span className="min-w-0 flex-1 truncate text-[0.8125rem] text-foreground">{task.title}</span>
        </Tip>
        {!done && <CardStatus arc={arcState(task, '')} task={task} />}
        <span className="shrink-0 text-[0.625rem] text-(--ui-text-quaternary) tabular-nums">
          {progress ?? ago(task.created_at)}
        </span>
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
      <div className="flex flex-col gap-3 px-3 pt-3 pb-4">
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
            <section className="flex flex-col gap-1.5" key={id}>
              <h3 className="flex h-5 items-center gap-2 px-0.5 text-[0.6875rem] font-semibold tracking-[0.06em] text-(--ui-text-tertiary) uppercase">
                <span className="size-1.5 rounded-full" style={{ background: STAGE_TONE[id] }} />
                {STAGE_COPY[id].label}
                <span className="text-(--ui-text-secondary)">{tasks.length}</span>
              </h3>
              <ul className="flex flex-col rounded-lg border border-(--ui-stroke-tertiary) bg-(--ui-bg-elevated) p-1">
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
