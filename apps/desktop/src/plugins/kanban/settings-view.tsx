/**
 * Project settings: who leads the project (the orchestrator that runs the Lead chat and splits the work), the
 * dispatcher's knobs, and the way to the full project view, where the four-column Board and every page stand in the
 * main window.
 */

import { Button, Codicon, host, useQuery } from '@hermes/plugin-sdk'

import { fetchOrchestration, orchestrationKey, useKanbanScope } from './api'
import { Panel } from './home-ui'
import { OrchestrationPanel } from './orchestration'
import { PANEL } from './panel-copy'
import type { KanbanBoard } from './types'

const s = PANEL.settings

export function BoardSettings(_props: { board: KanbanBoard; onOpen: (id: string) => void }) {
  const scope = useKanbanScope()
  const { data } = useQuery({ queryFn: fetchOrchestration, queryKey: orchestrationKey(scope), staleTime: 30_000 })

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto" data-kanban-settings="">
      <div className="mx-auto flex w-full max-w-[48rem] flex-col gap-3 px-3 pt-3 pb-4">
        <Panel icon="person" title={s.lead}>
          <p className="text-[0.8125rem] text-(--ui-text-secondary)">
            {s.leadLine(data?.resolved_orchestrator_profile || '…')}
          </p>
        </Panel>
        <Panel icon="settings-gear" title={s.dispatch}>
          <OrchestrationPanel compact />
        </Panel>
        <Panel icon="project" title={s.full}>
          <p className="text-xs text-(--ui-text-tertiary)">{s.fullLine}</p>
          <Button className="self-start" onClick={() => host.navigate('/kanban-board')} size="sm" variant="outline">
            <Codicon name="link-external" size="0.75rem" />
            {s.full}
          </Button>
        </Panel>
      </div>
    </div>
  )
}
