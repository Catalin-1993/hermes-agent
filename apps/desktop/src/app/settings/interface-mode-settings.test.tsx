// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { en } from '@/i18n/en'
import { $proMode } from '@/store/pro-mode'

import { InterfaceModeSettings } from './interface-mode-settings'
import { ProModeRow } from './pro-mode-switch'
import { settingSearchTargets } from './settings-manifest'

afterEach(() => {
  cleanup()
  $proMode.set(false)
})

describe('InterfaceModeSettings', () => {
  it('mounts outside its feedback provider without throwing', () => {
    expect(() => render(<InterfaceModeSettings />)).not.toThrow()
    expect(screen.getByText(en.interfaceMode.title)).toBeTruthy()
  })

  // Brain: the interface is always the community's, so the redesign row is gone.
  it('never offers the Redesigned interface row, neither on the page nor in search', () => {
    render(<InterfaceModeSettings />)
    expect(screen.queryByText(en.simplifiedAgents.title)).toBeNull()
    expect(settingSearchTargets(en, false).some(target => target.label === en.simplifiedAgents.title)).toBe(false)
    expect(settingSearchTargets(en, true).some(target => target.label === en.simplifiedAgents.title)).toBe(false)
  })

  // Brain: Pro Mode takes the redesign row's place, findable from search in both shells.
  it('offers Pro Mode instead, and its switch turns Brain on', () => {
    expect(settingSearchTargets(en, true).some(target => target.label === en.settings.proMode.label)).toBe(true)
    expect(settingSearchTargets(en, false).some(target => target.label === en.settings.proMode.label)).toBe(true)

    render(<ProModeRow />)
    fireEvent.click(screen.getByRole('switch', { name: en.settings.proMode.label }))
    expect($proMode.get()).toBe(true)
  })
})
