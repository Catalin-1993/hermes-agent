/** A Home block in the project panel folds to its title bar and stays folded; the same block on the full page has
 *  no fold. */
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { Panel } from './home-ui'
import { FoldId } from './panel-fold'

afterEach(cleanup)

describe('panel folds', () => {
  it('folds a block to its header and remembers it', () => {
    render(
      <FoldId.Provider value="rhythm">
        <Panel title="Rhythm">
          <p>bars</p>
        </Panel>
      </FoldId.Provider>
    )

    fireEvent.click(screen.getByRole('button', { name: 'Rhythm' }))

    expect(screen.queryByText('bars')).toBeNull()
    expect(screen.getByText('Rhythm')).toBeTruthy()
    expect(JSON.parse(localStorage.getItem('hermes.kanban.panelFolded') ?? '[]')).toContain('rhythm')

    fireEvent.click(screen.getByRole('button', { name: 'Rhythm' }))

    expect(screen.getByText('bars')).toBeTruthy()
  })

  it('never folds outside the panel', () => {
    render(
      <Panel title="Rhythm">
        <p>bars</p>
      </Panel>
    )

    expect(screen.queryByRole('button', { name: 'Rhythm' })).toBeNull()
    expect(screen.getByText('bars')).toBeTruthy()
  })
})
