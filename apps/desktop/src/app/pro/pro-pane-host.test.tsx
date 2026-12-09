/** Brain: the Pro panel lives beside Files on the right. A saved layout that left it stacked in the chat zone (a
 *  drag, or an adoption pass that ran while Files was away) must not hide it there for good — each launch puts it
 *  back on the right. */
import { act, cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const TREE_KEY = 'hermes.desktop.layoutTree.v2'

const strandedTree = {
  type: 'split',
  id: 'root',
  orientation: 'row',
  weights: [3, 1],
  children: [
    {
      type: 'group',
      id: 'g-main',
      panes: ['workspace', 'brain-pro'],
      active: 'workspace'
    },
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
    registry.register({
      area: 'panes',
      data: { placement: 'right' },
      id: 'files',
      render: () => null,
      title: 'Files'
    })
    store.watchContributedPanes()

    render(<ProPaneHost />)

    const tree = store.$layoutTree.get()!
    const group = model.findGroupOfPane(tree, PRO_PANE_ID)

    expect(group?.id).toBe(model.findGroupOfPane(tree, 'files')?.id)
    expect(group?.active).toBe(PRO_PANE_ID)
    expect(model.findGroupOfPane(tree, 'workspace')?.panes).not.toContain(PRO_PANE_ID)
  }, 30_000)

  it('gathers the Pro panel into the community side panel beside Overview in Portal, not a column of its own', async () => {
    window.localStorage.removeItem('hermes.desktop.agentShell.v1')
    const store = await import('@/components/pane-shell/tree/store')
    const model = await import('@/components/pane-shell/tree/model')
    const { registry } = await import('@/contrib/registry')
    const { OVERVIEW_PANE_ID } = await import('@/store/overview-pane')
    const { PRO_PANE_ID, ProPaneHost } = await import('./pro-pane-host')

    // The layout the live app had saved: Pro in a column of its own, beside the community side panel. Portal keeps
    // its own layout scope (store/interface-mode.ts), so the arrangement is set directly.
    store.$layoutTree.set(
      model.split(
        'row',
        [model.group(['workspace']), model.group([PRO_PANE_ID]), model.group([OVERVIEW_PANE_ID])],
        [3, 1, 1]
      )
    )
    registry.register({
      area: 'panes',
      data: { placement: 'main' },
      id: 'workspace',
      render: () => null,
      title: 'chat'
    })
    registry.register({
      area: 'panes',
      data: { dock: { pane: 'workspace', pos: 'right' }, placement: 'right' },
      id: OVERVIEW_PANE_ID,
      render: () => null,
      title: 'Overview'
    })
    store.watchContributedPanes()

    render(<ProPaneHost />)

    const tree = store.$layoutTree.get()!
    const columns = tree.type === 'split' ? tree.children.length : 1

    expect(model.findGroupOfPane(tree, PRO_PANE_ID)?.id).toBe(model.findGroupOfPane(tree, OVERVIEW_PANE_ID)?.id)
    expect(columns).toBe(2)

    // The panel is the community's: Brain leaves with Overview and returns with it, never standing there alone.
    expect(store.$hiddenTreePanes.get().has(PRO_PANE_ID)).toBe(false)
    act(() => store.setTreePaneHidden(OVERVIEW_PANE_ID, true))
    expect(store.$hiddenTreePanes.get().has(PRO_PANE_ID)).toBe(true)
    act(() => store.setTreePaneHidden(OVERVIEW_PANE_ID, false))
    expect(store.$hiddenTreePanes.get().has(PRO_PANE_ID)).toBe(false)
  }, 30_000)
  it('docks a plugin pane that asks for the right side into the side panel, at the panel width, and not on its own', async () => {
    window.localStorage.removeItem('hermes.desktop.agentShell.v1')
    const store = await import('@/components/pane-shell/tree/store')
    const model = await import('@/components/pane-shell/tree/model')
    const { registry } = await import('@/contrib/registry')
    const { OVERVIEW_PANE_ID } = await import('@/store/overview-pane')
    const { ProPaneHost } = await import('./pro-pane-host')

    store.$layoutTree.set(
      model.split('row', [model.group(['workspace']), model.group(['globe']), model.group([OVERVIEW_PANE_ID])], [3, 1, 1])
    )
    registry.register({ area: 'panes', data: { placement: 'main' }, id: 'workspace', render: () => null, title: 'chat' })
    registry.register({
      area: 'panes',
      data: { dock: { pane: 'workspace', pos: 'right' }, placement: 'right' },
      id: OVERVIEW_PANE_ID,
      render: () => null,
      title: 'Overview'
    })
    // A plugin's own pane: its source is the plugin, and it declares a 900px column.
    registry.register({
      area: 'panes',
      data: { placement: 'right', width: '900px' },
      id: 'globe',
      render: () => null,
      source: 'plugin:globe',
      title: 'Globe'
    })
    store.watchContributedPanes()

    const { unmount } = render(<ProPaneHost />)

    let tree = store.$layoutTree.get()!

    expect(model.findGroupOfPane(tree, 'globe')?.id).toBe(model.findGroupOfPane(tree, OVERVIEW_PANE_ID)?.id)
    expect(tree.type === 'split' ? tree.children.length : 1).toBe(2)

    const declared = registry.getArea('panes').find(c => c.id === 'globe')?.data as { width?: string }

    expect(declared.width).not.toBe('900px')

    // It opens and closes with the panel's button, never standing there alone.
    expect(store.$hiddenTreePanes.get().has('globe')).toBe(false)
    act(() => store.setTreePaneHidden(OVERVIEW_PANE_ID, true))
    expect(store.$hiddenTreePanes.get().has('globe')).toBe(true)
    act(() => store.setTreePaneHidden(OVERVIEW_PANE_ID, false))
    expect(store.$hiddenTreePanes.get().has('globe')).toBe(false)

    // Leaving Pro Mode hands the plugin's pane back as it declared it.
    unmount()
    tree = store.$layoutTree.get()!
    const restored = registry.getArea('panes').find(c => c.id === 'globe')?.data as { width?: string } | undefined

    expect(restored?.width).toBe('900px')
  }, 30_000)
})
