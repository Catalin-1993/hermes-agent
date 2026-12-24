import { useEffect, useRef, useState } from 'react'

import { MemoryCard, MemoryRecord } from '@/components/memory/memory-card'
import { Button } from '@/components/ui/button'
import { Codicon } from '@/components/ui/codicon'
import { Tip } from '@/components/ui/tooltip'
import { useI18n } from '@/i18n'

import { $atlasSelection, type AtlasMode, type AtlasNode, selectionKindFor } from './atlas-data'
import { type GraphModel, nodeName } from './graph-model'
import { createGraphScene, type GraphHover, type GraphScene } from './graph-scene'
import { groupColor } from './graph-tools'
import { $graphView } from './graph-view'

const ZOOM_STEP = 1.4

interface AtlasGraphProps {
  mode: AtlasMode
  model: GraphModel
  onSelect: (node: AtlasNode | null) => void
}

/** The memory as a graph, straight on the page: records sized by how much they come up, in the colour of their
 *  theme, with the view's own controls in the corner. */
export function AtlasGraph({ mode, model, onSelect }: AtlasGraphProps) {
  const copy = useI18n().t.library.home
  const wrapRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const sceneRef = useRef<GraphScene | null>(null)
  const [hover, setHover] = useState<GraphHover | null>(null)
  const heaviest = Math.max(1, ...model.nodes.map(node => node.weight))

  // oxlint-disable-next-line hermes-desktop/no-atom-mirrored-ref -- the ref holds the canvas's own handle, not a reactive value
  useEffect(() => {
    const scene = createGraphScene({
      canvas: canvasRef.current!,
      mode,
      model,
      onHover: setHover,
      onPick: onSelect,
      view: $graphView.get(),
      wrap: wrapRef.current!
    })

    sceneRef.current = scene

    const stopView = $graphView.listen(scene.setView)

    const stopSelection = $atlasSelection.subscribe(picked =>
      scene.pick(picked?.kind === selectionKindFor(mode) ? picked.id : null)
    )

    return () => {
      stopView()
      stopSelection()
      scene.destroy()
      setHover(null)
    }
  }, [mode, model, onSelect])

  const controls = [
    { icon: 'zoom-in', label: copy.zoomIn, run: () => sceneRef.current?.zoom(ZOOM_STEP) },
    { icon: 'zoom-out', label: copy.zoomOut, run: () => sceneRef.current?.zoom(1 / ZOOM_STEP) },
    { icon: 'screen-full', label: copy.fit, run: () => sceneRef.current?.fit() }
  ]

  return (
    <div className="relative size-full min-h-0 overflow-hidden" ref={wrapRef}>
      <canvas
        aria-label={copy.graphLabel}
        className="library-home-canvas absolute inset-0 block size-full touch-none"
        ref={canvasRef}
        role="img"
        tabIndex={0}
      />
      {hover && (
        <MemoryCard
          anchor={{
            bottom: hover.y + hover.r,
            left: hover.x - hover.r,
            right: hover.x + hover.r,
            top: hover.y - hover.r
          }}
          kind={mode}
          tint={groupColor(hover.node.group)}
        >
          <MemoryRecord
            date={hover.node.date}
            kind={mode}
            label={nodeName(hover.node)}
            strength={hover.node.weight / heaviest}
            text={hover.node.text}
            weight={hover.node.weight}
          />
        </MemoryCard>
      )}
      <div aria-label={copy.zoom} className="library-home-zoom absolute right-0 bottom-3 flex flex-col" role="group">
        {controls.map(({ icon, label, run }) => (
          <Tip key={icon} label={label} side="left">
            <Button aria-label={label} onClick={run} size="icon-sm" variant="ghost">
              <Codicon name={icon} size="0.875rem" />
            </Button>
          </Tip>
        ))}
      </div>
    </div>
  )
}
