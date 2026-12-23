import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { PaneVisibleContext } from '@/components/pane-shell/pane-visibility'
import { $sessionTiles } from '@/store/session-states'

import { CompanionFrame } from './companion-frame'

vi.mock('@/i18n', () => ({
  useI18n: () => ({
    t: {
      library: {
        withHermes: {
          agentSettings: 'Agent settings…',
          chatOptions: 'Chat options',
          closeChat: 'Close chat',
          openFull: 'Open as full chat'
        }
      },
      titlebar: {
        hideRightSidebar: 'Hide right sidebar',
        openSettings: 'Settings',
        showRightSidebar: 'Show right sidebar'
      }
    }
  })
}))

const toggleRight = vi.fn()

vi.mock('@/app/shell/titlebar-controls', () => ({
  useSidebarEdges: () => ({ right: { open: false, toggle: toggleRight } })
}))

vi.stubGlobal(
  'ResizeObserver',
  class {
    disconnect() {}
    observe() {}
  }
)

const rectOf = (left: number, right: number): DOMRect =>
  ({ bottom: 40, height: 40, left, right, top: 0, width: right - left, x: left, y: 0, toJSON: () => ({}) }) as DOMRect

let cluster: HTMLElement

function Where() {
  const location = useLocation()

  return <output data-testid="where">{location.pathname + location.search}</output>
}

beforeEach(() => {
  window.innerWidth = 1200
  cluster = document.createElement('div')
  cluster.dataset.titlebarCluster = 'right'
  document.body.append(cluster)
})

afterEach(() => {
  cleanup()
  $sessionTiles.set([])
  cluster.remove()
})

function handlesRight(chat: DOMRect, controls: DOMRect) {
  vi.spyOn(cluster, 'getBoundingClientRect').mockReturnValue(controls)
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    return this === cluster ? controls : chat
  })

  render(
    <MemoryRouter>
      <CompanionFrame companion onClose={() => undefined} storedSessionId="s1">
        <div />
      </CompanionFrame>
      <Where />
    </MemoryRouter>
  )

  const handles = document.querySelector<HTMLElement>('[data-slot="companion-handles"]')

  return handles?.style.right
}

const controlsInset = () => globalThis.document.documentElement.style.getPropertyValue('--companion-handles-inset')

it('keeps the corner when the chat is docked at the right edge, and moves the window controls left for it', () => {
  // The chat ends at the window's edge; the controls (sidebar button, bell, settings) fill the last 160px of the strip.
  expect(handlesRight(rectOf(880, 1200), rectOf(1040, 1192))).toBe('8px')
  // The controls step left by the handles' width (⋯ and close), so the close button stands right of them, not on them.
  expect(controlsInset()).toBe('64px')
  expect(screen.getByLabelText('Close chat')).toBeTruthy()

  // Closing the chat gives the room back.
  cleanup()
  expect(controlsInset()).toBe('0px')
})

it("stays on the chat's own edge when the controls are elsewhere", () => {
  // A chat docked on the left, well clear of the right-hand controls, which stay where they are.
  expect(handlesRight(rectOf(200, 520), rectOf(1040, 1192))).toBe('688px')
  expect(controlsInset() || '0px').toBe('0px')
})

it("offers the agent's settings from the ⋯ menu, on the profile the chat runs in", async () => {
  $sessionTiles.set([{ ownerProfile: 'ds-ceo', storedSessionId: 's1' }] as never)
  handlesRight(rectOf(880, 1200), rectOf(1040, 1192))

  fireEvent.pointerDown(screen.getByLabelText('Chat options'), { button: 0, ctrlKey: false })
  fireEvent.click(await screen.findByText('Agent settings…'))

  expect(screen.getByTestId('where').textContent).toBe('/profiles?profile=ds-ceo')
})

// Beside a page the chat's header spells out no view buttons of its own: the side panel's toggle waits in ⋯.
it('folds the side panel toggle into the ⋯ menu', async () => {
  $sessionTiles.set([{ storedSessionId: 's1' }] as never)
  handlesRight(rectOf(880, 1200), rectOf(1040, 1192))

  fireEvent.pointerDown(screen.getByLabelText('Chat options'), { button: 0, ctrlKey: false })
  fireEvent.click(await screen.findByText('Show right sidebar'))

  expect(toggleRight).toHaveBeenCalled()
})

// Under a tab row the chat is a tab like any other: its tab closes it and the window's own buttons end the row, so a
// second set of them would stand beside the first, out of line.
it('draws no buttons of its own under a tab row, or behind another tab', () => {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(rectOf(880, 1200))

  const chat = (
    <MemoryRouter>
      <CompanionFrame companion onClose={() => undefined} storedSessionId="s1">
        <p>chat</p>
      </CompanionFrame>
    </MemoryRouter>
  )

  const tabbed = render(
    <div data-tree-group="g" data-zone-header="">
      {chat}
    </div>
  )

  expect(screen.getByText('chat')).toBeTruthy()
  expect(screen.queryByLabelText('Close chat')).toBeNull()
  expect(controlsInset() || '0px').toBe('0px')
  tabbed.unmount()

  render(<PaneVisibleContext value={false}>{chat}</PaneVisibleContext>)
  expect(screen.queryByLabelText('Close chat')).toBeNull()
})
