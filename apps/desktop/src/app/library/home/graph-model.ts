import {
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  forceX,
  forceY,
  type Simulation,
  type SimulationNodeDatum
} from 'd3-force'

import type { AtlasLink, AtlasMode, AtlasNode } from './atlas-data'

/** The graph as it is drawn: every node with its size, its group and its place. */

export interface GraphNode extends AtlasNode, SimulationNodeDatum {
  /** The group it belongs to, or `null` when it stands apart from all of them. */
  group: null | number
  /** 0 (few links / mentions) → 1 (many). */
  heat: number
  r: number
  x: number
  y: number
}

export interface GraphLink {
  source: GraphNode
  /** Its weight among the graph's links, 0 → 1. */
  strength: number
  target: GraphNode
  type: string
}

export interface GraphGroup {
  count: number
  name: string
}

export interface GraphModel {
  groups: GraphGroup[]
  links: GraphLink[]
  neighbours: ReadonlyMap<string, readonly GraphNode[]>
  nodes: GraphNode[]
  sim: Simulation<GraphNode, undefined>
}

export interface GraphData {
  links: readonly AtlasLink[]
  nodes: readonly AtlasNode[]
}

/** The groups' colours, largest group first; what stands apart is drawn in the page's quiet ink. */
export const GROUP_VARS = [
  '--memory-world',
  '--memory-entities',
  '--memory-experience',
  '--memory-observation',
  '--memory-rose',
  '--memory-teal'
] as const

const MAX_GROUPS = GROUP_VARS.length
/** Two linked records are a pair, not a theme. */
const MIN_GROUP = 3
const LAYOUT_TICKS = 320

type Edge = readonly [a: number, b: number, weight: number]

/** One round of the Louvain method: each vertex joins the neighbouring community it is most tied to, beyond
 *  what the sizes alone would give — so one name mentioned everywhere does not swallow the whole graph. */
function gather(count: number, edges: readonly Edge[]): number[] {
  const adjacent = Array.from({ length: count }, () => [] as (readonly [number, number])[])
  const degree = new Array<number>(count).fill(0)
  let total = 0

  for (const [a, b, w] of edges) {
    degree[a] += w
    degree[b] += w
    total += w

    if (a !== b) {
      adjacent[a].push([b, w])
      adjacent[b].push([a, w])
    }
  }

  const community = degree.map((_, i) => i)
  const volume = [...degree]
  let moved = total > 0

  for (let round = 0; moved && round < 20; round++) {
    moved = false

    for (let i = 0; i < count; i++) {
      const own = community[i]
      const pull = new Map([[own, 0]])

      volume[own] -= degree[i]

      for (const [j, w] of adjacent[i]) {
        pull.set(community[j], (pull.get(community[j]) ?? 0) + w)
      }

      const gain = (c: number) => (pull.get(c) ?? 0) - (degree[i] * volume[c]) / (2 * total)
      let best = own

      for (const c of pull.keys()) {
        if (gain(c) > gain(best) + 1e-9) {
          best = c
        }
      }

      volume[best] += degree[i]
      community[i] = best
      moved ||= best !== own
    }
  }

  const compact = new Map([...new Set(community)].map((c, i) => [c, i]))

  return community.map(c => compact.get(c)!)
}

/** Communities among the links: gathered, then the communities themselves gathered, until nothing joins. */
export function communities(count: number, edges: readonly Edge[]): number[] {
  let label = Array.from({ length: count }, (_, i) => i)
  let size = count
  let level = edges

  for (;;) {
    const joined = gather(size, level)
    const next = new Set(joined).size

    label = label.map(l => joined[l])

    if (next === size) {
      return label
    }

    size = next
    level = level.map(([a, b, w]) => [joined[a], joined[b], w] as const)
  }
}

/** A record's own words. Fact texts carry " | When: … | Involving: …" tails, and their labels are cut short. */
export const nodeName = (node: Pick<AtlasNode, 'label' | 'text'>) => node.text.split(' | ')[0].trim() || node.label

export const shortLabel = (node: Pick<AtlasNode, 'label' | 'text'>, max: number) => {
  const text = nodeName(node)

  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text
}

const words = (text: string) => new Set(text.match(/[\p{L}\p{N}]{3,}/gu) ?? [])

/** What a group is about: its strongest entity, or the word its facts share and the others do not. */
function nameGroups(members: readonly GraphNode[][], all: readonly GraphNode[], mode: AtlasMode): string[] {
  const strongest = (group: readonly GraphNode[]) => group.reduce((a, b) => (b.weight > a.weight ? b : a))

  if (mode === 'entities') {
    return members.map(group => shortLabel(strongest(group), 24))
  }

  const spoken = new Map<string, number>()
  const wordsOf = new Map(all.map(node => [node.id, words(node.text || node.label)]))

  wordsOf.forEach(set => set.forEach(word => spoken.set(word, (spoken.get(word) ?? 0) + 1)))

  const taken = new Set<string>()

  return members.map(group => {
    const here = new Map<string, number>()

    group.forEach(node => wordsOf.get(node.id)!.forEach(word => here.set(word, (here.get(word) ?? 0) + 1)))

    let best = ''
    let bestScore = 0

    for (const [word, count] of here) {
      // A name (capitalised) says more than a common word used as often.
      const score = count * Math.log(all.length / spoken.get(word)!) * (/^\p{Lu}/u.test(word) ? 1.6 : 1)

      if (count > 1 && score > bestScore && !taken.has(word.toLowerCase())) {
        best = word
        bestScore = score
      }
    }

    taken.add(best.toLowerCase())

    return best ? best[0].toUpperCase() + best.slice(1) : shortLabel(strongest(group), 24)
  })
}

interface Spot extends SimulationNodeDatum {
  r: number
}

/** Where each group stands: circles sized by their members, packed close in the shape of the page. */
function packGroups(counts: readonly number[], aspect: number): Spot[] {
  const spots: Spot[] = counts.map((count, i) => ({
    r: 30 + 31 * Math.sqrt(count),
    x: Math.cos(i * 2.4) * 160 * Math.sqrt(i) * aspect,
    y: Math.sin(i * 2.4) * 160 * Math.sqrt(i)
  }))

  forceSimulation(spots)
    .force('x', forceX<Spot>(0).strength(0.05 / aspect))
    .force('y', forceY<Spot>(0).strength(0.05 * aspect))
    .force('collide', forceCollide<Spot>(spot => spot.r + 14).iterations(3))
    .stop()
    .tick(240)

  return spots
}

function findGroups(nodes: GraphNode[], links: readonly GraphLink[]): GraphNode[][] {
  const index = new Map(nodes.map((node, i) => [node, i]))
  const label = communities(
    nodes.length,
    links.map(link => [index.get(link.source)!, index.get(link.target)!, 0.2 + link.strength] as const)
  )
  const byLabel = new Map<number, GraphNode[]>()

  nodes.forEach((node, i) => byLabel.set(label[i], [...(byLabel.get(label[i]) ?? []), node]))

  return [...byLabel.values()]
    .filter(group => group.length >= MIN_GROUP)
    .sort((a, b) => b.length - a.length)
    .slice(0, MAX_GROUPS)
}

function keepGroups(nodes: GraphNode[], whole: GraphModel): GraphNode[][] {
  const groupOf = new Map(whole.nodes.map(node => [node.id, node.group]))

  return whole.groups.map((_, group) => nodes.filter(node => groupOf.get(node.id) === group))
}

/** Sizes, groups and places for one view of the memory. The layout runs to rest here, before anything is drawn,
 *  so the graph opens still and the same memory always opens the same way. */
export function buildModel(
  { links, nodes }: GraphData,
  mode: AtlasMode,
  aspect: number,
  /** The whole graph when only a part is drawn: its themes and their colours are kept. */
  whole?: GraphModel
): GraphModel {
  const heaviest = Math.max(1, ...nodes.map(node => node.weight))
  const strongestLink = Math.max(0.001, ...links.map(link => link.weight))
  const largest = mode === 'entities' ? 17 : 10
  const placed = nodes.map((node): GraphNode => {
    const heat = Math.sqrt(node.weight / heaviest)

    return { ...node, group: null, heat, r: 3.5 + (largest - 3.5) * heat, x: 0, y: 0 }
  })
  const index = new Map(placed.map((node, i) => [node.id, i]))
  const drawn = links.flatMap((link): GraphLink[] => {
    const source = placed[index.get(link.source) ?? -1]
    const target = placed[index.get(link.target) ?? -1]

    return source && target && source !== target
      ? [{ source, strength: link.weight / strongestLink, target, type: link.type }]
      : []
  })

  const members = whole ? keepGroups(placed, whole) : findGroups(placed, drawn)

  members.forEach((group, i) => group.forEach(node => (node.group = i)))

  const names = whole?.groups.map(group => group.name) ?? nameGroups(members, placed, mode)
  const apart = placed.filter(node => node.group === null).length
  const spots = packGroups([...members.map(group => group.length), ...(apart ? [apart] : [])], aspect)
  const spotOf = (node: GraphNode) => spots[node.group ?? members.length]

  // Each group starts as a sunflower around its spot, its strongest record in the middle.
  for (const group of [...members, placed.filter(node => node.group === null)]) {
    ;[...group]
      .sort((a, b) => b.weight - a.weight)
      .forEach((node, i) => {
        node.x = spotOf(node).x! + Math.cos(i * 2.4) * 16 * Math.sqrt(i)
        node.y = spotOf(node).y! + Math.sin(i * 2.4) * 16 * Math.sqrt(i)
      })
  }

  const sim = forceSimulation(placed)
    .force(
      'link',
      forceLink<GraphNode, GraphLink>(drawn)
        .distance(link => link.source.r + link.target.r + 34)
        .strength(link => (link.source.group === link.target.group ? 0.12 + 0.2 * link.strength : 0.004))
    )
    .force('charge', forceManyBody<GraphNode>().strength(-110).distanceMax(240))
    .force(
      'collide',
      forceCollide<GraphNode>(node => node.r + (node.heat > 0.75 && mode === 'entities' ? 22 : 13)).iterations(2)
    )
    .force('x', forceX<GraphNode>(node => spotOf(node).x!).strength(0.09))
    .force('y', forceY<GraphNode>(node => spotOf(node).y!).strength(0.09))
    .stop()

  sim.tick(LAYOUT_TICKS)

  const neighbours = new Map<string, GraphNode[]>(placed.map(node => [node.id, []]))

  for (const { source, target } of drawn) {
    neighbours.get(source.id)!.push(target)
    neighbours.get(target.id)!.push(source)
  }

  neighbours.forEach(list => list.sort((a, b) => b.weight - a.weight))

  return {
    groups: members.map((group, i) => ({ count: group.length, name: names[i] })),
    links: drawn,
    neighbours,
    nodes: placed,
    sim
  }
}

/** One record and what it is linked to, on their own. */
export function aroundNode(graph: GraphData, id: string): GraphData {
  const near = new Set([id])

  for (const { source, target } of graph.links) {
    if (source === id || target === id) {
      near.add(source).add(target)
    }
  }

  return {
    links: graph.links.filter(link => near.has(link.source) && near.has(link.target)),
    nodes: graph.nodes.filter(node => near.has(node.id))
  }
}

/** The records whose words hold every word asked for, names that start with it first. */
export function findNodes<T extends Pick<AtlasNode, 'label' | 'text' | 'weight'>>(
  nodes: readonly T[],
  query: string,
  limit: number
): T[] {
  // Read without accents, so typing without them still finds the name.
  const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
  const asked = plain(query).split(/\s+/).filter(Boolean)

  if (!asked.length) {
    return []
  }

  return nodes
    .map(node => ({ label: plain(node.label), node, text: plain(`${node.label} ${node.text}`) }))
    .filter(({ text }) => asked.every(word => text.includes(word)))
    .sort(
      (a, b) =>
        Number(b.label.startsWith(asked[0])) - Number(a.label.startsWith(asked[0])) || b.node.weight - a.node.weight
    )
    .slice(0, limit)
    .map(({ node }) => node)
}
