/** Brain (Pro Mode): the bell's page puts what waits for the person first, and says it in a person's words. */
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import type * as OpenSession from '@/app/open-session'
import { RootTooltipProvider } from '@/components/ui/tooltip'
import { en } from '@/i18n/en'
import { announce } from '@/store/announce'
import { $notificationFeed, clearFeed, recordFeedItem } from '@/store/notification-feed'
import { setProMode } from '@/store/pro-mode'
import { $startupNotices, recordStartupNotice, withdrawStartupNotice } from '@/store/startup-notices'

import { BrainNotices } from './brain-notices'

const openSessionFromPicker = vi.hoisted(() => vi.fn())

vi.mock('@/app/open-session', async importOriginal => ({
  ...(await importOriginal<typeof OpenSession>()),
  openSessionFromPicker
}))

const copy = en.pro.notices
const Where = () => <output>{useLocation().pathname + useLocation().search}</output>

const show = () =>
  render(
    <MemoryRouter>
      <RootTooltipProvider>
        <BrainNotices />
        <Where />
      </RootTooltipProvider>
    </MemoryRouter>
  )

const block = (name: string) => screen.getByRole('heading', { name }).closest('section')!
const chat = (id: string) => ({ kind: 'session', storedSessionId: id }) as const

const reset = () => {
  clearFeed()
  $startupNotices.get().forEach(({ id }) => withdrawStartupNotice(id))
}

beforeEach(() => {
  setProMode(true)
  reset()
  openSessionFromPicker.mockClear()
})

afterEach(() => {
  cleanup()
  act(() => {
    reset()
    setProMode(false)
  })
})

const reviewLine = {
  body: 'Run `hermes plugins update hindsight` in a terminal. (new Python dependencies)',
  id: 'startup-warning.1',
  kind: 'warning' as const,
  title: 'Plugin update for hindsight needs your review; nothing was changed'
}

it('says one plugin’s troubles once, in plain words, and puts them all away together', () => {
  recordStartupNotice(
    {
      ...reviewLine,
      body: 'x',
      id: 'startup-warning.0',
      title: 'Plugin update for hindsight could not be applied automatically'
    },
    1
  )
  recordStartupNotice(reviewLine, 2)
  show()

  const needs = within(block(en.pro.chats.needsYou))
  expect(needs.getAllByRole('listitem')).toHaveLength(1)
  expect(needs.getByText(copy.pluginNotUpdated('Hindsight'))).toBeTruthy()
  expect(needs.getByText(copy.plugin.needsReview)).toBeTruthy()
  // The terminal's words are kept, folded.
  expect(needs.getByText(/hermes plugins update/).closest('details')?.open).toBe(false)

  fireEvent.click(needs.getByRole('button', { name: copy.review }))
  expect(screen.getByRole('status').textContent).toBe('/capabilities?tab=plugins')

  fireEvent.click(needs.getByRole('button', { name: copy.dismiss }))
  expect($startupNotices.get()).toEqual([])
})

it('keeps good news out of what needs you', () => {
  recordStartupNotice({
    body: 'Turn this off with `hermes plugins auto-update off`.',
    id: 'startup-warning.2',
    kind: 'success',
    title: 'Plugins updated automatically: hermes-genui (4d20b252 → 4ef4780c)'
  })
  show()

  expect(screen.queryByRole('heading', { name: en.pro.chats.needsYou })).toBeNull()
  expect(within(block(copy.updates)).getByText(copy.pluginsUpdated(['Hermes genui']))).toBeTruthy()
})

it('lists a chat that waits for an answer apart, and clearing the others never takes it', () => {
  recordFeedItem({ body: '**Done.** See [notes](x)', kind: 'reply', target: chat('a'), title: 'Library pages' })
  recordFeedItem({ body: 'Second', kind: 'reply', target: chat('a'), title: 'Library pages' })
  recordFeedItem({ kind: 'approval', target: chat('b'), title: 'Deploy the site' })
  show()

  expect(within(block(en.pro.chats.needsYou)).getByText('Deploy the site')).toBeTruthy()
  const chats = within(block(copy.chats))
  expect(chats.getAllByRole('listitem')).toHaveLength(1)
  expect(chats.getByText(new RegExp(copy.times(2)))).toBeTruthy()

  fireEvent.click(chats.getByRole('button', { name: copy.markAllRead }))
  fireEvent.click(within(block(copy.chats)).getByRole('button', { name: copy.clear }))
  expect($notificationFeed.get().map(({ title }) => title)).toEqual(['Deploy the site'])

  fireEvent.click(screen.getByRole('button', { name: 'Deploy the site' }))
  expect(openSessionFromPicker).toHaveBeenCalledWith('b', expect.any(Function), expect.anything())
})

it('says a routine that keeps failing once, with how often and why', () => {
  for (const run of ['1', '2', '3']) {
    announce({
      detail: 'The step has no task.',
      key: run,
      kind: 'error',
      message: '“Report” failed.',
      path: '/workflows'
    })
  }

  show()

  const chats = within(block(copy.chats))
  expect(chats.getAllByRole('listitem')).toHaveLength(1)
  expect(chats.getByText(`${copy.times(3)} · The step has no task.`)).toBeTruthy()

  fireEvent.click(chats.getByRole('button', { name: '“Report” failed.' }))
  expect(screen.getByRole('status').textContent).toBe('/workflows')
})
