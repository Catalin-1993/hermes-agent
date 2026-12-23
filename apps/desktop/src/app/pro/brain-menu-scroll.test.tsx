/** Brain's left menu: a project's chat stands in two lists, and the one it was opened from marks it. */
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'

import { BrainMenuScroll } from './brain-menu-scroll'

afterEach(cleanup)

it('remembers which list the open chat was picked from, and a row’s own buttons do not count', () => {
  const { container } = render(
    <BrainMenuScroll>
      <div data-sessions-project="shop">
        <button type="button">Shop</button>
        <div data-row-actions="">
          <button type="button">Project menu</button>
        </div>
      </div>
      <div className="portal-session-row">
        <button type="button">Launch plan</button>
      </div>
    </BrainMenuScroll>
  )

  const from = () => container.querySelector<HTMLElement>('[data-slot="brain-menu-scroll"]')!.dataset.openedFrom

  expect(from()).toBe('chats')
  fireEvent.click(screen.getByText('Project menu'))
  expect(from()).toBe('chats')
  fireEvent.click(screen.getByText('Shop'))
  expect(from()).toBe('projects')
  fireEvent.click(screen.getByText('Launch plan'))
  expect(from()).toBe('chats')
})
