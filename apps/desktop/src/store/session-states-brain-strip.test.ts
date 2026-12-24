// @vitest-environment jsdom
import { beforeEach, expect, it, vi } from 'vitest'

const KEY = 'hermes.desktop.sessionTiles.v2'

/** The stores as a launch finds them, with Pro Mode as given. */
async function launch(pro: boolean, onScreen: string[] = []) {
  vi.resetModules()
  const { setProMode } = await import('./pro-mode')
  setProMode(pro)
  const { $layoutTree } = await import('@/components/pane-shell/tree/store')
  const { group } = await import('@/components/pane-shell/tree/model')
  $layoutTree.set(group(['workspace', ...onScreen.map(id => `session-tile:${id}`)], { id: 'main' }))
  const { $activeGatewayProfile } = await import('./profile')
  const tiles = await import('./session-states')

  return {
    ...tiles,
    goTo: (profile: string) => $activeGatewayProfile.set(profile),
    setProMode,
    tabs: () =>
      tiles.$sessionTiles.get().map(tile => `${tile.storedSessionId}@${tile.ownerRoute?.profile ?? 'the window'}`)
  }
}

beforeEach(() => window.localStorage.clear())

it('keeps every tab of Brain in one row while the window goes from agent to agent, each on its own agent', async () => {
  const { closeSessionTile, goTo, openSessionTile, tabs } = await launch(true)

  openSessionTile('a')
  goTo('doctor')
  expect(tabs()).toEqual(['a@default'])

  openSessionTile('b')
  goTo('coach')
  expect(tabs()).toEqual(['a@default', 'b@doctor'])

  goTo('default')
  closeSessionTile('a')
  goTo('doctor')
  expect(tabs()).toEqual(['b@doctor'])
})

it('finds the same row at the next launch, an emptied one included', async () => {
  const first = await launch(true)
  first.openSessionTile('a')
  first.goTo('doctor')

  const second = await launch(true, ['a'])
  expect(second.tabs()).toEqual(['a@default'])
  second.closeSessionTile('a')

  expect((await launch(true, ['a'])).tabs()).toEqual([])
})

it('starts from the tabs on screen, not from every one an agent ever left open', async () => {
  window.localStorage.setItem(
    KEY,
    JSON.stringify({ coach: [{ storedSessionId: 'old' }], doctor: [{ storedSessionId: 'open' }] })
  )

  expect((await launch(true, ['open'])).tabs()).toEqual(['open@doctor'])
})

it('drops a deleted agent’s tabs and leaves the others', async () => {
  const { dropTilesForProfile, goTo, openSessionTile, tabs } = await launch(true)

  openSessionTile('a')
  goTo('doctor')
  openSessionTile('b')
  dropTilesForProfile('doctor')
  expect(tabs()).toEqual(['a@default'])
})

it('goes back to a row for each agent with Pro Mode off', async () => {
  const { goTo, openSessionTile, setProMode, tabs } = await launch(false)

  openSessionTile('a')
  goTo('doctor')
  expect(tabs()).toEqual([])

  setProMode(true)
  openSessionTile('b')
  setProMode(false)
  expect(tabs()).toEqual([])
  goTo('default')
  expect(tabs()).toEqual(['a@the window'])
})
