/** Brain: the last line of the left menu, in place of the chips at the window's end. */
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'

import { RootTooltipProvider } from '@/components/ui/tooltip'
import { I18nProvider } from '@/i18n'
import { en } from '@/i18n/en'
import { createClientSessionState } from '@/lib/chat-runtime'
import { setInterfaceMode } from '@/store/interface-mode'
import { $sidebarStatusFilter } from '@/store/layout'
import { $portalStatusBarOpen, setPortalStatusBarOpen } from '@/store/portal-status-bar'
import { clearAllSessionStates, publishSessionState } from '@/store/session-states'

import { BrainStatus } from './brain-status'

const words = en.pro.status

const mount = () =>
  render(
    <I18nProvider configClient={null} initialLocale="en">
      <RootTooltipProvider>
        <BrainStatus readouts={<p>Context 12%</p>} />
      </RootTooltipProvider>
    </I18nProvider>
  )

afterEach(() => {
  cleanup()
  act(() => {
    clearAllSessionStates()
    $sidebarStatusFilter.set([])
    setPortalStatusBarOpen(false)
    setInterfaceMode('advanced')
  })
})

it('says how many chats are at work, only while some are, and lists those alone at a press', () => {
  mount()
  expect(screen.queryByText(words.working(1))).toBeNull()

  act(() => publishSessionState('rt-1', { ...createClientSessionState('chat-1'), busy: true }))
  fireEvent.click(screen.getByText(words.working(1)))
  expect($sidebarStatusFilter.get()).toEqual(['working'])
})

it('keeps what the chat uses behind one icon, and the strip of chips behind another', () => {
  mount()
  expect(screen.queryByText('Context 12%')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: words.readouts }))
  expect(screen.getByText('Context 12%')).toBeTruthy()

  const strip = document.querySelector('[data-slot="brain-status-strip"]')!
  expect(strip.getAttribute('aria-expanded')).toBe('false')
  fireEvent.click(strip)
  expect($portalStatusBarOpen.get()).toBe(true)
  expect(strip.getAttribute('aria-expanded')).toBe('true')
})

it('leaves both out of Simple mode', () => {
  act(() => setInterfaceMode('simple'))
  mount()

  expect(screen.queryByRole('button', { name: words.readouts })).toBeNull()
  expect(document.querySelector('[data-slot="brain-status-strip"]')).toBeNull()
})
