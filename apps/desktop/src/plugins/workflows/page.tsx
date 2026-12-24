/**
 * The Workflows page: the open workflow across the whole page, its toolbar in the app's top bar, and
 * every other workflow behind "Automations ▾" at the start of it (workflow-switcher.tsx). Under the title, on
 * the board, New routine, New workflow and Teach a task; along the bottom, floating over the board, the chat bar. With
 * nothing begun yet, the page offers the three as large cards. Teaching a task happens here too (teach.tsx). A routine (one agent task on a
 * schedule) opens in the same place, on the same board and panel (routine-view.tsx).
 */

import './workflows.css'

import {
  cn,
  Codicon,
  host,
  RoutinesWorkspace,
  Tip,
  useQuery,
  useQueryClient,
  useRoutinesWorkspace,
  useValue,
  WorkspacePageHeaderControl
} from '@hermes/plugin-sdk'
import { type ReactNode, useState } from 'react'

import { createWorkflow, fetchWorkflow, fetchWorkflows, keys, type WorkflowDetail, type WorkflowSummary } from './api'
import { Aside } from './aside'
import { useDefaultAsideOnOpen } from './aside-resize'
import { $model, AssistBar } from './assist-bar'
import { $openWorkflowId } from './automate-card'
import { $boardView, gridAt } from './board'
import { COPY, NEW_WORKFLOW_NAMES, useWorkflowsLanguage } from './copy'
import { EditorView } from './editor-view'
import { ImportButton } from './import-button'
import { RoutineView } from './routine-view'
import { $showing, startLesson, TeachPanel, TeachWays } from './teach'
import { BTN, BTN_GHOST, DISPLAY, KindTile } from './ui'
import { type SwitcherTitle, WorkflowSwitcher } from './workflow-switcher'

const errorText = (error: unknown) => (error instanceof Error ? error.message : String(error))

interface StartCardProps {
  hint: string
  icon: string
  recommended?: boolean
  title: string
  tone: string
}

const START_CARD =
  'wf-start-card flex min-w-0 flex-1 flex-col gap-4 rounded-[16px] border border-(--card-stroke) bg-(--card-surface) p-5 text-left'

/** What a way to start is: its icon, its name, and what comes of it. */
function StartCardBody({ hint, icon, recommended, title, tone }: StartCardProps) {
  return (
    <>
      <span className="wf-start-head flex items-center justify-between gap-2">
        <KindTile icon={icon} size="xl" tone={tone} />
        {recommended && (
          <span className="wf-start-chip rounded-full bg-[color-mix(in_srgb,var(--ui-accent)_14%,transparent)] px-2 py-0.5 text-[0.65625rem] font-medium text-(--ui-accent)">
            {COPY.automations.start.recommended}
          </span>
        )}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="text-[1.0625rem] font-medium text-(--ui-text-primary)">{title}</span>
        <span className="text-[0.78125rem] leading-relaxed text-(--ui-text-tertiary)">{hint}</span>
      </span>
    </>
  )
}

/** One way to start, as a card: the routine comes first and is the recommended one. */
function StartCard({ onClick, ...body }: StartCardProps & { onClick: () => void }) {
  return (
    <button
      className={cn(
        START_CARD,
        'wf-start-pick cursor-pointer transition-colors',
        body.recommended
          ? 'border-[color-mix(in_srgb,var(--ui-accent)_45%,var(--card-stroke))] bg-[color-mix(in_srgb,var(--ui-accent)_6%,var(--card-surface))] hover:border-(--ui-accent)'
          : 'hover:border-(--ui-text-quaternary)'
      )}
      onClick={onClick}
      type="button"
    >
      <StartCardBody {...body} />
    </button>
  )
}

/** Teaching starts one of two ways, so its card is no button: it holds one for each. */
function TeachCard() {
  return (
    <div aria-label={COPY.teach.title} className={START_CARD} role="group">
      <StartCardBody hint={COPY.teach.hint} icon="mortar-board" title={COPY.teach.title} tone="var(--ui-blue)" />
      <span className="wf-teach-ways flex flex-col gap-2">
        <TeachWays className={cn(BTN, 'w-full min-w-0 shrink justify-start')} />
      </span>
    </div>
  )
}

/** Over the canvas, right under the page title: a new routine (first, the simple one), a new workflow, or a task
 *  taught to the agent. */
function NewButtons({ onCreate, onCreateRoutine }: { onCreate: () => void; onCreateRoutine: () => void }) {
  const float =
    'wf-float inline-flex h-[2.125rem] shrink-0 rounded-[10px] border border-(--card-stroke) bg-(--wf-panel) text-[0.8125rem] font-medium text-(--ui-text-secondary) shadow-(--card-shadow)'

  const button = cn(
    float,
    'cursor-pointer items-center gap-2 px-3 transition-colors hover:border-(--ui-text-quaternary) hover:text-(--ui-text-primary)'
  )

  return (
    <div className="flex items-center gap-1.5">
      <Tip label={COPY.newRoutine}>
        <button aria-label={COPY.newRoutine} className={button} onClick={onCreateRoutine} type="button">
          <Codicon className="text-(--ui-yellow)" name="clock" size="0.9375rem" />
          <span className="wf-new-label">{COPY.newRoutine}</span>
        </button>
      </Tip>
      <Tip label={COPY.newWorkflow}>
        <button aria-label={COPY.newWorkflow} className={button} onClick={onCreate} type="button">
          <Codicon className="text-(--ui-purple)" name="type-hierarchy-sub" size="0.9375rem" />
          <span className="wf-new-label">{COPY.newWorkflow}</span>
        </button>
      </Tip>
      <div aria-label={COPY.teach.title} className={cn(float, 'items-center p-0.5')} role="group">
        <span className="flex items-center gap-2 pr-1.5 pl-2.5">
          <Codicon className="text-(--ui-blue)" name="mortar-board" size="0.9375rem" />
          <span className="wf-new-label">{COPY.teach.title}</span>
        </span>
        <TeachWays
          className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[7px] px-2 text-(--ui-text-secondary) transition-colors hover:bg-(--card-well) hover:text-(--ui-text-primary)"
          labelClassName="wf-way-label"
        />
      </div>
    </div>
  )
}

/** Nothing begun yet: the three ways to start, large, and the chat bar to just say what you want. */
function Start({
  onCreate,
  onCreateRoutine,
  onImported,
  onMade,
  switcher
}: {
  onCreate: () => void
  onCreateRoutine: () => void
  onImported: (detail: WorkflowDetail) => void
  onMade: (detail: WorkflowDetail) => void
  /** The way to the automations there are, for the top bar. */
  switcher: ReactNode
}) {
  const texts = COPY.automations.start

  return (
    <div className="wf-board wf-start relative h-full min-w-0 flex-1" style={gridAt($boardView.get())}>
      {switcher && (
        <WorkspacePageHeaderControl bare id="workflows:topbar">
          <header className="wf-top" data-nodrag="">
            {switcher}
          </header>
        </WorkspacePageHeaderControl>
      )}
      <div className="flex h-full overflow-y-auto px-8 pt-8 pb-36">
        <div className="m-auto flex w-full max-w-4xl flex-col items-center gap-7 text-center">
          <div className="flex flex-col items-center gap-2">
            <h1 className={cn(DISPLAY, 'm-0 text-[2.125rem] leading-[1.05] text-(--ui-text-primary)')}>
              {texts.title}
            </h1>
            <p className="m-0 max-w-md text-[0.875rem] leading-relaxed text-(--ui-text-secondary)">{texts.hint}</p>
          </div>
          <div className="wf-start-cards flex w-full gap-3">
            <StartCard
              hint={texts.jobHint}
              icon="clock"
              onClick={onCreateRoutine}
              recommended
              title={texts.job}
              tone="var(--ui-yellow)"
            />
            <StartCard
              hint={texts.workflowHint}
              icon="type-hierarchy-sub"
              onClick={onCreate}
              title={texts.workflow}
              tone="var(--ui-purple)"
            />
            <TeachCard />
          </div>
          <ImportButton className={cn(BTN_GHOST, 'h-8 w-auto gap-1.5 px-3 text-[0.8125rem]')} onImported={onImported}>
            <Codicon name="cloud-upload" size="0.8125rem" />
            {COPY.files.import}
          </ImportButton>
        </div>
      </div>
      {/* The bar floats over the board, which runs on under it, as on an open automation. */}
      <AssistBar current={null} onCreated={onMade} />
    </div>
  )
}

/** A workflow still being read: the page stands as it will, so opening one never blinks. */
function Opening({
  corner,
  name,
  onMade,
  switcher
}: {
  corner: ReactNode
  name: string
  onMade: (detail: WorkflowDetail) => void
  switcher: (title: SwitcherTitle) => ReactNode
}) {
  return (
    <div className="wf-editor flex h-full min-w-0 flex-1 flex-col">
      <WorkspacePageHeaderControl bare id="workflows:topbar">
        <header className="wf-top" data-nodrag="">
          {switcher({ name, onRename: () => undefined })}
        </header>
      </WorkspacePageHeaderControl>
      <div className="wf-body flex min-h-0 flex-1">
        <div className="wf-main relative flex min-w-0 flex-1 flex-col">
          <div className="wf-board relative min-h-0 min-w-0 flex-1 overflow-hidden" style={gridAt($boardView.get())}>
            <div className="wf-overlay absolute top-3 left-3 z-10">{corner}</div>
            <AssistBar current={null} onCreated={onMade} />
          </div>
        </div>
        <Aside onTab={() => undefined} tab="" tabs={[]}>
          {null}
        </Aside>
      </div>
    </div>
  )
}

function OpenWorkflow({
  corner,
  id,
  name,
  onDeleted,
  onMade,
  onOpen,
  switcher
}: {
  corner: ReactNode
  id: string
  /** As the list knows it, until the workflow itself is read. */
  name: string
  onDeleted: () => void
  /** A new workflow the chat bar made. */
  onMade: (detail: WorkflowDetail) => void
  onOpen: (detail: WorkflowDetail) => void
  switcher: (title: SwitcherTitle) => ReactNode
}) {
  const { data, error } = useQuery({
    queryFn: () => fetchWorkflow(id),
    queryKey: keys.workflow(id),
    staleTime: Infinity
  })

  // A restored version comes back as a new document: the editor starts again from it.
  const [generation, setGeneration] = useState(0)

  if (error) {
    return <p className="m-auto text-[0.8125rem] text-(--ui-red)">{errorText(error)}</p>
  }

  if (!data) {
    return <Opening corner={corner} name={name} onMade={onMade} switcher={switcher} />
  }

  return (
    <EditorView
      corner={corner}
      detail={data}
      key={`${id}:${generation}`}
      onDeleted={onDeleted}
      onMade={onMade}
      onOpen={detail => {
        if (detail.id === id) {
          setGeneration(g => g + 1)
        }

        onOpen(detail)
      }}
      switcher={switcher}
    />
  )
}

/** "<name> deleted." with Undo, floating over whatever the page shows next. */
function DeletedNotice() {
  return (
    <div className="wf-notice wf-overlay absolute top-14 left-1/2 z-20 max-w-sm -translate-x-1/2">
      {useRoutinesWorkspace().deletedNotice}
    </div>
  )
}

/** A workflow's own schedule is a scheduled job too (core/schedule.py): it belongs to its workflow, not here. */
const isWorkflowSchedule = (job: { no_agent?: boolean; script?: null | string }) =>
  Boolean(job.no_agent && job.script?.startsWith('workflow_'))

export function WorkflowsPage() {
  return (
    <RoutinesWorkspace hides={isWorkflowSchedule}>
      <Automations />
    </RoutinesWorkspace>
  )
}

/** A new workflow nobody has touched: its first version, never run, still under the name it was made with. */
const isBlankDraft = ({ last_run, name, trigger, version }: WorkflowSummary) =>
  version === 1 && !last_run && trigger === 'manual' && NEW_WORKFLOW_NAMES.has(name)

/** No automation at all, or none picked and the latest is a draft nobody has touched. */
const nothingBegun = (taken: readonly unknown[], flow: undefined | WorkflowSummary, picked: null | string) =>
  !taken.some(Boolean) && (!flow || (!picked && isBlankDraft(flow)))

function Automations() {
  // First, so every word below is already in the app's language; the tree is keyed on it, so a
  // language switch redraws the whole page (the open workflow and the list stay as they were).
  const language = useWorkflowsLanguage()
  const queryClient = useQueryClient()

  useDefaultAsideOnOpen()

  const showing = useValue($showing)

  const {
    data: workflows,
    error,
    isLoading
  } = useQuery({ queryFn: fetchWorkflows, queryKey: keys.list, refetchInterval: 30_000 })

  const { close: closeRoutine, create: createRoutine, creating, loading, routines, shown } = useRoutinesWorkspace()
  const openId = useValue($openWorkflowId)
  const setOpenId = (id: null | string) => $openWorkflowId.set(id)

  const openFlow = workflows?.find(w => w.id === openId) ?? workflows?.[0]
  const current = openFlow?.id ?? null
  // One thing is open at a time: a new routine, the routine that was picked, else a workflow, else the first routine.
  const routine = creating ? null : (shown ?? (current || isLoading ? null : (routines[0] ?? null)))

  const starting = nothingBegun([isLoading, loading, creating, error, routine], openFlow, openId)

  const open = (workflow: WorkflowDetail | WorkflowSummary) => {
    if ('nodes' in workflow) {
      queryClient.setQueryData(keys.workflow(workflow.id), workflow)
    }

    closeRoutine()
    setOpenId(workflow.id)
  }

  const made = async (making: Promise<WorkflowDetail>) => {
    try {
      const detail = await making
      await queryClient.invalidateQueries({ queryKey: keys.list })
      open(detail)
    } catch (e) {
      host.notify({ kind: 'error', message: errorText(e) })
    }
  }

  // One blank draft is enough: it is opened again instead of making the next.
  const create = () => {
    const blank = workflows?.find(isBlankDraft)

    return blank ? open(blank) : void made(createWorkflow(COPY.newWorkflow))
  }

  // Made by the chat bar: already stored, so the list learns of it before the page opens it.
  const madeElsewhere = (detail: WorkflowDetail) => void made(Promise.resolve(detail))

  const switcher = (title: null | SwitcherTitle) => (
    <WorkflowSwitcher
      currentKey={creating || starting ? null : (routine?.key ?? current)}
      onDeleted={id => id === current && setOpenId(null)}
      onOpen={open}
      routines={routines}
      title={title}
      workflows={workflows ?? []}
    />
  )

  const newButtons = <NewButtons onCreate={create} onCreateRoutine={createRoutine} />

  return (
    <div
      className="wf-page relative h-full overflow-hidden bg-(--ui-surface-background)"
      data-showing={showing || undefined}
      data-workflows=""
      key={language}
    >
      <div className="wf-body flex h-full">
        <main className="flex min-w-0 flex-1">
          {starting ? (
            <Start
              onCreate={create}
              onCreateRoutine={createRoutine}
              onImported={open}
              onMade={madeElsewhere}
              // With nothing at all there is nothing to switch to.
              switcher={workflows?.length || routines.length ? switcher(null) : null}
            />
          ) : creating || routine ? (
            <RoutineView
              corner={newButtons}
              key={routine?.key ?? 'new'}
              onMade={madeElsewhere}
              routine={routine}
              switcher={switcher}
            />
          ) : openFlow ? (
            <OpenWorkflow
              corner={newButtons}
              id={openFlow.id}
              key={openFlow.id}
              name={openFlow.name}
              onDeleted={() => setOpenId(null)}
              onMade={madeElsewhere}
              onOpen={open}
              switcher={switcher}
            />
          ) : (
            <div className="m-auto flex flex-col items-center gap-3">
              {switcher(null)}
              {newButtons}
              <p className="m-0 text-[0.8125rem] text-(--ui-text-tertiary)">
                {error ? COPY.page.loadFailed : COPY.page.pick}
              </p>
            </div>
          )}
        </main>
        {showing && <TeachPanel onRecorded={request => void startLesson(request, $model.get())} />}
      </div>
      <DeletedNotice />
    </div>
  )
}
