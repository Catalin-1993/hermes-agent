import { beforeEach, expect, it } from 'vitest'

import { $homeFace, setBrainFace, setDayDashboard } from './day-dashboard'
import { setProMode } from './pro-mode'

beforeEach(() => {
  setProMode(true)
  setBrainFace(true)
})

it('gives the page one face: each switch takes the other’s place', () => {
  expect($homeFace.get()).toBe('brain')

  setDayDashboard(true)
  expect($homeFace.get()).toBe('dashboard')

  setBrainFace(true)
  expect($homeFace.get()).toBe('brain')
})

it('brings back the page from before when the dashboard or Pro Mode goes off', () => {
  setBrainFace(false)
  setDayDashboard(true)
  setDayDashboard(false)
  expect($homeFace.get()).toBe('none')

  setBrainFace(true)
  setDayDashboard(true)
  setProMode(false)
  expect($homeFace.get()).toBe('brain')
})
