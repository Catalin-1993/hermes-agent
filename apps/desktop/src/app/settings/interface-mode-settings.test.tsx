// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { en } from '@/i18n/en'

import { InterfaceModeSettings } from './interface-mode-settings'
import { settingSearchTargets } from './settings-manifest'

afterEach(() => {
  cleanup()
})

describe('InterfaceModeSettings', () => {
  it('mounts outside its feedback provider without throwing', () => {
    expect(() => render(<InterfaceModeSettings />)).not.toThrow()
    expect(screen.getByText(en.interfaceMode.title)).toBeTruthy()
  })

  // Brain: Pro Mode (the Settings rail's footer) is the only shell switch, so the redesign row is gone.
  it('never offers the Redesigned interface row, neither on the page nor in search', () => {
    render(<InterfaceModeSettings />)
    expect(screen.queryByText(en.simplifiedAgents.title)).toBeNull()
    expect(settingSearchTargets(en, false).some(target => target.label === en.simplifiedAgents.title)).toBe(false)
    expect(settingSearchTargets(en, true).some(target => target.label === en.simplifiedAgents.title)).toBe(false)
  })
})
