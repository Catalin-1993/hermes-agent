/** Brain: the Pro panel lives beside Files on the right. A saved layout that left it stacked in the chat zone (a
 *  drag, or an adoption pass that ran while Files was away) must not hide it there for good — each launch puts it
 *  back on the right. */
import { cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const TREE_KEY = 'hermes.desktop.layoutTree.v2'

const strandedTree = {
  type: 'split',
  id: 'root',
  orientation: 'row',
  weights: [3, 1],
  children: [
    { type: 'group', id: 'g-main', panes: ['workspace', 'brain-pro'], active: 'workspace' },
    { type: 'group', id: 'g-files', panes: ['files'], active: 'files' }
  ]
}

describe('ProPaneHost', () => {
  beforeEach(() => {
    window.localStorage.clear()
    // Brain: Pro Mode on, over the classic layout these fixtures describe (store/pro-mode.ts).
    window.localStorage.setItem('hermes.desktop.pro-mode.v2', 'true')
    window.localStorage.setItem('hermes.desktop.agentShell.v1', 'false')
    vi.resetModules()
  })

  afterEach(() => {
    cleanup()
    vi.resetModules()
  })

  it('brings a Pro panel stranded in the chat zone back beside Files at launch', async () => {
    window.localStorage.setItem(TREE_KEY, JSON.stringify(strandedTree))

    const store = await import('@/components/pane-shell/tree/store')
    const model = await import('@/components/pane-shell/tree/model')
    const { registry } = await import('@/contrib/registry')
    const { PRO_PANE_ID, ProPaneHost } = await import('./pro-pane-host')

    registry.register({
      area: 'panes',
      data: { placement: 'main' },
      id: 'workspace',
      render: () => null,
      title: 'chat'
    })
    registry.register({ area: 'panes', data: { placement: 'right' }, id: 'files', render: () => null, title: 'Files' })
    store.watchContributedPanes()

    render(<ProPaneHost />)

    const tree = store.$layoutTree.get()!
    const group = model.findGroupOfPane(tree, PRO_PANE_ID)

    expect(group?.id).toBe(model.findGroupOfPane(tree, 'files')?.id)
    expect(group?.active).toBe(PRO_PANE_ID)
    expect(model.findGroupOfPane(tree, 'workspace')?.panes).not.toContain(PRO_PANE_ID)
  }, 30_000)
})
