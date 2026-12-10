// @vitest-environment jsdom
import { QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { routinesCopy } from '@/app/routines/routines-copy'
import { closeRoutineSheet, selectRoutine } from '@/app/routines/routines-store'
import type * as HermesApi from '@/hermes'
import type { CronJob, ProfileInfo } from '@/hermes'
import { queryClient } from '@/lib/query-client'
import { setCronJobs } from '@/store/cron'
import { $profiles } from '@/store/profile'
import { $shellChoice } from '@/store/shell-variant'

import type * as WorkflowsApi from './api'
import { $openWorkflowId } from './automate-card'
import { COPY } from './copy'
import { WorkflowsPage } from './page'

const rest = vi.hoisted(() => ({
  getAutomationBlueprints: vi.fn(async () => ({ blueprints: [] })),
  getCronJobRuns: vi.fn(async () => []),
  getCronJobs: vi.fn(),
  getOwnerCronDeliveryTargets: vi.fn(async () => []),
  triggerCronJob: vi.fn(),
  updateCronJob: vi.fn()
}))

const workflows = vi.hoisted(() => ({ fetchWorkflow: vi.fn(), fetchWorkflows: vi.fn() }))

vi.mock('@/hermes', async importOriginal => ({ ...(await importOriginal<typeof HermesApi>()), ...rest }))
vi.mock('./api', async importOriginal => ({ ...(await importOriginal<typeof WorkflowsApi>()), ...workflows }))
// The canvas is its own subject: here only which automation is open matters.
vi.mock('./editor-view', () => ({
  EditorView: ({
    corner,
    detail,
    switcher
  }: {
    corner: never
    detail: { name: string }
    switcher: (title: object) => never
  }) => (
    <>
      {switcher({ name: detail.name, onRename: vi.fn() })}
      {corner}
      <p>canvas: {detail.name}</p>
    </>
  )
}))

const brief = {
  deliver: 'local',
  enabled: true,
  id: 'job-brief',
  name: 'Daily brief',
  next_run_at: '2099-01-01T07:00:00Z',
  profile: 'default',
  prompt: 'Brief me',
  schedule: { expr: '0 7 * * *', kind: 'cron' },
  state: 'scheduled'
} as CronJob

/** The cron job a workflow's own schedule makes (plugins/workflows/core/schedule.py). */
const clockOfWorkflow = {
  ...brief,
  id: 'job-wf',
  name: 'Workflow: Invoices',
  no_agent: true,
  script: 'workflow_wf1.py'
} as CronJob

const invoices = { id: 'wf1', last_run: null, name: 'Invoices', steps: 3, trigger: 'manual', updated_at: 1 }

function show({ jobs, flows }: { flows: object[]; jobs: CronJob[] }) {
  setCronJobs(jobs)
  rest.getCronJobs.mockResolvedValue(jobs)
  workflows.fetchWorkflows.mockResolvedValue(flows)
  workflows.fetchWorkflow.mockResolvedValue({ ...invoices, nodes: [] })

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <WorkflowsPage />
      </MemoryRouter>
    </QueryClientProvider>
  )
}

const openList = () => fireEvent.click(screen.getByRole('button', { name: COPY.page.openList }))

beforeEach(() => {
  $shellChoice.set(true)
  $profiles.set([{ name: 'default' }] as ProfileInfo[])
})

afterEach(() => {
  cleanup()
  queryClient.clear()
  closeRoutineSheet()
  selectRoutine(null)
  setCronJobs([])
  $openWorkflowId.set(null)
  $shellChoice.set(null)
  vi.clearAllMocks()
})

describe('routines on the Automations page', () => {
  it('starts one from the empty page, in the app’s own create sheet', async () => {
    show({ flows: [], jobs: [] })
    fireEvent.click(await screen.findByRole('button', { name: new RegExp(`^${COPY.automations.start.recommended}`) }))

    expect(await screen.findByRole('dialog', { name: routinesCopy('en').createTitle })).toBeTruthy()
  })

  it('lists routines with the workflows, without the job behind a workflow’s own schedule', async () => {
    show({ flows: [invoices], jobs: [brief, clockOfWorkflow] })
    await screen.findByText('canvas: Invoices')
    openList()
    const list = await screen.findByRole('dialog')

    expect(within(list).getByText('Invoices')).toBeTruthy()
    expect(within(list).getByText('Daily brief')).toBeTruthy()
    expect(within(list).queryByText(/^Workflow:/)).toBeNull()

    fireEvent.change(within(list).getByPlaceholderText(COPY.page.search), { target: { value: 'brief' } })
    expect(within(list).queryByText('Invoices')).toBeNull()
  })

  it('opens a routine in the canvas’s place, and a workflow takes it back', async () => {
    show({ flows: [invoices], jobs: [brief] })
    await screen.findByText('canvas: Invoices')
    openList()
    fireEvent.click(await screen.findByText('Daily brief'))

    expect(await screen.findByRole('heading', { level: 1, name: /Daily brief/ })).toBeTruthy()
    expect(screen.queryByText('canvas: Invoices')).toBeNull()
    expect(screen.getByRole('button', { name: COPY.newRoutine })).toBeTruthy()

    openList()
    fireEvent.click(await screen.findByText('Invoices'))
    expect(await screen.findByText('canvas: Invoices')).toBeTruthy()
  })

  it('shows the first routine when there is no workflow, and renames it from the title', async () => {
    rest.updateCronJob.mockResolvedValue(brief)
    show({ flows: [], jobs: [brief] })
    await screen.findByRole('heading', { level: 1, name: /Daily brief/ })

    fireEvent.doubleClick(screen.getByRole('button', { name: COPY.page.openList }))
    const field = screen.getByRole('textbox', { name: COPY.toolbar.rename })
    fireEvent.change(field, { target: { value: 'Morning news' } })
    await act(async () => fireEvent.keyDown(field, { key: 'Enter' }))

    await waitFor(() =>
      expect(rest.updateCronJob).toHaveBeenCalledWith('job-brief', { name: 'Morning news' }, { profile: 'default' })
    )
  })
})
