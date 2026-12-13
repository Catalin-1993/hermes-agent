// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// A side pane (placement left / right / bottom) re-homed by the app must land on its side, never as a hidden tab in
// some other zone. Two paths used to strand it:
// - applying a layout template that does not name it (Thoth's "Chat + Thoth": sessions, chat, Thoth) dropped every
//   unnamed pane with no sibling left into the template's FIRST zone — the whole right column (Files, Review, the
//   Brain panel) became hidden tabs behind the sessions list;
// - adopting a right pane while nothing else sat on the right stacked it into the chat zone as a hidden tab.

const TREE_KEY = 'hermes.desktop.layoutTree.v2'

const defaultTree = {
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
        { type: 'group', id: 'grp-review', panes: ['review'], active: 'review' },
        { type: 'group', id: 'grp-files', panes: ['brain-pro', 'files'], active: 'brain-pro' }
      ]
    }
  ]
}

// Thoth's "Chat + Thoth" template, as the plugin registers it.
const thothTemplate = {
  type: 'split',
  id: 'thoth-layout',
  orientation: 'row',
  weights: [1, 2.6, 2.6],
  children: [
    { type: 'group', id: 'grp-sessions', panes: ['sessions'], active: 'sessions' },
    { type: 'group', id: 'grp-main', panes: ['workspace'], active: 'workspace' },
    { type: 'group', id: 'grp-thoth', panes: ['thoth:canvas'], active: 'thoth:canvas' }
  ]
}

async function boot(initialTree: object, panes: { data: Record<string, unknown>; id: string }[]) {
  window.localStorage.setItem(TREE_KEY, JSON.stringify(initialTree))

  const store = await import('@/components/pane-shell/tree/store')
  const model = await import('@/components/pane-shell/tree/model')
  const presets = await import('@/components/pane-shell/tree/presets')
  const { registry } = await import('@/contrib/registry')

  for (const pane of panes) {
    registry.register({ area: 'panes', data: pane.data, id: pane.id, render: () => null, title: pane.id })
  }

  store.watchContributedPanes()

  const groupOf = (paneId: string) => model.findGroupOfPane(store.$layoutTree.get()!, paneId)?.id

  return { groupOf, model, presets, store }
}

const PANES = [
  { data: { placement: 'main' }, id: 'workspace' },
  { data: { placement: 'left' }, id: 'sessions' },
  { data: { dock: { pane: 'workspace', pos: 'right' }, placement: 'right' }, id: 'files' },
  { data: { placement: 'right' }, id: 'review' },
  { data: { dock: { before: 'files', pane: 'files', pos: 'center' }, placement: 'right' }, id: 'brain-pro' },
  { data: { dock: { pane: 'workspace', pos: 'right' }, placement: 'main' }, id: 'thoth:canvas' }
]

describe('side panes keep their side when the app re-homes them', () => {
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

  it('a template that does not name the right column leaves it on the right, not behind the sessions list', async () => {
    const { groupOf, presets } = await boot(defaultTree, PANES)

    presets.applyLayoutPreset('thoth-layout', thothTemplate as never)

    for (const paneId of ['files', 'review', 'brain-pro']) {
      expect(groupOf(paneId)).not.toBe(groupOf('sessions'))
      expect(groupOf(paneId)).not.toBe(groupOf('workspace'))
    }

    // The Brain panel keeps docking beside Files.
    expect(groupOf('brain-pro')).toBe(groupOf('files'))
  }, 30_000)

  it('a right pane adopted while nothing sits on the right gets its own column, not a tab in the chat zone', async () => {
    const chatOnly = {
      type: 'split',
      id: 'root',
      orientation: 'row',
      weights: [1, 3],
      children: [
        { type: 'group', id: 'grp-sessions', panes: ['sessions'], active: 'sessions' },
        { type: 'group', id: 'grp-main', panes: ['workspace'], active: 'workspace' }
      ]
    }

    const { groupOf } = await boot(
      chatOnly,
      PANES.filter(p => p.id !== 'files' && p.id !== 'thoth:canvas')
    )

    expect(groupOf('review')).not.toBe(groupOf('workspace'))
    expect(groupOf('brain-pro')).not.toBe(groupOf('workspace'))
    expect(groupOf('review')).not.toBe(groupOf('sessions'))
  }, 30_000)
})
