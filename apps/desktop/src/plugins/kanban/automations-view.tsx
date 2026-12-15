/**
 * The project's automations: the app's own Routines (the sidebar's Automations), kept to this project. A routine
 * belongs to the project when its name starts with "<project> · " or its instruction names the board; a new one is
 * made that way, so the agent that runs it knows which board it works. The fields, the saving and the run controls
 * are the Routines workspace's; this page only lays them out for the side panel.
 */

import {
  Button,
  cn,
  Codicon,
  type RoutineEditorView,
  type RoutineEntry,
  RoutinesWorkspace,
  useRoutinesWorkspace
} from '@hermes/plugin-sdk'
import { type ReactNode, useState } from 'react'

import { Panel } from './home-ui'
import { PANEL } from './panel-copy'
import { useProjectMeta } from './project-meta'
import type { KanbanBoard } from './types'
import { ago } from './ui'

const a = PANEL.automations

interface ProjectRef {
  name: string
  slug: string
}

const prefixOf = (project: ProjectRef) => `${project.name} · `

/** Whether a scheduled job is this project's. */
export function belongsTo(project: ProjectRef, job: { name?: null | string; prompt?: null | string }): boolean {
  return (
    Boolean(job.name?.startsWith(prefixOf(project))) || Boolean(job.prompt?.includes(`Kanban board "${project.slug}"`))
  )
}

const shortName = (project: ProjectRef, name: string) =>
  name.startsWith(prefixOf(project)) ? name.slice(prefixOf(project).length) : name

const STATUS_TONE: Record<string, string> = {
  failed: 'text-(--ui-red)',
  paused: 'text-(--ui-text-tertiary)',
  running: 'text-(--ui-blue)'
}

function Row({ project, routine }: { project: ProjectRef; routine: RoutineEntry }) {
  return (
    <li>
      <button
        className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-1 py-2 text-left hover:bg-(--chrome-action-hover)"
        onClick={routine.open}
        type="button"
      >
        <span className="grid size-7 shrink-0 place-items-center rounded-md bg-(--ui-bg-quaternary) text-(--ui-text-secondary)">
          <Codicon name="clock" size="0.85rem" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-[0.8125rem] font-medium text-foreground">
            {shortName(project, routine.name)}
          </span>
          <span className="truncate text-[0.6875rem] text-(--ui-text-tertiary)">
            {[routine.frequency, routine.lastRunAt && ago(routine.lastRunAt / 1000)].filter(Boolean).join(' · ')}
          </span>
        </span>
        <span className={cn('shrink-0 text-[0.6875rem]', STATUS_TONE[routine.status] ?? 'text-(--ui-text-secondary)')}>
          {routine.statusLabel}
        </span>
      </button>
    </li>
  )
}

function Section({ children, title }: { children: ReactNode; title?: string }) {
  return (
    <section className="flex flex-col gap-2 rounded-xl kanban-surface px-4 py-3.5">
      {title && <h3 className="text-[0.75rem] font-semibold text-(--ui-text-secondary)">{title}</h3>}
      {children}
    </section>
  )
}

function Editor({ routine, view }: { routine: null | RoutineEntry; view: RoutineEditorView }) {
  const { close } = useRoutinesWorkspace()
  const step = (id: 'results' | 'task' | 'when') => view.steps.find(s => s.id === id)?.title

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <Button onClick={close} size="xs" variant="ghost">
          <Codicon name="arrow-left" size="0.75rem" />
          {a.back}
        </Button>
        <div className="ml-auto flex items-center gap-1.5">
          {view.status}
          {routine?.actions
            .filter(action => action.id !== 'edit')
            .map(action => (
              <Button
                className={cn(action.danger && 'text-(--ui-red)')}
                disabled={action.disabled}
                key={action.id}
                onClick={() => (action.id === 'run' ? void view.flush().then(action.run) : action.run())}
                size="xs"
                variant={action.id === 'run' ? 'secondary' : 'ghost'}
              >
                <Codicon name={action.icon} size="0.75rem" />
                {action.label}
              </Button>
            ))}
        </div>
      </div>
      {view.problem}
      <Section>{view.templates ?? view.sections.about}</Section>
      {!view.templates && (
        <>
          <Section title={step('when')}>{view.sections.when}</Section>
          <Section title={step('task')}>{view.sections.task}</Section>
          <Section title={step('results')}>{view.sections.results}</Section>
          <Section>{view.sections.advanced}</Section>
        </>
      )}
      {view.footer}
      {view.runs && <Section>{view.runs}</Section>}
    </div>
  )
}

function Body({ project }: { project: ProjectRef }) {
  const { add, creating, deletedNotice, editor, loading, routines, shown } = useRoutinesWorkspace()
  const [adding, setAdding] = useState(false)

  if (shown || creating) {
    return (
      <>
        {editor(shown, view => (
          <Editor routine={shown} view={view} />
        ))}
      </>
    )
  }

  const start = () => {
    setAdding(true)
    void add({
      agent: '',
      conversation: 'new',
      deliver: [],
      name: a.newName(project.name),
      schedule: '0 9 * * 1',
      task: a.taskPrefix(project.name, project.slug)
    }).finally(() => setAdding(false))
  }

  return (
    <div className="flex flex-col gap-3">
      <Panel
        action={
          <Button className="kanban-gold-button" disabled={adding} onClick={start} size="xs">
            <Codicon name="add" size="0.75rem" />
            {a.add}
          </Button>
        }
        count={routines.length}
        icon="clock"
        title={a.title}
      >
        {loading ? null : routines.length === 0 ? (
          <p className="text-xs text-(--ui-text-tertiary)">{a.empty}</p>
        ) : (
          <ul className="-mx-1 flex flex-col">
            {routines.map(routine => (
              <Row key={routine.key} project={project} routine={routine} />
            ))}
          </ul>
        )}
        <p className="text-xs text-(--ui-text-tertiary)">{a.askLead}</p>
      </Panel>
      {deletedNotice}
    </div>
  )
}

export function BoardAutomations(_props: { board: KanbanBoard; onOpen: (id: string) => void }) {
  const meta = useProjectMeta()

  if (!meta) {
    return null
  }

  const project = { name: meta.name || meta.slug, slug: meta.slug }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto" data-kanban-automations="">
      <div className="mx-auto flex w-full max-w-[48rem] flex-col gap-3 px-4 pt-3 pb-5">
        <p className="text-[0.8125rem] text-(--ui-text-secondary)">{a.sub(project.name)}</p>
        <RoutinesWorkspace hides={job => !belongsTo(project, job)}>
          <Body project={project} />
        </RoutinesWorkspace>
      </div>
    </div>
  )
}
