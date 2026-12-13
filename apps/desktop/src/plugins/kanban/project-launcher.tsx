/**
 * The Projects entry: it opens the open project's Lead chat (the project panel beside it) and gets out of the way.
 * While the chat opens it says so; if it cannot, it says why and offers to try again or the full project view. With
 * no project yet, it offers the project menu to make the first one.
 */

import { Button, Codicon, host, Loader } from '@hermes/plugin-sdk'
import { useEffect, useState } from 'react'

import { $boardSlug } from './api'
import { openLeadFor } from './lead-session'
import { PANEL } from './panel-copy'
import { ProjectPill } from './project-pill'
import { errText } from './ui'

type Phase = { kind: 'empty' } | { kind: 'failed'; message: string } | { kind: 'opening' }

export function ProjectLauncher() {
  const [phase, setPhase] = useState<Phase>({ kind: 'opening' })

  const start = () => {
    setPhase({ kind: 'opening' })
    openLeadFor()
      .then(project => {
        if (!project) {
          setPhase({ kind: 'empty' })
        }
      })
      .catch(err => setPhase({ kind: 'failed', message: errText(err) }))
  }

  // openLeadFor shares one call in flight, so a double mount opens the chat once.
  useEffect(start, [])

  // The first project, made from the menu below, opens as soon as it exists.
  useEffect(() => (phase.kind === 'empty' ? $boardSlug.listen(slug => slug && start()) : undefined), [phase.kind])

  return (
    <div className="grid flex-1 place-items-center px-6 text-center" data-kanban-launcher="">
      {phase.kind === 'opening' ? (
        <Loader type="lemniscate-bloom" />
      ) : phase.kind === 'empty' ? (
        <div className="flex flex-col items-center gap-3">
          <p className="text-sm text-(--ui-text-secondary)">{PANEL.noProject}</p>
          <ProjectPill />
        </div>
      ) : (
        <div className="flex max-w-sm flex-col items-center gap-3">
          <Codicon className="text-(--ui-text-tertiary)" name="warning" size="1.25rem" />
          <p className="text-sm text-foreground">{PANEL.openFailed}</p>
          <p className="text-xs text-(--ui-text-tertiary)">{phase.message}</p>
          <div className="flex gap-2">
            <Button className="kanban-gold-button" onClick={start} size="sm">
              {PANEL.retry}
            </Button>
            <Button onClick={() => host.navigate('/kanban-board')} size="sm" variant="outline">
              {PANEL.fullView}
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
