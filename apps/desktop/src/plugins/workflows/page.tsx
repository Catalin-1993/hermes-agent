/**
 * The Workflows page: the open workflow across the whole page, its toolbar in the app's top bar, and
 * every other workflow behind "Workflows ▾" at the start of it (workflow-switcher.tsx). With none
 * yet, the page explains what a workflow is and makes the first.
 */

import './workflows.css'

import { cn, Codicon, host, useQuery, useQueryClient, useValue } from '@hermes/plugin-sdk'
import { type ReactNode, useState } from 'react'

import { createWorkflow, fetchWorkflow, fetchWorkflows, keys, type WorkflowDetail, type WorkflowSummary } from './api'
import { useDefaultAsideOnOpen } from './aside-resize'
import { AssistBar } from './assist-bar'
import { $openWorkflowId } from './automate-card'
import { COPY, useWorkflowsLanguage } from './copy'
import { EditorView } from './editor-view'
import { ImportButton } from './import-button'
import { createScheduledJob } from './scheduled-job'
import { BTN_GHOST, DISPLAY, KindTile } from './ui'
import { type SwitcherTitle, WorkflowSwitcher } from './workflow-switcher'

const errorText = (error: unknown) => (error instanceof Error ? error.message : String(error))

/** One way to start, as a card: the simple scheduled job comes first and is the recommended one. */
function StartCard({
  hint,
  icon,
  onClick,
  recommended,
  title,
  tone
}: {
  hint: string
  icon: string
  onClick: () => void
  recommended?: boolean
  title: string
  tone: string
}) {
  return (
    <button
      className={cn(
        'group flex min-w-0 flex-1 cursor-pointer flex-col gap-3 rounded-[14px] border p-4 text-left transition-colors',
        recommended
          ? 'border-[color-mix(in_srgb,var(--ui-accent)_45%,var(--card-stroke))] bg-[color-mix(in_srgb,var(--ui-accent)_6%,var(--card-surface))] hover:border-(--ui-accent)'
          : 'border-(--card-stroke) bg-(--card-surface) hover:border-(--ui-text-quaternary)'
      )}
      onClick={onClick}
      type="button"
    >
      <span className="flex items-center justify-between gap-2">
        <KindTile icon={icon} size="lg" tone={tone} />
        {recommended && (
          <span className="rounded-full bg-[color-mix(in_srgb,var(--ui-accent)_14%,transparent)] px-2 py-0.5 text-[0.65625rem] font-medium text-(--ui-accent)">
            {COPY.automations.start.recommended}
          </span>
        )}
      </span>
      <span className="flex flex-col gap-1">
        <span className="text-[0.9375rem] font-medium text-(--ui-text-primary)">{title}</span>
        <span className="text-[0.78125rem] leading-relaxed text-(--ui-text-tertiary)">{hint}</span>
      </span>
    </button>
  )
}

/** The page with no automation yet: the two ways to start, and the chat bar to just say what you want. */
function Start({
  onCreate,
  onCreateScheduled,
  onImported,
  onMade
}: {
  onCreate: () => void
  onCreateScheduled: () => void
  onImported: (detail: WorkflowDetail) => void
  onMade: (detail: WorkflowDetail) => void
}) {
  const texts = COPY.automations.start

  return (
    <div className="flex h-full flex-col">
      <div className="flex min-h-0 flex-1 items-center justify-center overflow-y-auto p-8">
        <div className="flex w-full max-w-xl flex-col items-center gap-6 text-center">
          <div className="flex flex-col items-center gap-2">
            <h1 className={cn(DISPLAY, 'm-0 text-[2.125rem] leading-[1.05] text-(--ui-text-primary)')}>{texts.title}</h1>
            <p className="m-0 max-w-md text-[0.875rem] leading-relaxed text-(--ui-text-secondary)">{texts.hint}</p>
          </div>
          <div className="flex w-full flex-col gap-3 sm:flex-row">
            <StartCard
              hint={texts.jobHint}
              icon="clock"
              onClick={onCreateScheduled}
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
          </div>
          <ImportButton className={cn(BTN_GHOST, 'h-8 px-3 text-[0.75rem]')} onImported={onImported}>
            <Codicon name="cloud-upload" size="0.8125rem" />
            {COPY.files.import}
          </ImportButton>
        </div>
      </div>
      <div className="mx-auto w-full max-w-3xl shrink-0 px-4 pt-2 pb-4">
        <AssistBar current={null} onCreated={onMade} />
      </div>
    </div>
  )
}

function OpenWorkflow({
  id,
  onDeleted,
  onMade,
  onOpen,
  switcher
}: {
  id: string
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
    return <div className="flex-1" />
  }

  return (
    <EditorView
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

export function WorkflowsPage() {
  // First, so every word below is already in the app's language; the tree is keyed on it, so a
  // language switch redraws the whole page (the open workflow and the list stay as they were).
  const language = useWorkflowsLanguage()
  const queryClient = useQueryClient()

  useDefaultAsideOnOpen()

  const {
    data: workflows,
    error,
    isLoading
  } = useQuery({ queryFn: fetchWorkflows, queryKey: keys.list, refetchInterval: 30_000 })

  const openId = useValue($openWorkflowId)
  const setOpenId = (id: null | string) => $openWorkflowId.set(id)

  const current = openId && workflows?.some(w => w.id === openId) ? openId : (workflows?.[0]?.id ?? null)

  const open = (workflow: WorkflowDetail | WorkflowSummary) => {
    if ('nodes' in workflow) {
      queryClient.setQueryData(keys.workflow(workflow.id), workflow)
    }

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

  const create = () => made(createWorkflow(COPY.newWorkflow))
  // Made by the chat bar: already stored, so the list learns of it before the page opens it.
  const madeElsewhere = (detail: WorkflowDetail) => void made(Promise.resolve(detail))
  // A simple scheduled job: a schedule and one agent step, opened on the canvas like any workflow.
  const createScheduled = () => made(createScheduledJob(COPY.scheduledJobName))

  if (!isLoading && !error && !workflows?.length) {
    return (
      <div className="h-full bg-(--ui-surface-background)" data-workflows="" key={language}>
        <Start
          onCreate={() => void create()}
          onCreateScheduled={() => void createScheduled()}
          onImported={open}
          onMade={madeElsewhere}
        />
      </div>
    )
  }

  const switcher = (title: null | SwitcherTitle) => (
    <WorkflowSwitcher
      currentId={current}
      onCreate={() => void create()}
      onCreateScheduled={() => void createScheduled()}
      onDeleted={id => id === current && setOpenId(null)}
      onOpen={open}
      title={title}
      workflows={workflows ?? []}
    />
  )

  return (
    <div className="flex h-full overflow-hidden bg-(--ui-surface-background)" data-workflows="" key={language}>
      <main className="flex min-w-0 flex-1">
        {current ? (
          <OpenWorkflow
            id={current}
            key={current}
            onDeleted={() => setOpenId(null)}
            onMade={madeElsewhere}
            onOpen={open}
            switcher={switcher}
          />
        ) : (
          <div className="m-auto flex flex-col items-center gap-3">
            {switcher(null)}
            <p className="m-0 text-[0.8125rem] text-(--ui-text-tertiary)">
              {error ? COPY.page.loadFailed : COPY.page.pick}
            </p>
          </div>
        )}
      </main>
    </div>
  )
}
