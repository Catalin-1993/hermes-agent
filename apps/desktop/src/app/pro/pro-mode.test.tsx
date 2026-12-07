/** Brain: Pro Mode is the one switch between the community app (off, the default) and Brain (on), shell included. */
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ContextMenu } from '@/app/chat/composer/context-menu'
import { I18nProvider } from '@/i18n'
import { $proMode, setProMode } from '@/store/pro-mode'
import { $portalShell, $shellChoice } from '@/store/shell-variant'

afterEach(() => {
  cleanup()
  $shellChoice.set(null)
})

function openMenu() {
  render(
    <I18nProvider configClient={null} initialLocale="en">
      <ContextMenu
        onInsertText={vi.fn()}
        onOpenUrlDialog={vi.fn()}
        onPickFiles={vi.fn()}
        onPickImages={vi.fn()}
        state={{ tools: { enabled: true, label: 'Attach' } } as never}
      />
    </I18nProvider>
  )
  fireEvent.pointerDown(screen.getByRole('button', { name: 'Attach' }), { button: 0, ctrlKey: false })
}

describe('Pro Mode', () => {
  it('is off by default: the community interface, with its Agents section', () => {
    $shellChoice.set(null)
    expect($proMode.get()).toBe(false)
    expect($portalShell.get()).toBe(true)
  })

  it('turning it on switches to Brain’s interface, and off back to the community one', () => {
    setProMode(true)
    expect($portalShell.get()).toBe(false)
    expect($shellChoice.get()).toBe(false)

    setProMode(false)
    expect($portalShell.get()).toBe(true)
    expect($proMode.get()).toBe(false)
  })

  it('shows Brain’s + menu when on and the original one when off', () => {
    setProMode(true)
    openMenu()
    expect(screen.getByRole('menuitem', { name: 'Work until done' })).toBeTruthy()
    expect(screen.queryByText('Attach', { selector: '[data-slot="dropdown-menu-label"]' })).toBeNull()
    cleanup()

    setProMode(false)
    openMenu()
    expect(screen.queryByRole('menuitem', { name: 'Work until done' })).toBeNull()
    expect(screen.getByText('Attach', { selector: '[data-slot="dropdown-menu-label"]' })).toBeTruthy()
    expect(screen.getByRole('menuitem', { name: /^Files/ })).toBeTruthy()
    expect(screen.getByRole('menuitem', { name: /^Images/ })).toBeTruthy()
  })
})
