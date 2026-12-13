import { afterEach, expect, it } from 'vitest'

import { registry } from '@/contrib/registry'

import { dockPluginSidePanes } from './plugin-pane-dock'

const disposers: (() => void)[] = []

afterEach(() =>
  disposers
    .splice(0)
    .reverse()
    .forEach(dispose => dispose())
)

const sidePane = (id: string, data: Record<string, unknown>) =>
  disposers.push(registry.register({ area: 'panes', data: { placement: 'right', ...data }, id, source: 'plugin:x' }))

const minWidthOf = (id: string) =>
  (registry.getArea('panes').find(pane => pane.id === id)?.data as undefined | { minWidth?: string })?.minWidth

it('lets a docked plugin pane laid out for a narrow panel keep its own floor, and gives the rest room', () => {
  sidePane('x:narrow', { minWidth: '17.5rem' })
  sidePane('x:wide', {})
  disposers.push(dockPluginSidePanes())

  expect(minWidthOf('x:narrow')).toBe('17.5rem')
  expect(minWidthOf('x:wide')).toBe('min(30rem, 40vw)')
})
