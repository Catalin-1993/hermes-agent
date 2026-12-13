// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// A plugin's right pane (Eye Of Hermes, `placement: 'right'`) must join the right sidebar beside the Brain panel,
// never a toggle-gated pane such as Review. Review's toggle hides only its own tab: a plugin pane stacked with it kept
// the whole group on screen, so opening the right sidebar showed a 900px globe next to the Brain panel.

const TREE_KEY = 'hermes.desktop.layoutTree.v2'

const rightColumn = (review: string[]) => ({
  type: 'split',
  id: 'spl-root',
  orientation: 'row',
  weights: [1, 2.3, 0.7],
  children: [
    { type: 'group', id: 'grp-sessions', panes: ['sessions'], active: 'sessions' },
    { type: 'group', id: 'grp-main', panes: ['workspace'], active: 'workspace' },
    {
      type: 'split',
      id: 'spl-rail',
      orientation: 'row',
      weights: [1, 1.2],
      children: [
        { type: 'group', id: 'grp-review', panes: review, active: 'review' },
        { type: 'group', id: 'grp-files', panes: ['brain-pro', 'files'], active: 'brain-pro' }
      ]
    }
  ]
})

const PANES = [
  { data: { placement: 'main' }, id: 'workspace' },
  { data: { placement: 'left' }, id: 'sessions' },
  { data: { dock: { pane: 'workspace', pos: 'right' }, placement: 'right' }, id: 'files' },
  { data: { placement: 'right' }, id: 'review' },
  {
    data: { dock: { before: 'files', enforce: true, pane: 'files', pos: 'center' }, placement: 'right' },
    id: 'brain-pro'
  },
  { data: { lifecycleKeepAlive: true, placement: 'right', width: '900px' }, id: 'godseye:globe' }
]

async function boot(initialTree: object) {
  window.localStorage.setItem(TREE_KEY, JSON.stringify(initialTree))

  const store = await import('@/components/pane-shell/tree/store')
  const model = await import('@/components/pane-shell/tree/model')
  const { registry } = await import('@/contrib/registry')

  // Files and Review are hide-style panes: the app binds each to its toggle (bindPaneVisibility).
  store.bindPaneVisibility(
    'files',
    { get: () => false, listen: () => undefined },
    () => undefined,
    () => undefined
  )
  store.bindPaneVisibility(
    'review',
    { get: () => false, listen: () => undefined },
    () => undefined,
    () => undefined
  )

  for (const pane of PANES) {
    registry.register({ area: 'panes', data: pane.data, id: pane.id, render: () => null, title: pane.id })
  }

  store.watchContributedPanes()

  const group = (paneId: string) => model.findGroupOfPane(store.$layoutTree.get()!, paneId)

  return { group }
}

describe('a plugin right pane stacks beside the Brain panel', () => {
  beforeEach(() => {
    window.localStorage.clear()
    // Brain: Pro Mode on, over the classic layout these fixtures describe (store/pro-mode.ts).
    window.localStorage.setItem('hermes.desktop.pro-mode.v2', 'true')
    window.localStorage.setItem('hermes.desktop.agentShell.v1', 'false')
    vi.resetModules()
  })

  afterEach(() => {
    vi.resetModules()
  })

  it('a pane stranded beside Review moves to the Brain panel, as a tab that does not take the front', async () => {
    const { group } = await boot(rightColumn(['review', 'godseye:globe']))

    expect(group('godseye:globe')?.id).toBe(group('brain-pro')?.id)
    expect(group('godseye:globe')?.id).not.toBe(group('review')?.id)
    expect(group('brain-pro')?.active).toBe('brain-pro')
  }, 30_000)

  it('a newly adopted plugin pane joins the Brain panel, not Review', async () => {
    const { group } = await boot(rightColumn(['review']))

    expect(group('godseye:globe')?.id).toBe(group('brain-pro')?.id)
    expect(group('review')?.panes).toEqual(['review'])
  }, 30_000)
})
