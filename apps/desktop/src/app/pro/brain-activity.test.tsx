/** Brain's Activity: what waits for you leads, what is empty is one line, and the rest waits folded under Details. */
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { RootTooltipProvider } from '@/components/ui/tooltip'
import type * as HermesApi from '@/hermes'
import type { CronJob } from '@/hermes'
import { I18nProvider } from '@/i18n'
import { en } from '@/i18n/en'
import { resolveTranslations } from '@/i18n/registry'
import type { ChatMessage } from '@/lib/chat-messages'
import { createClientSessionState } from '@/lib/chat-runtime'
import { $artifactRegistry, upsertArtifact } from '@/store/artifacts'
import { beginCronJobsRequest, commitCronJobsRequest, invalidateCronJobsRequests } from '@/store/cron'
import { _resetItemIndexForTests } from '@/store/item-index'
import { $overviewContributions } from '@/store/overview-contributions'
import { $proMode } from '@/store/pro-mode'
import { clearApprovalRequest, setApprovalRequest } from '@/store/prompts'
import { $gatewayState, $messages, setActiveSessionId, setSelectedStoredSessionId, setSessions } from '@/store/session'
import { clearAllSessionStates, publishSessionState } from '@/store/session-states'
import { $shellChoice } from '@/store/shell-variant'
import { $todosBySession } from '@/store/todos'
import { makeSessionInfo } from '@/test/session-info'

import { $chatBoards } from './board-store'
import { BrainActivity } from './brain-activity'

const api = vi.hoisted(() => ({ getCronJobs: vi.fn(), getSessionMessages: vi.fn(), pauseCronJob: vi.fn() }))

vi.mock('@/hermes', async importOriginal => ({ ...(await importOriginal<typeof HermesApi>()), ...api }))

const copy = en.pro
const routines = resolveTranslations('en', 'brain').cron.title

const said = [
  { id: 'u1', parts: [{ text: 'Plan the launch', type: 'text' }], role: 'user' }
] as unknown as ChatMessage[]

const section = (name: string) => window.document.querySelector<HTMLElement>(`[data-section="${name}"]`)!
const detail = (label: string) => screen.getByText(label).closest<HTMLElement>('.pane-row')!

const mount = () =>
  render(
    <I18nProvider configClient={null} initialLocale="en">
      <RootTooltipProvider>
        <MemoryRouter>
          <BrainActivity />
        </MemoryRouter>
      </RootTooltipProvider>
    </I18nProvider>
  )

beforeEach(() => {
  $shellChoice.set(true)
  $proMode.set(true)
  $gatewayState.set('open')
  api.getSessionMessages.mockResolvedValue({ messages: [], session_id: 'launch' })
  api.getCronJobs.mockResolvedValue([])
  api.pauseCronJob.mockResolvedValue({})
  setSessions([makeSessionInfo({ id: 'launch', profile: 'default', title: 'Launch' })])
  setSelectedStoredSessionId('launch')
  setActiveSessionId('rt-launch')
})

afterEach(() => {
  cleanup()
  localStorage.clear()
  clearApprovalRequest()
  clearAllSessionStates()
  act(() => {
    $artifactRegistry.set({})
    $chatBoards.set({})
    $messages.set([])
    $overviewContributions.set({})
    $todosBySession.set({})
    $proMode.set(false)
    $shellChoice.set(null)
    $gatewayState.set('idle')
    setActiveSessionId(null)
    setSelectedStoredSessionId(null)
    setSessions([])
  })
  commitCronJobsRequest(beginCronJobsRequest('\u0000all'), [])
  invalidateCronJobsRequests()
  _resetItemIndexForTests()
})

it('says in one line each what a new chat has none of, and asks for nothing', async () => {
  mount()
  await waitFor(() => expect(api.getSessionMessages).toHaveBeenCalled())

  expect(section('needs')).toBeNull()

  for (const name of ['progress', 'items']) {
    expect(section(name).textContent).toContain(copy.activity.noneYet)
    expect(section(name).children).toHaveLength(1)
    expect(within(section(name)).queryByRole('button')).toBeNull()
  }
})

it('leads with what waits for you, then where the work stands and what it made', async () => {
  act(() => {
    $messages.set(said)
    publishSessionState('rt-launch', { ...createClientSessionState('launch'), busy: true, messages: said })
    $chatBoards.set({ launch: { at: Date.now(), basis: 1, where: 'Two of three pages are written.' } } as never)
    $todosBySession.set({
      'rt-launch': [
        { content: 'Write the plan', id: '1', status: 'completed' },
        { content: 'Build the page', id: '2', status: 'in_progress' }
      ]
    })
  })
  setApprovalRequest({
    command: 'rm -rf build',
    description: 'Delete build output',
    requestId: 'approve-1',
    sessionId: 'rt-launch'
  })
  upsertArtifact('launch', { kind: 'html', language: 'html', title: 'Status page' }, '<!doctype html><html></html>')
  mount()

  await waitFor(() => expect(within(section('items')).getByText('Status page')).toBeTruthy())
  expect(within(section('needs')).getByRole('button', { name: copy.activity.review })).toBeTruthy()
  expect(section('progress').textContent).toContain('Two of three pages are written.')
  expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('1')
  expect(section('progress').querySelector('[data-now]')?.textContent).toContain('Build the page')

  const order = [...window.document.querySelectorAll('[data-section]')].map(node => node.getAttribute('data-section'))
  expect(order).toEqual(['needs', 'progress', 'items', 'details'])
})

it('keeps the rest folded under Details: a row says how a thing stands, opens in place, and stays as it was left', async () => {
  commitCronJobsRequest(beginCronJobsRequest('\u0000all'), [
    {
      enabled: true,
      id: 'brief',
      name: 'Morning brief',
      profile: 'default',
      schedule: { kind: 'interval', minutes: 60 }
    },
    { enabled: true, id: 'other', name: 'Someone else’s', profile: 'ops', schedule: { kind: 'interval', minutes: 60 } }
  ] as CronJob[])
  mount()

  expect(detail(routines).textContent).toContain(copy.activity.on(1))
  expect(screen.queryByText('Morning brief')).toBeNull()

  fireEvent.click(detail(routines))
  expect(screen.getByRole('switch', { name: 'Morning brief' }).getAttribute('aria-checked')).toBe('true')
  expect(screen.queryByText('Someone else’s')).toBeNull()

  cleanup()
  mount()
  expect(screen.getByRole('switch', { name: 'Morning brief' })).toBeTruthy()

  fireEvent.click(within(section('details')).getByRole('button', { name: copy.folds.foldAll }))
  expect(screen.queryByRole('switch', { name: 'Morning brief' })).toBeNull()
})
