/**
 * An open routine, or a new one, set up the way a workflow is: its steps on the board (when it runs, what
 * the agent does, where the results go) and the right panel with its Settings and Runs. The fields, their
 * saving and the run controls are the app's own (RoutinesWorkspace); this is where they stand.
 */

import {
  cn,
  Codicon,
  Popover,
  PopoverContent,
  PopoverTrigger,
  type RoutineEditorView,
  type RoutineEntry,
  type RoutineEntryAction,
  type RoutineStep,
  useRoutinesWorkspace,
  WorkspacePageHeaderControl
} from '@hermes/plugin-sdk'
import { type ReactNode, useRef, useState } from 'react'

import { MenuItem } from './add-menu'
import type { NodeKind, WorkflowDetail } from './api'
import { Aside, type AsideTab } from './aside'
import { AssistBar } from './assist-bar'
import { FramedBoard } from './board'
import { COPY } from './copy'
import { KIND_ICON, KIND_TONE, TRIGGER_ICON } from './kinds'
import { SaveBadge } from './save-badge'
import { BTN, HINT, IconButton, KindTile, Section, StatusMark, TOOL_BTN, TOOL_PRIMARY } from './ui'
import type { SwitcherTitle } from './workflow-switcher'

type Tab = 'runs' | 'settings'
type StepId = RoutineStep['id']

/** Each part of a routine as the workflow step it stands for. */
const STEP_KIND: Record<StepId, NodeKind> = { results: 'output', task: 'agent', when: 'trigger' }

const stepIcon = (id: StepId) => (id === 'when' ? TRIGGER_ICON.schedule : KIND_ICON[STEP_KIND[id]])

function StepCard({
  onSelect,
  running,
  selected,
  step
}: {
  onSelect: () => void
  running: boolean
  selected: boolean
  step: RoutineStep
}) {
  const kind = STEP_KIND[step.id]

  return (
    <button
      aria-pressed={selected}
      className={cn(
        'wf-card wf-routine-step flex min-w-0 flex-col gap-2 rounded-[16px] border px-3.5 py-3 text-left',
        selected && 'wf-card-selected'
      )}
      onClick={onSelect}
      type="button"
    >
      <span className="flex w-full min-w-0 items-center gap-2.5">
        <KindTile icon={stepIcon(step.id)} tone={KIND_TONE[kind]} />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="wf-kind truncate text-[0.625rem] font-semibold tracking-[0.07em] text-(--ui-text-tertiary) uppercase">
            {COPY.kinds[kind].label}
          </span>
          <span className="truncate text-[0.875rem] leading-snug font-medium text-(--ui-text-primary)">
            {step.title}
          </span>
        </span>
        {running ? (
          <StatusMark status="running" />
        ) : (
          step.missing && <Codicon className="shrink-0 text-(--ui-yellow)" name="warning" size="0.875rem" />
        )}
      </span>
      <span className="line-clamp-2 text-[0.75rem] leading-[1.45] text-(--ui-text-secondary)">{step.detail}</span>
    </button>
  )
}

/** Run or Stop, Pause or Resume, and Delete: what the list's menu offers, as the bar's own controls. */
function RoutineTools({ flush, routine }: { flush: () => Promise<boolean>; routine: RoutineEntry }) {
  const [open, setOpen] = useState(false)
  const find = (...ids: RoutineEntryAction['id'][]) => routine.actions.find(action => ids.includes(action.id))
  const run = find('run', 'stop')
  const toggle = find('toggle')
  const remove = find('delete')

  return (
    <>
      {toggle && (
        <button
          aria-label={toggle.label}
          className={TOOL_BTN}
          disabled={toggle.disabled}
          onClick={toggle.run}
          type="button"
        >
          <Codicon name={toggle.icon} size="0.8125rem" />
          <span className="wf-compact-hide">{toggle.label}</span>
        </button>
      )}
      {run && (
        <button
          aria-label={run.label}
          className={cn(TOOL_PRIMARY, 'rounded-[7px] disabled:opacity-50')}
          disabled={run.disabled}
          // The run reads the routine as stored: what was just typed goes first.
          onClick={() => void flush().then(run.run)}
          type="button"
        >
          <Codicon name={run.icon} size="0.8125rem" />
          <span className="wf-run-label">{run.label}</span>
        </button>
      )}
      {remove && (
        <Popover onOpenChange={setOpen} open={open}>
          <PopoverTrigger asChild>
            <IconButton icon="ellipsis" label={COPY.toolbar.more} />
          </PopoverTrigger>
          <PopoverContent align="end" className="w-56 p-1">
            <MenuItem
              danger
              icon={<Codicon name={remove.icon} size="0.875rem" />}
              onClick={() => {
                setOpen(false)
                remove.run()
              }}
            >
              {remove.label}
            </MenuItem>
          </PopoverContent>
        </Popover>
      )}
    </>
  )
}

/** The Settings tab: every part of the routine in one form, in the order of the board's steps. */
function RoutineSettings({ onStep, view }: { onStep: (id: StepId | null) => void; view: RoutineEditorView }) {
  const texts = COPY.automations.simple

  const part = (id: StepId, title: string) => (
    <Section data-routine-step={id} onFocus={() => onStep(id)} title={title}>
      {view.sections[id]}
    </Section>
  )

  return (
    <>
      <Section>
        <div className="flex items-center gap-3">
          <KindTile icon="clock" size="lg" tone={KIND_TONE.trigger} />
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="text-[0.875rem] font-medium text-(--ui-text-primary)">{COPY.automations.start.job}</span>
            <span className={HINT}>{texts.hint}</span>
          </div>
          {view.status}
        </div>
        {view.starters.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {view.starters.map(starter => (
              <button
                aria-pressed={starter.active}
                className={cn(
                  BTN,
                  'min-w-0 flex-1 shrink px-2 text-[0.75rem]',
                  starter.active && 'border-(--ui-accent)'
                )}
                key={starter.id}
                onClick={starter.run}
                type="button"
              >
                <Codicon className="shrink-0" name={starter.icon} size="0.8125rem" />
                <span className="truncate">{starter.label}</span>
              </button>
            ))}
          </div>
        )}
        {view.templates ?? view.sections.about}
      </Section>
      {!view.templates && (
        <>
          {part('when', texts.when)}
          {part('task', texts.what)}
          {part('results', texts.results)}
          <Section onFocus={() => onStep(null)}>{view.sections.advanced}</Section>
        </>
      )}
    </>
  )
}

function RoutineLayout({
  corner,
  onMade,
  routine,
  switcher,
  view
}: {
  corner: ReactNode
  onMade: (detail: WorkflowDetail) => void
  routine: null | RoutineEntry
  switcher: (title: SwitcherTitle) => ReactNode
  view: RoutineEditorView
}) {
  const [tab, setTab] = useState<Tab>('settings')
  const [step, setStep] = useState<null | StepId>(null)
  const body = useRef<HTMLDivElement>(null)

  const tabs: AsideTab<Tab>[] = [
    { icon: 'settings-gear', id: 'settings', label: COPY.toolbar.settings },
    { disabled: view.creating, icon: 'play-circle', id: 'runs', label: COPY.toolbar.runs }
  ]

  // A step on the board opens its settings, as on a workflow; here they are one form, so it goes to them.
  const openStep = (id: StepId) => {
    setTab('settings')
    setStep(id)
    requestAnimationFrame(() => {
      const section = body.current?.querySelector(`[data-routine-step="${id}"]`)
      section?.scrollIntoView({ block: 'start' })
      section?.querySelector<HTMLElement>('textarea, [role="combobox"], input')?.focus({ preventScroll: true })
    })
  }

  return (
    <div className="wf-editor flex h-full min-w-0 flex-1 flex-col">
      <WorkspacePageHeaderControl bare id="workflows:topbar">
        <header className="wf-top" data-nodrag="">
          {switcher({ name: view.name || COPY.newRoutine, onRename: view.rename })}
          <SaveBadge state={view.saveState} />
          <span className="flex-1" />
          {routine && <RoutineTools flush={view.flush} routine={routine} />}
        </header>
      </WorkspacePageHeaderControl>
      <div className="wf-body flex min-h-0 flex-1" ref={body}>
        <div className="wf-main relative flex min-w-0 flex-1 flex-col">
          <div className="wf-canvas relative min-h-0 min-w-0 flex-1 overflow-hidden">
            <FramedBoard>
              <div className="wf-routine-flow">
                {view.steps.map((item, index) => (
                  <div className="wf-routine-slot" key={item.id}>
                    {index > 0 && <span aria-hidden className="wf-routine-link" />}
                    <StepCard
                      onSelect={() => openStep(item.id)}
                      running={item.id === 'task' && routine?.status === 'running'}
                      selected={step === item.id}
                      step={item}
                    />
                  </div>
                ))}
              </div>
            </FramedBoard>
            <div className="wf-overlay absolute top-3 left-3 z-10">{corner}</div>
            {/* Said instead of filled in: a new routine is made from the words, an open one changed and saved. */}
            <AssistBar current={null} onCreated={onMade} routine={view} />
          </div>
        </div>
        <Aside footer={view.footer} onTab={setTab} tab={tab} tabs={tabs}>
          {view.problem}
          {tab === 'settings' ? <RoutineSettings onStep={setStep} view={view} /> : view.runs}
        </Aside>
      </div>
    </div>
  )
}

/** `routine`, or a new one for null, in the open workflow's place. */
export function RoutineView({
  corner,
  onMade,
  routine,
  switcher
}: {
  corner: ReactNode
  /** A new workflow the chat bar made. */
  onMade: (detail: WorkflowDetail) => void
  routine: null | RoutineEntry
  switcher: (title: SwitcherTitle) => ReactNode
}) {
  return useRoutinesWorkspace().editor(routine, view => (
    <RoutineLayout corner={corner} onMade={onMade} routine={routine} switcher={switcher} view={view} />
  ))
}
