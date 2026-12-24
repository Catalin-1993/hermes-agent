import './home.css'

import { useStore } from '@nanostores/react'
import type * as React from 'react'
import { useCallback, useEffect, useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Codicon } from '@/components/ui/codicon'
import { Loader } from '@/components/ui/loader'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { useI18n } from '@/i18n'
import { $gatewayState } from '@/store/session'

import { LibraryHeader } from '../library-browser'
import { ViewSwitch } from '../view-switch'

import {
  $atlasMode,
  $atlasRevision,
  $atlasSelection,
  $atlasWakeTried,
  ATLAS_MODES,
  type AtlasNode,
  type AtlasOverview,
  type AtlasState,
  fetchAtlasGraph,
  fetchAtlasOverview,
  refreshAtlas,
  selectionKindFor,
  wakeAtlas
} from './atlas-data'
import { AtlasDetail } from './atlas-detail'
import { AtlasGraph } from './atlas-graph'
import { AtlasSide } from './atlas-side'
import { aroundNode, buildModel, type GraphData } from './graph-model'
import { GraphDisplayMenu, GraphLegend, GraphSearch } from './graph-tools'
import { $graphView, resetGraphView, setGraphView } from './graph-view'

type Phase = 'loading' | 'waking' | AtlasState

/** The page is wider than it is tall; the themes are packed to that shape. */
const GRAPH_ASPECT = 1.35

/** Reads the overview and the graph for the current mode; a sleeping local memory is woken once. */
function useAtlas() {
  const mode = useStore($atlasMode)
  const revision = useStore($atlasRevision)
  // Asked again once the backend is connected: a read sent before it would only report the socket.
  const connected = useStore($gatewayState) === 'open'
  const [phase, setPhase] = useState<Phase>('loading')
  const [message, setMessage] = useState('')
  const [overview, setOverview] = useState<AtlasOverview | null>(null)
  const [graph, setGraph] = useState<GraphData | null>(null)
  useEffect(() => {
    if (!connected) {
      return
    }

    let live = true

    const load = async () => {
      const reply = await fetchAtlasOverview()

      if (!live) {
        return
      }

      if (reply.state === 'asleep' && !$atlasWakeTried.get()) {
        $atlasWakeTried.set(true)
        setPhase('waking')
        const woke = await wakeAtlas().catch(() => null)

        if (live && woke?.state === 'ready') {
          refreshAtlas()
        } else if (live) {
          setPhase('asleep')
        }

        return
      }

      setOverview(reply.overview ?? null)
      setMessage(reply.message ?? '')
      setPhase(reply.state)
    }

    load().catch(error => {
      if (live) {
        setMessage(error instanceof Error ? error.message : String(error))
        setPhase('error')
      }
    })

    return () => {
      live = false
    }
  }, [connected, revision])

  useEffect(() => {
    if (phase !== 'ready') {
      return
    }

    let live = true

    setGraph(null)
    fetchAtlasGraph(mode).then(
      reply =>
        live &&
        setGraph(
          reply.state === 'ready' ? { links: reply.links ?? [], nodes: reply.nodes ?? [] } : { links: [], nodes: [] }
        ),
      () => live && setGraph({ links: [], nodes: [] })
    )

    return () => {
      live = false
    }
  }, [mode, phase, revision])

  return { graph, message, mode, overview, phase }
}

function StateCard({
  action,
  body,
  icon,
  spin = false,
  title
}: {
  action?: React.ReactNode
  body: string
  icon: string
  spin?: boolean
  title: string
}) {
  return (
    <div className="grid size-full place-items-center p-8">
      <div className="max-w-sm text-center">
        <span className="mx-auto mb-4 grid size-11 place-items-center rounded-2xl bg-(--ui-bg-tertiary) text-(--ui-text-tertiary)">
          <Codicon name={icon} size="1.125rem" spinning={spin} />
        </span>
        <div className="text-sm font-medium text-(--ui-text-primary)">{title}</div>
        <p className="mt-1.5 mb-0 text-xs leading-relaxed text-(--ui-text-tertiary)">{body}</p>
        {action && <div className="mt-4">{action}</div>}
      </div>
    </div>
  )
}

interface LibraryMemoryProps {
  actions: React.ReactNode
  /** Back to the items, as a list or a grid. */
  onItems: () => void
  tabs: React.ReactNode
}

/** The Library's Graph view: the agent's memory as its graph, large, with the memory at a glance beside it. */
export function LibraryMemory({ actions, onItems, tabs }: LibraryMemoryProps) {
  const copy = useI18n().t.library.home
  const { graph, message, mode, overview, phase } = useAtlas()
  // A picked memory takes the side column's place; closing it brings the summary back.
  const selection = useStore($atlasSelection)

  const onSelect = useCallback(
    (node: AtlasNode | null) =>
      $atlasSelection.set(node ? { id: node.id, kind: selectionKindFor($atlasMode.get()), label: node.label } : null),
    []
  )

  const { around } = useStore($graphView)

  const whole = useMemo(() => (graph?.nodes.length ? buildModel(graph, mode, GRAPH_ASPECT) : null), [graph, mode])

  const model = useMemo(
    () => (graph && whole && around ? buildModel(aroundNode(graph, around.id), mode, GRAPH_ASPECT, whole) : whole),
    [around, graph, mode, whole]
  )

  // Another kind of memory has other themes and links: the tools start again with it.
  useEffect(() => resetGraphView, [mode])

  const retry = (
    <Button onClick={refreshAtlas} size="sm" variant="outline">
      {copy.retry}
    </Button>
  )

  const states: Partial<Record<Phase, React.ReactNode>> = {
    asleep: <StateCard action={retry} body={copy.asleepBody} icon="debug-pause" title={copy.asleepTitle} />,
    error: <StateCard action={retry} body={message || copy.errorBody} icon="warning" title={copy.errorTitle} />,
    provider: <StateCard body={copy.providerBody} icon="database" title={copy.providerTitle} />,
    waking: <StateCard body={copy.wakingBody} icon="loading" spin title={copy.wakingTitle} />
  }

  const counts = overview?.counts

  const modeOptions = ATLAS_MODES.filter(id => id !== 'experience' || (counts?.experience ?? 0) > 0).map(id => ({
    id,
    label: (
      <>
        {copy.modes[id]}
        {counts && (
          <span className="text-(--ui-text-quaternary) tabular-nums">
            {id === 'entities' ? counts.entities : counts[id]}
          </span>
        )}
      </>
    )
  }))

  return (
    <>
      <LibraryHeader
        actions={actions}
        tabs={tabs}
        tools={
          <>
            {model && (
              <>
                <GraphSearch mode={mode} model={model} />
                <GraphDisplayMenu model={model} />
              </>
            )}
            <ViewSwitch onItems={onItems} view="graph" />
          </>
        }
      />
      <div className="library-home-frame library-gutter min-h-0 flex-1 px-8 pb-6" data-library-home>
        <div className="library-home library-column h-full">
          <section className="library-home-graph relative flex min-h-0 flex-col" data-memory-kind={mode}>
            {phase === 'ready' && (
              <div className="pt-4">
                <SegmentedControl
                  className="[&>button]:px-3 [&>button]:py-1 [&>button]:text-xs"
                  onChange={id => {
                    $atlasSelection.set(null)
                    $atlasMode.set(id)
                  }}
                  options={modeOptions}
                  sizing="content"
                  value={mode}
                />
              </div>
            )}

            <div className="relative min-h-0 flex-1">
              {phase === 'ready' ? (
                !graph ? (
                  <div className="grid size-full place-items-center">
                    <Loader />
                  </div>
                ) : model ? (
                  <AtlasGraph mode={mode} model={model} onSelect={onSelect} />
                ) : (
                  <StateCard
                    body={copy.emptyModeBody}
                    icon="circle-large-outline"
                    title={copy.emptyModeTitle(copy.modes[mode])}
                  />
                )
              ) : phase === 'loading' ? (
                <div className="grid size-full place-items-center">
                  <Loader />
                </div>
              ) : (
                states[phase]
              )}
              {phase === 'ready' && around && (
                <Button
                  className="absolute top-3 left-0"
                  onClick={() => setGraphView({ around: null })}
                  size="sm"
                  variant="outline"
                >
                  {copy.onlyAround(around.label)}
                  <Codicon aria-label={copy.detail.showWhole} name="close" size="0.75rem" />
                </Button>
              )}
            </div>

            {phase === 'ready' && model && <GraphLegend model={model} />}
          </section>

          <aside className="library-home-side relative min-h-0 overflow-hidden border-l border-(--ui-stroke-quaternary) pt-4">
            {selection ? (
              <AtlasDetail model={model} />
            ) : (
              <div className="size-full overflow-y-auto">
                {overview && phase === 'ready' ? (
                  <AtlasSide overview={overview} />
                ) : (
                  <div className="px-5 py-4 text-xs leading-relaxed text-(--ui-text-tertiary)">{copy.sideIdle}</div>
                )}
              </div>
            )}
          </aside>
        </div>
      </div>
    </>
  )
}
