// The side panel's own rows open from a right-click on its buttons and on the
// empty part of its tab row. Both come from one shared items function, and both
// carry the LIVE keybind hints (⌘\ and ⌘⇧\ — or whatever the user remapped
// them to).
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { $developerToolShown } from '@/app/redesign/developer-tool-panel'
import { PortalPanelMoreContextMenu, usePortalPanelMoreItems } from '@/app/redesign/portal-tab-overflow'
import { group, split } from '@/components/pane-shell/tree/model'
import { TreeGroup } from '@/components/pane-shell/tree/renderer/tree-group'
import { provideZoneHeader } from '@/components/pane-shell/tree/renderer/zone-header-provider'
import { $hiddenTreePanes, $layoutTree } from '@/components/pane-shell/tree/store'
import { registry } from '@/contrib/registry'
import { formatCombo } from '@/lib/keybinds/combo'
import { $bindings } from '@/store/keybinds'
import { OVERVIEW_PANE_ID } from '@/store/overview-pane'
import { $shellChoice } from '@/store/shell-variant'
import { stubMenuDomApis, stubResizeObserver } from '@/test/jsdom'

let disposePanes: (() => void) | null = null

const rowsOf = () =>
  [...screen.getAllByRole('menuitem')].map(row => ({
    label: row.textContent ?? ''
  }))

/** A tree whose right column IS the tool panel (files + review + terminal
 *  stacked, no workspace among them), so $developerToolShown reads true and
 *  the shared row says Hide — the on-screen state the menu names. */
function mountPanelTree() {
  disposePanes?.()
  const disposers = [
    registry.register({ area: 'panes', data: { placement: 'main' }, id: 'workspace', render: () => null, title: 'Chat' }),
    registry.register({ area: 'panes', data: { placement: 'right' }, id: 'files', render: () => null, title: 'Files' }),
    registry.register({ area: 'panes', data: { placement: 'right' }, id: 'review', render: () => null, title: 'Review' }),
    registry.register({ area: 'panes', data: { placement: 'bottom' }, id: 'terminal', render: () => null, title: 'Terminal' })
  ]
  disposePanes = () => {
    disposers.forEach(dispose => dispose())
    disposePanes = null
  }

  $layoutTree.set(
    split(
      'row',
      [group(['workspace'], { id: 'grp-main' }), group(['files', 'review', 'terminal'], { id: 'grp-tools' })],
      [3, 1],
      'spl-tools'
    )
  )
}

beforeEach(() => {
  stubMenuDomApis()
  stubResizeObserver()
  $shellChoice.set(true)
  $hiddenTreePanes.set(new Set())
  // The LIVE bindings the hints must follow — not hardcoded chords.
  $bindings.set({ 'view.toggleRightSidebar': ['mod+\\'], 'layout.editMode': ['mod+shift+\\'] })
})

afterEach(() => {
  cleanup()
  disposePanes?.()
  $layoutTree.set(null)
  $shellChoice.set(null)
  $bindings.set({})
})

/** What a right-click on the panel's buttons lists. */
function buttonRows(shownPanes: readonly string[]) {
  const { unmount } = render(
    <MemoryRouter>
      <PortalPanelMoreContextMenu shownPanes={shownPanes}>
        <div data-slot="portal-panel-tools">tools</div>
      </PortalPanelMoreContextMenu>
    </MemoryRouter>
  )

  fireEvent.contextMenu(screen.getByText('tools'), { button: 2 })
  const rows = rowsOf()
  unmount()

  return rows
}

describe('a right-click on the side panel\u2019s buttons', () => {
  it('lists the panel\u2019s own rows, with live hints', () => {
    mountPanelTree()
    expect($developerToolShown.get()).toBe(true)

    const labels = buttonRows([OVERVIEW_PANE_ID, 'files', 'review']).map(row => row.label)

    // The hints are formatted from $bindings, so the assertion follows the platform's tokens
    // instead of hardcoding a chord.
    expect(labels).toEqual([
      expect.stringContaining(formatCombo('mod+\\')),
      expect.stringMatching(/Close tool tabs/),
      expect.stringContaining(formatCombo('mod+shift+\\'))
    ])
    expect(labels[0]).toMatch(/Hide right sidebar/)
    expect(labels[2]).toMatch(/Layout editor/)
  })

  it('names the row Show while the panel is closed, and drops Close tool tabs when nothing can close', () => {
    // No tree: nothing on screen, so the row names what a click does — Show.
    expect($developerToolShown.get()).toBe(false)

    const rows = buttonRows([OVERVIEW_PANE_ID])
    expect(rows.some(row => /Show right sidebar/.test(row.label))).toBe(true)
    expect(rows.some(row => /Close tool tabs/.test(row.label))).toBe(false)
    expect(rows.some(row => /Layout editor/.test(row.label))).toBe(true)
  })
})

// The redesign's side panel serves the same rows from the header's EMPTY
// areas: the strip's gap (through the shell's gapMenu, served by the zone
// menu) and the header's own padding/spacer (through the header's trigger).
// Tabs keep their own zone-menu verbs; only the empty chrome answers with the
// shared rows.
describe('the side panel header\u2019s empty areas', () => {
  beforeAll(() =>
    provideZoneHeader((node, zone) => {
      // The same shared items function the panel's buttons use.
      const gapMenu = usePortalPanelMoreItems(zone.shown)

      return {
        conversationBar: false,
        conversationHeader: null,
        gapMenu,
        hideNewTab: true,
        stripVisible: true,
        stripless: true
      }
    })
  )

  const sideZone = () => group([OVERVIEW_PANE_ID, 'files'], { id: 'grp-side', tabStrip: 'always' })

  function mountSideZone() {
    disposePanes?.()
    const disposers = [
      registry.register({ area: 'panes', data: { placement: 'right' }, id: OVERVIEW_PANE_ID, render: () => null, title: 'Overview' }),
      registry.register({ area: 'panes', data: { placement: 'right' }, id: 'files', render: () => <div>Files</div>, title: 'Files' }),
      registry.register({ area: 'panes', data: { placement: 'main' }, id: 'workspace', render: () => null, title: 'Chat' })
    ]
    disposePanes = () => {
      disposers.forEach(dispose => dispose())
      disposePanes = null
    }

    const zone = sideZone()
    $layoutTree.set(split('row', [group(['workspace'], { id: 'grp-main' }), zone], [3, 1], 'spl-side'))
    render(
      <MemoryRouter>
        <TreeGroup node={zone} parentAxis="row" />
      </MemoryRouter>
    )

    return zone
  }

  it('opens the shared rows from the strip gap and from the header\u2019s own padding', () => {
    vi.stubGlobal('CSS', { escape: (value: string) => value })
    mountPanelTree()
    mountSideZone()

    const referenceRows = buttonRows([OVERVIEW_PANE_ID, 'files'])

    // Reference captured with the panel tree mounted: the row names Hide.
    expect(referenceRows.some(row => /Hide right sidebar/.test(row.label))).toBe(true)

    // The strip's GAP (empty space of the tab row, no chip under the pointer).
    const zoneNode = globalThis.document.querySelector<HTMLElement>('[data-tree-group="grp-side"]')!
    const strip = zoneNode.querySelector<HTMLElement>('[data-zone-tabstrip="grp-side"]')!
    fireEvent.contextMenu(strip, { button: 2 })
    expect(rowsOf()).toEqual(referenceRows)

    // The header's own padding (outside the strip — the spacer pixels).
    cleanup()
    mountSideZone()
    const header = globalThis.document.querySelector<HTMLElement>('[data-tree-group="grp-side"] [data-panel-header]')!
    fireEvent.contextMenu(header, { button: 2 })
    expect(rowsOf()).toEqual(referenceRows)
  })

  it('keeps the tab\u2019s own verbs for a right-click on the tab itself', () => {
    vi.stubGlobal('CSS', { escape: (value: string) => value })
    mountSideZone()

    const tab = globalThis.document.querySelector<HTMLElement>('[data-tree-group="grp-side"] [data-tree-tab="files"]')!
    fireEvent.contextMenu(tab, { button: 2 })

    const rows = rowsOf()
    // The tab's menu, not the panel's: the shared rows are absent.
    expect(rows.some(row => /Hide right sidebar/.test(row.label))).toBe(false)
    expect(rows.some(row => /Close/.test(row.label))).toBe(true)
  })
})
