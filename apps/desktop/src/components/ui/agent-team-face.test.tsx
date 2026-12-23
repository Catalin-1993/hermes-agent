import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'

import { AgentTeamFace } from './agent-team-face'

afterEach(cleanup)

it('shows a team’s first two faces, whatever its size', () => {
  render(
    <AgentTeamFace>
      <i>one</i>
      <i>two</i>
      <i>three</i>
    </AgentTeamFace>
  )

  expect(screen.getByText('one')).toBeTruthy()
  expect(screen.getByText('two')).toBeTruthy()
  expect(screen.queryByText('three')).toBeNull()
})
