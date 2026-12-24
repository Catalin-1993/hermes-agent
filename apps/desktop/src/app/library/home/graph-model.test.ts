import { describe, expect, it } from 'vitest'

import type { AtlasLink, AtlasNode } from './atlas-data'
import { aroundNode, buildModel, communities, findNodes } from './graph-model'
import { fitCamera, zoomAt } from './graph-scene'

const node = (id: string, weight = 1, text = id): AtlasNode => ({ date: null, id, label: id, text, weight })
const link = (source: string, target: string): AtlasLink => ({ source, target, type: 'semantic', weight: 1 })

/** Every record of a set linked to every other. */
const tied = (ids: string[]) => ids.flatMap((a, i) => ids.slice(i + 1).map(b => link(a, b)))

const KITCHEN = ['Restaurant', 'Menu', 'Terrace', 'Chef']
const APP = ['Brain', 'Library', 'Inbox', 'Kanban']

const graph = {
  links: [...tied(KITCHEN), ...tied(APP), link('Menu', 'Inbox')],
  nodes: [...KITCHEN, ...APP, 'Alone'].map((id, i) => node(id, id === 'Restaurant' || id === 'Brain' ? 20 : i + 1))
}

describe('the memory graph', () => {
  it('gathers what is tied together into themes named after their strongest record', () => {
    const model = buildModel(graph, 'entities', 1.4)
    const groupOf = (id: string) => model.nodes.find(entry => entry.id === id)!.group

    expect(model.groups.map(group => group.name).sort()).toEqual(['Brain', 'Restaurant'])
    expect(new Set(KITCHEN.map(groupOf)).size).toBe(1)
    expect(groupOf('Chef')).not.toBe(groupOf('Kanban'))
    expect(groupOf('Alone')).toBeNull()
  })

  it('keeps themes apart when one name is linked to everything', () => {
    const everyone = [...KITCHEN, ...APP]
    const at = new Map([...everyone, 'Me'].map((id, i) => [id, i]))
    const edges = [...tied(KITCHEN), ...tied(APP), ...everyone.map(id => link('Me', id))].map(
      ({ source, target }) => [at.get(source)!, at.get(target)!, 1] as const
    )
    const label = communities(at.size, edges)

    expect(label[at.get('Menu')!]).not.toBe(label[at.get('Inbox')!])
  })

  it('names a theme of facts by the word they share and the others do not', () => {
    const facts = ['a', 'b', 'c'].map(id => node(id, 1, `Ana prefers Vienna for ${id}`))
    const others = ['x', 'y', 'z'].map(id => node(id, 1, `Ana follows Bitcoin on ${id}`))
    const model = buildModel(
      { links: [...tied(['a', 'b', 'c']), ...tied(['x', 'y', 'z'])], nodes: [...facts, ...others] },
      'world',
      1.4
    )

    expect(model.groups.map(group => group.name).sort()).toEqual(['Bitcoin', 'Vienna'])
  })

  it('leaves room between records, and opens the same way every time', () => {
    const [a, b] = [buildModel(graph, 'entities', 1.4), buildModel(graph, 'entities', 1.4)]

    expect(a.nodes.map(({ x, y }) => [x, y])).toEqual(b.nodes.map(({ x, y }) => [x, y]))

    for (const one of a.nodes) {
      for (const other of a.nodes) {
        expect(one === other || Math.hypot(one.x - other.x, one.y - other.y) > one.r + other.r).toBe(true)
      }
    }
  })

  it('shows one record with only what it is linked to', () => {
    expect(
      aroundNode(graph, 'Menu')
        .nodes.map(entry => entry.id)
        .sort()
    ).toEqual(['Chef', 'Inbox', 'Menu', 'Restaurant', 'Terrace'])
  })

  it('finds a record without its accents, names that start with the words first', () => {
    const nodes = [node('Bitcoin', 50, 'în cărți'), node('Cărți', 2), node('Prater', 9)]

    expect(findNodes(nodes, 'carti', 5).map(entry => entry.id)).toEqual(['Cărți', 'Bitcoin'])
    expect(findNodes(nodes, '  ', 5)).toEqual([])
  })

  it('fits every record on the page, and zooms around the point held', () => {
    const { nodes } = buildModel(graph, 'entities', 1.4)
    const camera = fitCamera(nodes, 800, 500)

    for (const { x, y } of nodes) {
      expect(camera.x + x * camera.k).toBeGreaterThan(0)
      expect(camera.x + x * camera.k).toBeLessThan(800)
      expect(camera.y + y * camera.k).toBeGreaterThan(0)
      expect(camera.y + y * camera.k).toBeLessThan(500)
    }

    const closer = zoomAt(camera, 1.5, 200, 100)

    expect((200 - closer.x) / closer.k).toBeCloseTo((200 - camera.x) / camera.k)
    expect(closer.k).toBeGreaterThan(camera.k)
  })
})
