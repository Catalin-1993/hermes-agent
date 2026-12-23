// @vitest-environment jsdom
import { host } from '@hermes/plugin-sdk'
import { QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { routinesCopy } from '@/app/routines/routines-copy'
import { closeRoutineSheet, selectRoutine } from '@/app/routines/routines-store'
import type * as HermesApi from '@/hermes'
import type { CronJob, ProfileInfo } from '@/hermes'
import { en } from '@/i18n/en'
import { queryClient } from '@/lib/query-client'
import { setCronJobs } from '@/store/cron'
import { $profiles } from '@/store/profile'
import { $shellChoice } from '@/store/shell-variant'

import type * as WorkflowsApi from './api'
import { $openWorkflowId } from './automate-card'
import { COPY } from './copy'
import { WorkflowsPage } from './page'
import { $lesson, $showing } from './teach'

const rest = vi.hoisted(() => ({
  createCronJob: vi.fn(),
  getAutomationBlueprints: vi.fn(),
  getCronJobConversation: vi.fn(),
  getCronJobRuns: vi.fn(async () => []),
  getCronJobs: vi.fn(),
  getOwnerCronDeliveryTargets: vi.fn(async () => []),
  triggerCronJob: vi.fn(),
  updateCronJob: vi.fn()
}))

const workflows = vi.hoisted(() => ({
  assist: vi.fn(),
  createWorkflow: vi.fn(),
  fetchWorkflow: vi.fn(),
  fetchWorkflows: vi.fn()
}))
const bar = vi.hoisted(() => ({ say: async (_words: string): Promise<unknown> => false }))

vi.mock('@/hermes', async importOriginal => ({ ...(await importOriginal<typeof HermesApi>()), ...rest }))
vi.mock('./api', async importOriginal => ({ ...(await importOriginal<typeof WorkflowsApi>()), ...workflows }))
// The chat bar's composer is its own subject: here only what a send does matters.
vi.mock('@/app/chat/composer/embedded-chat-bar', () => ({
  EmbeddedChatBar: ({ onSubmit }: { onSubmit: (words: string, chips: never[]) => Promise<unknown> }) => {
    bar.say = words => onSubmit(words, [])

    return <p>chat bar</p>
  }
}))
vi.mock('@/app/chat/right-rail/task-recorder-browser', () => ({
  TaskRecorderBrowser: ({ onRecorded }: { onRecorded: (request: string) => void }) => (
    <button onClick={() => onRecorded('/learn the steps')} type="button">
      recorded
    </button>
  )
}))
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

const words = routinesCopy('en')
const openList = () => fireEvent.click(screen.getByRole('button', { name: COPY.page.openList }))

beforeEach(() => {
  // Radix scrolls its picked option into view; jsdom has no layout to scroll.
  Element.prototype.scrollIntoView = vi.fn()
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
  it('sets up a new one in the page’s right panel, with nothing opening over the page', async () => {
    rest.createCronJob.mockResolvedValue(brief)
    show({ flows: [invoices], jobs: [] })
    await screen.findByText('canvas: Invoices')
    fireEvent.click(screen.getByRole('button', { name: COPY.newRoutine }))

    const panel = await screen.findByRole('complementary')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.queryByText('canvas: Invoices')).toBeNull()
    expect((within(panel).getByRole('tab', { name: COPY.toolbar.runs }) as HTMLButtonElement).disabled).toBe(true)

    // Nothing is made while something is missing; the panel says what.
    fireEvent.click(within(panel).getByRole('button', { name: en.cron.createAction }))
    expect(await within(panel).findByText(words.scheduleRequired)).toBeTruthy()
    expect(rest.createCronJob).not.toHaveBeenCalled()

    fireEvent.change(within(panel).getByLabelText(words.instruction), { target: { value: 'Brief me' } })
    fireEvent.click(within(panel).getByRole('combobox', { name: words.frequency }))
    fireEvent.click(await screen.findByRole('option', { name: words.frequencies.daily }))
    fireEvent.click(within(panel).getByRole('radio', { name: new RegExp(words.conversation.same) }))
    rest.getCronJobs.mockResolvedValue([brief])
    await act(async () => fireEvent.click(within(panel).getByRole('button', { name: en.cron.createAction })))

    expect(rest.createCronJob).toHaveBeenCalledWith(
      { deliver: 'conversation', prompt: 'Brief me', schedule: '0 9 * * *' },
      { profile: 'default' }
    )
    // The same panel now holds the routine that was made.
    expect(((await screen.findByLabelText(new RegExp(`^${words.name}`))) as HTMLInputElement).value).toBe('Daily brief')
  })

  it('starts one from the empty page in the same panel, and Cancel goes back', async () => {
    show({ flows: [], jobs: [] })
    const start = { name: new RegExp(`^${COPY.automations.start.recommended}`) }
    fireEvent.click(await screen.findByRole('button', start))
    fireEvent.click(within(await screen.findByRole('complementary')).getByRole('button', { name: en.common.cancel }))

    expect(await screen.findByRole('button', start)).toBeTruthy()
  })

  it('fills a new one from a template picked in the panel', async () => {
    rest.getAutomationBlueprints.mockResolvedValue({
      blueprints: [
        {
          category: 'daily',
          description: 'A short start-of-day note.',
          key: 'workday',
          prefill: { deliver: 'origin', name: 'Workday start', prompt: 'Nudge me', schedule: '0 9 * * 1-5' },
          title: 'Workday start'
        }
      ]
    })
    show({ flows: [invoices], jobs: [] })
    await screen.findByText('canvas: Invoices')
    fireEvent.click(screen.getByRole('button', { name: COPY.newRoutine }))
    fireEvent.click(await screen.findByRole('button', { name: words.template }))
    fireEvent.click(await screen.findByRole('button', { name: /Workday start/ }))

    expect((screen.getByLabelText(words.instruction) as HTMLTextAreaElement).value).toBe('Nudge me')
    expect(screen.getAllByText('Monday to Friday at 9:00 AM').length).toBeGreaterThan(0)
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

    expect(((await screen.findByLabelText(words.instruction)) as HTMLTextAreaElement).value).toBe('Brief me')
    expect(screen.queryByText('canvas: Invoices')).toBeNull()
    expect(screen.getByRole('button', { name: COPY.newRoutine })).toBeTruthy()

    openList()
    fireEvent.click(await screen.findByText('Invoices'))
    expect(await screen.findByText('canvas: Invoices')).toBeTruthy()
  })

  it('shows the first routine when there is no workflow, and saves it as it is edited', async () => {
    rest.updateCronJob.mockImplementation(async (_id: string, updates: object) => ({ ...brief, ...updates }))
    show({ flows: [], jobs: [brief] })
    const instruction = await screen.findByLabelText(words.instruction)

    // Left half-typed with a trailing space: saved trimmed, and the field keeps what was typed.
    fireEvent.change(instruction, { target: { value: 'Brief me on ' } })
    await act(async () => fireEvent.blur(instruction))
    expect(rest.updateCronJob).toHaveBeenLastCalledWith(
      'job-brief',
      expect.objectContaining({ prompt: 'Brief me on', schedule: '0 7 * * *' }),
      { profile: 'default' }
    )
    expect((instruction as HTMLTextAreaElement).value).toBe('Brief me on ')

    // An empty instruction would leave a routine that cannot run: it is refused, not saved.
    fireEvent.change(instruction, { target: { value: '' } })
    await act(async () => fireEvent.blur(instruction))
    expect(rest.updateCronJob).toHaveBeenCalledTimes(1)
    expect(screen.getByText(COPY.toolbar.saveFailed)).toBeTruthy()
  })

  it('finds the conversation its first report makes a moment after the run ended', async () => {
    const ran = { ...brief, deliver: 'conversation', last_run_at: new Date().toISOString() }
    rest.getCronJobConversation.mockResolvedValueOnce(null).mockResolvedValue({ id: 'chat-brief' })
    show({ flows: [], jobs: [ran] })

    expect(await screen.findByText(words.conversation.notStarted)).toBeTruthy()
    expect(await screen.findByRole('button', { name: words.conversation.open }, { timeout: 5_000 })).toBeTruthy()
  })

  it('renames it from the title, and saves what was typed before it runs', async () => {
    const order: string[] = []
    rest.updateCronJob.mockImplementation(async (_id: string, updates: { name: string }) => {
      order.push(updates.name)

      return { ...brief, ...updates }
    })
    rest.triggerCronJob.mockImplementation(async () => {
      order.push('run')

      return brief
    })
    show({ flows: [], jobs: [brief] })
    await screen.findByLabelText(words.instruction)

    fireEvent.doubleClick(screen.getByRole('button', { name: COPY.page.openList }))
    const field = screen.getByRole('textbox', { name: COPY.toolbar.rename })
    fireEvent.change(field, { target: { value: 'Morning news' } })
    await act(async () => fireEvent.keyDown(field, { key: 'Enter' }))
    fireEvent.change(screen.getByLabelText(new RegExp(`^${words.name}`)), { target: { value: 'Evening news' } })
    await act(async () => fireEvent.click(screen.getByRole('button', { name: words.actions.runNow })))

    await waitFor(() => expect(order).toEqual(['Morning news', 'Evening news', 'run']))
  })

  const asked = {
    agent: '',
    conversation: 'new',
    deliver: ['telegram'],
    name: 'Daily brief',
    schedule: '0 7 * * *',
    task: 'Brief me'
  }

  it('makes a routine from what is said in the chat bar of a new one, and opens it', async () => {
    rest.createCronJob.mockResolvedValue(brief)
    rest.getOwnerCronDeliveryTargets.mockResolvedValue([
      { home_env_var: null, home_target_set: true, id: 'telegram', name: 'Telegram' },
      { home_env_var: 'X', home_target_set: false, id: 'slack', name: 'Slack' }
    ] as never)
    workflows.assist.mockResolvedValue({ action: 'create', reply: 'Done: every day at 7.', routine: asked })
    show({ flows: [invoices], jobs: [] })
    await screen.findByText('canvas: Invoices')
    fireEvent.click(screen.getByRole('button', { name: COPY.newRoutine }))
    fireEvent.change(await screen.findByLabelText(words.instruction), { target: { value: 'Brief me' } })
    rest.getCronJobs.mockResolvedValue([brief])
    await act(async () => bar.say('every day at 7, on Telegram'))

    // The model was told what the form already holds and where results can really go.
    expect(workflows.assist).toHaveBeenCalledWith(
      expect.objectContaining({
        places: [{ id: 'telegram', name: 'Telegram' }],
        routine: expect.objectContaining({ making: true, schedule: '', task: 'Brief me' })
      })
    )
    expect(rest.createCronJob).toHaveBeenCalledWith(
      { deliver: 'telegram', name: 'Daily brief', prompt: 'Brief me', schedule: '0 7 * * *' },
      { profile: 'default' }
    )
    expect(await screen.findByText('Done: every day at 7.')).toBeTruthy()
    expect(((await screen.findByLabelText(new RegExp(`^${words.name}`))) as HTMLInputElement).value).toBe('Daily brief')
  })

  it('changes the open routine from the chat bar, and says so only once it is saved', async () => {
    const change = { action: 'update', reply: 'It runs at 8 now.', routine: { ...asked, schedule: '0 8 * * *' } }
    workflows.assist.mockResolvedValue(change)
    rest.updateCronJob.mockRejectedValueOnce(new Error('offline'))
    show({ flows: [], jobs: [brief] })
    await screen.findByLabelText(words.instruction)
    await act(async () => bar.say('at 8 instead'))
    expect(screen.queryByText('It runs at 8 now.')).toBeNull()

    rest.updateCronJob.mockImplementation(async (_id: string, updates: object) => ({ ...brief, ...updates }))
    await act(async () => bar.say('at 8 instead'))
    expect(rest.updateCronJob).toHaveBeenLastCalledWith(
      'job-brief',
      expect.objectContaining({ deliver: 'telegram', schedule: '0 8 * * *' }),
      { profile: 'default' }
    )
    expect(rest.createCronJob).not.toHaveBeenCalled()
    expect(await screen.findByText('It runs at 8 now.')).toBeTruthy()
  })
})

describe('Teach a task', () => {
  const learn = () =>
    vi.spyOn(host.teach, 'learn').mockResolvedValue({
      answer: Promise.resolve('Saved as weekly-report.'),
      sessionId: 'chat-1',
      stop: vi.fn()
    })

  const pick = async (way: string) => {
    fireEvent.click(await screen.findByRole('button', { name: way }))
  }

  afterEach(() => {
    $showing.set(false)
    $lesson.set(null)
  })

  it('shows it in a browser on the page, and learns what was recorded there', async () => {
    const learned = learn()

    show({ flows: [], jobs: [brief] })
    await screen.findByLabelText(words.instruction)
    await pick(COPY.teach.show)
    fireEvent.click(await screen.findByRole('button', { name: 'recorded' }))

    expect(learned).toHaveBeenCalledExactlyOnceWith('/learn the steps', expect.anything())
    expect(await screen.findByText('Saved as weekly-report.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'recorded' })).toBeNull()
    expect(screen.getByLabelText(words.instruction)).toBeTruthy()
  })

  it('describes it in the page’s own chat bar: what is sent in learn mode is learned, not made', async () => {
    const learned = learn()
    const lead = vi.spyOn(host.teach, 'describe').mockReturnValue()

    show({ flows: [], jobs: [brief] })
    await screen.findByLabelText(words.instruction)
    await pick(COPY.teach.describe)
    expect(lead).toHaveBeenCalledOnce()
    expect(screen.getByText(COPY.teach.say)).toBeTruthy()

    await act(async () => bar.say('/learn'))
    expect(learned).not.toHaveBeenCalled()
    await act(async () => bar.say('/learn how I write the weekly report'))
    expect(learned).toHaveBeenCalledExactlyOnceWith('/learn how I write the weekly report', expect.anything())
    expect(workflows.assist).not.toHaveBeenCalled()
  })
})

describe('with nothing begun', () => {
  const blank = { ...invoices, name: COPY.newWorkflow, version: 1 }

  it('offers the three ways to start, also over a draft nobody touched, and opens that draft instead of another', async () => {
    show({ flows: [blank], jobs: [] })
    expect(await screen.findByText(COPY.automations.start.title)).toBeTruthy()
    expect(screen.getByRole('button', { name: COPY.teach.describe })).toBeTruthy()
    expect(screen.getByRole('button', { name: COPY.teach.show })).toBeTruthy()

    workflows.fetchWorkflow.mockResolvedValue({ ...blank, nodes: [] })
    fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${COPY.automations.start.workflow}`) }))
    expect(await screen.findByText(`canvas: ${blank.name}`)).toBeTruthy()
    expect(workflows.createWorkflow).not.toHaveBeenCalled()
  })

  it('opens the latest automation once one was worked on', async () => {
    show({ flows: [{ ...blank, version: 2 }], jobs: [] })
    expect(await screen.findByText('canvas: Invoices')).toBeTruthy()
  })
})
