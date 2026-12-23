/** Brain (Pro Mode): the community rail's foot carries Brain's account row — the profile button (its menu holds
 *  Sign in, Personalization, Capabilities and Identity) and the Settings gear beside it; with Pro Mode off the foot
 *  keeps the community bell, as it ships. */
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { RootTooltipProvider } from '@/components/ui/tooltip'
import { I18nProvider } from '@/i18n'
import { $proMode } from '@/store/pro-mode'

import { SETTINGS_ROUTE } from '../routes'

import { ProRailFoot } from './pro-rail-foot'

vi.mock('../chat/sidebar/profile-dropdown-switcher', () => ({ ProfileSwitcher: () => <button>Brain profile</button> }))
vi.mock('../discovery/notification-tray', () => ({ NotificationBell: () => <button>Community bell</button> }))

const show = () =>
  render(
    <MemoryRouter>
      <I18nProvider configClient={null} initialLocale="en">
        <RootTooltipProvider>
          <Routes>
            <Route element={<ProRailFoot readouts={<p>Chat readouts</p>} />} path="/" />
            <Route element={<p>Settings page</p>} path={SETTINGS_ROUTE} />
          </Routes>
        </RootTooltipProvider>
      </I18nProvider>
    </MemoryRouter>
  )

describe('ProRailFoot', () => {
  afterEach(() => {
    cleanup()
    act(() => $proMode.set(false))
  })

  it('keeps the community bell while Pro Mode is off', () => {
    show()

    expect(screen.getByText('Community bell')).toBeTruthy()
    expect(screen.queryByText('Brain profile')).toBeNull()
  })

  it('shows Brain’s profile button with the Settings gear beside it, and no bell, while Pro Mode is on', () => {
    act(() => $proMode.set(true))
    show()

    expect(screen.getByText('Brain profile')).toBeTruthy()
    expect(screen.queryByText('Community bell')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Open settings' }))
    expect(screen.getByText('Settings page')).toBeTruthy()
  })
})
