/**
 * The Workflows page: the open workflow across the whole page, its toolbar in the app's top bar, and
 * every other workflow behind "Workflows ▾" at the start of it (workflow-switcher.tsx). With none
 * yet, the page explains what a workflow is and makes the first.
 */

import './workflows.css'

import { cn, Codicon, host, useQuery, useQueryClient, useValue } from '@hermes/plugin-sdk'
import { type ReactNode, useState } from 'react'

import { createWorkflow, fetchWorkflow, fetchWorkflows, keys, type WorkflowDetail, type WorkflowSummary } from './api'
import { $openWorkflowId } from './automate-card'
import { COPY, useWorkflowsLanguage } from './copy'
import { EditorView } from './editor-view'
import { ImportButton } from './import-button'
import { createScheduledJob } from './scheduled-job'
import { BTN, BTN_PRIMARY, DISPLAY, KindTile } from './ui'
import { type SwitcherTitle, WorkflowSwitcher } from './workflow-switcher'

const errorText = (error: unknown) => (error instanceof Error ? error.message : String(error))

function Intro({
  onCreate,
  onCreateScheduled,
  onImported
}: {
  onCreate: () => void
  onCreateScheduled: () => void
  onImported: (detail: WorkflowDetail) => void
}) {
  return (
    <div className="flex h-full items-center justify-center p-8">
      <div className="flex max-w-lg flex-col items-center gap-5 text-center">
        <div className="relative flex items-center gap-2">
          <KindTile icon="zap" size="lg" tone="var(--ui-yellow)" />
          <span className="h-px w-8 bg-(--card-stroke)" />
          <KindTile icon="hubot" size="lg" tone="var(--ui-blue)" />
          <span className="h-px w-8 bg-(--card-stroke)" />
          <KindTile icon="repo-forked" size="lg" tone="var(--ui-purple)" />
          <span className="h-px w-8 bg-(--card-stroke)" />
          <KindTile icon="send" size="lg" tone="var(--ui-green)" />
        </div>
        <h1 className={cn(DISPLAY, 'm-0 text-[2.125rem] leading-[1.05] text-(--ui-text-primary)')}>
          {COPY.page.empty}
        </h1>
        <p className="m-0 text-[0.875rem] leading-relaxed text-(--ui-text-secondary)">{COPY.page.emptyHint}</p>
        <div className="flex items-center gap-2">
          <button className={cn(BTN_PRIMARY, 'h-9 px-4')} onClick={onCreate} type="button">
            <Codicon name="add" size="0.875rem" />
            {COPY.page.create}
          </button>
          <button className={cn(BTN, 'h-9 px-4')} onClick={onCreateScheduled} type="button">
            <Codicon name="clock" size="0.875rem" />
            {COPY.newScheduledJob}
          </button>
          <ImportButton className={cn(BTN, 'h-9 px-4')} onImported={onImported}>
            <Codicon name="cloud-upload" size="0.875rem" />
            {COPY.files.import}
          </ImportButton>
        </div>
        <ul className="m-0 flex list-none flex-col gap-1.5 p-0 text-left">
          {COPY.page.when.map(line => (
            <li className="flex gap-2 text-[0.75rem] leading-relaxed text-(--ui-text-tertiary)" key={line}>
              <Codicon className="mt-0.5 shrink-0" name="lightbulb" size="0.75rem" />
              {line}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

function OpenWorkflow({
  id,
  onDeleted,
  onOpen,
  switcher
}: {
  id: string
  onDeleted: () => void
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
  // A simple scheduled job: a schedule and one agent step, opened on the canvas like any workflow.
  const createScheduled = () => made(createScheduledJob(COPY.scheduledJobName))

  if (!isLoading && !error && !workflows?.length) {
    return (
      <div className="h-full bg-(--ui-surface-background)" data-workflows="" key={language}>
        <Intro onCreate={() => void create()} onCreateScheduled={() => void createScheduled()} onImported={open} />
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
