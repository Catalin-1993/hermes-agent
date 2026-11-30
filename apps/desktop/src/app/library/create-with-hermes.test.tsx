import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { createPluginContext } from '@/contrib/plugin'

import { ROUTES_AREA } from '../routes'

import { CreateWithHermesDialog } from './create-with-hermes'

const disposers: Array<() => void> = []

afterEach(() => {
  cleanup()
  disposers.splice(0).forEach(dispose => dispose())
})

const kinds = () => screen.getAllByRole('radio').map(radio => radio.textContent)

describe('Create with Brain offers a Whiteboard board while the Whiteboard is on', () => {
  it('shows Board only once a Whiteboard page is registered', () => {
    render(<CreateWithHermesDialog onCreate={async () => undefined} onOpenChange={() => undefined} open />)
    expect(kinds()).not.toContain('Board')

    act(() => {
      createPluginContext('whiteboard', dispose => disposers.push(dispose)).register({
        area: ROUTES_AREA,
        data: { path: '/whiteboard' },
        id: 'page',
        render: () => null
      })
    })

    expect(kinds()).toContain('Board')
  })
})
