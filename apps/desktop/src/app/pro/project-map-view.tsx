/** Brain (Pro Mode): the map of the project a chat works in — the idea, the way there, what was decided, kept for later
 *  or dropped. It is written from the project's own history the first time it is opened, and again when asked. */

import { useEffect } from 'react'

import { Codicon } from '@/components/ui/codicon'
import { useI18n } from '@/i18n'

import type { ProjectMapLive } from './board-live'
import type { ProjectMap } from './board-model'
import { PaneLine, PaneLines, PaneLink, PaneMeter } from './pane-page'
import { useAgo } from './pro-ui'

interface MapPart {
  id: string
  label: string
  lines: { meta?: string; note?: string; text: string }[]
}

function useMapParts(map: ProjectMap): MapPart[] {
  const { t } = useI18n()
  const copy = t.pro.board

  return [
    {
      id: 'decisions',
      label: copy.decisions,
      lines: map.decisions.map(({ date, text }) => ({ meta: date, text }))
    },
    {
      id: 'branches',
      label: copy.branches,
      lines: map.branches.map(({ name, note, state }) => ({ meta: copy.branchState[state], note, text: name }))
    },
    { id: 'parked', label: copy.parked, lines: map.parked.map(text => ({ text })) },
    { id: 'failed', label: copy.failed, lines: map.failed.map(text => ({ text })) }
  ].filter(part => part.lines.length > 0)
}

function MapBody({ live, map }: { live: ProjectMapLive; map: ProjectMap }) {
  const { t } = useI18n()
  const parts = useMapParts(map)

  return (
    <>
      <p className="pane-text">{map.idea}</p>
      {live.total > 0 && (
        <section className="pane-part">
          <PaneMeter done={live.done} label={t.pro.board.ofTotal(live.done, live.total)} total={live.total} />
          <PaneLines>
            {map.milestones.map(step => (
              <PaneLine
                key={step.name}
                mark={<Codicon data-done={step.done || undefined} name={step.done ? 'pass' : 'circle-large-outline'} />}
              >
                {step.name}
              </PaneLine>
            ))}
          </PaneLines>
        </section>
      )}
      {parts.map(part => (
        <section className="pane-part" key={part.id}>
          <h4>{part.label}</h4>
          <PaneLines>
            {part.lines.map(line => (
              <PaneLine key={line.text} meta={line.meta}>
                {line.text}
                {line.note && <span className="pane-remark">{line.note}</span>}
              </PaneLine>
            ))}
          </PaneLines>
        </section>
      ))}
    </>
  )
}

export function ProjectMapView({ live }: { live: ProjectMapLive }) {
  const { t } = useI18n()
  const copy = t.pro.board
  const { error, map, path, write, writing } = live
  const ago = useAgo(map?.at)

  // The first look at a project writes its map, once.
  useEffect(() => {
    if (!map && !writing && !error) {
      write()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once a project, not again as its map is being written
  }, [path])

  return (
    <>
      {map ? <MapBody live={live} map={map} /> : <p className="pane-text">{writing ? copy.mapping : copy.notYet}</p>}
      {error && <p className="pane-text pane-alert">{error}</p>}
      <div className="pane-links">
        <PaneLink disabled={writing} onClick={write}>
          {copy.refresh}
        </PaneLink>
        {ago && <span className="pane-remark">{copy.updated(ago)}</span>}
      </div>
    </>
  )
}
