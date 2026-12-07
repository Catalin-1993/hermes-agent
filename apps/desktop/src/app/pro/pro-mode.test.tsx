/** Brain: Pro Mode adds Brain onto the community interface; off (the default) is the community app as it ships. */
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ContextMenu } from '@/app/chat/composer/context-menu'
import { I18nProvider } from '@/i18n'
import { $proMode, installProModeMigration, setProMode } from '@/store/pro-mode'
import { $portalShell, $shellChoice } from '@/store/shell-variant'

afterEach(() => {
  cleanup()
  $shellChoice.set(null)
  $proMode.set(false)
  localStorage.clear()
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
  it('is off by default, on the community interface with its Agents section', () => {
    expect($proMode.get()).toBe(false)
    expect($portalShell.get()).toBe(true)
  })

  it('stays on the community interface either way: it adds Brain, it does not swap the shell', () => {
    setProMode(true)
    expect($portalShell.get()).toBe(true)
    setProMode(false)
    expect($portalShell.get()).toBe(true)
  })

  it('carries the old Pro Mode (the classic shell) over once, onto the community base', () => {
    localStorage.clear()
    $shellChoice.set(false)
    installProModeMigration()
    expect($proMode.get()).toBe(true)
    expect($shellChoice.get()).toBeNull()

    // Already decided: a later classic choice (a crash rollback) is left alone.
    $shellChoice.set(false)
    installProModeMigration()
    expect($shellChoice.get()).toBe(false)
  })

  it('leaves Pro Mode off for a machine that never used the classic shell', () => {
    localStorage.clear()
    installProModeMigration()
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
