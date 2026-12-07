/** Brain (Pro Mode): the community rail's foot carries Brain's profile button (its menu holds Personalization,
 *  Capabilities and Identity); with Pro Mode off the foot keeps the community bell, as it ships. */
import { act, cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { $proMode } from '@/store/pro-mode'

import { ProRailFoot } from './pro-rail-foot'

vi.mock('../chat/sidebar/profile-dropdown-switcher', () => ({ ProfileSwitcher: () => <button>Brain profile</button> }))
vi.mock('../discovery/notification-tray', () => ({ NotificationBell: () => <button>Community bell</button> }))

const show = () =>
  render(
    <MemoryRouter>
      <ProRailFoot />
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

  it('shows Brain’s profile button, and no bell at the foot, while Pro Mode is on', () => {
    act(() => $proMode.set(true))
    show()

    expect(screen.getByText('Brain profile')).toBeTruthy()
    expect(screen.queryByText('Community bell')).toBeNull()
  })
})
