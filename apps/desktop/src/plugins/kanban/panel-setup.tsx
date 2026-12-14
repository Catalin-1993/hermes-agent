/**
 * The project panel's Setup tab: the same cards a plain project shows (Files & memory, Abilities, How it runs), with
 * this project in them. Its instructions are the brief every new task reads; its files are the project folder's plus
 * the ones on its tasks; Automations, Team, Rules, Goals and Settings open their pages in the panel.
 */

import {
  atom,
  host,
  type InstructionsSource,
  type ProjectPanelTab,
  ProjectSetup,
  ProjectSetupRow,
  useQuery,
  useQueryClient,
  useValue
} from '@hermes/plugin-sdk'

import {
  $boardSlug,
  $boardView,
  attachmentsKey,
  boardsKey,
  type BoardView,
  fetchBoardAttachments,
  updateBoard,
  useKanbanScope
} from './api'
import { teamRows } from './overview-model'
import { PANEL } from './panel-copy'
import { useProjectMeta } from './project-meta'
import { useRules } from './team-queries'
import type { KanbanBoard } from './types'

const m = PANEL.menu
const s = PANEL.setup
const v = PANEL.menuValue

/** The panel's tab, kept while the app runs: a page opened from Setup leads back to Setup. */
export const $panelTab = atom<ProjectPanelTab>('overview')

const open = (view: BoardView) => () => $boardView.set(view)

/** The brief, as the project's instructions: what every new task reads first. */
function useBrief(): InstructionsSource {
  const meta = useProjectMeta()
  const qc = useQueryClient()
  const scope = useKanbanScope()

  return {
    hint: s.instructionsHint,
    note: s.instructionsNote,
    save: async text => {
      if (meta) {
        await updateBoard(meta.slug, { description: text.trim() })
        await qc.invalidateQueries({ queryKey: boardsKey(scope) })
      }
    },
    text: meta ? (meta.description ?? '') : undefined
  }
}

function FilesRows() {
  const scope = useKanbanScope()
  const slug = useValue($boardSlug)
  const usage = useValue(host.state.focusedUsage)
  const pct = typeof usage?.context_percent === 'number' ? Math.round(usage.context_percent) : null

  const { data } = useQuery({
    queryFn: fetchBoardAttachments,
    queryKey: attachmentsKey(scope, slug),
    staleTime: 60_000
  })

  return (
    <>
      <ProjectSetupRow
        icon="files"
        label={s.taskFiles}
        onClick={open('context')}
        value={v.files(data?.attachments.length ?? 0)}
      />
      <ProjectSetupRow
        icon="pulse"
        label={s.memory}
        onClick={open('context')}
        value={pct === null ? undefined : s.memoryValue(pct)}
      />
    </>
  )
}

function RunsRows({ board }: { board: KanbanBoard }) {
  const rules = useRules()
  const active = rules.data?.rules?.filter(rule => rule.enabled !== false).length

  return (
    <>
      <ProjectSetupRow
        icon="organization"
        label={m.agents}
        onClick={open('agents')}
        value={v.agents(teamRows(board).length)}
      />
      <ProjectSetupRow
        icon="law"
        label={m.rules}
        onClick={open('rules')}
        value={active === undefined ? undefined : v.rules(active)}
      />
      <ProjectSetupRow icon="target" label={m.goals} onClick={open('goals')} />
      <ProjectSetupRow icon="settings-gear" label={m.settings} onClick={open('settings')} />
    </>
  )
}

export function PanelSetup({ board }: { board: KanbanBoard }) {
  const meta = useProjectMeta()
  const instructions = useBrief()

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto" data-kanban-panel-setup="">
      <div className="px-3 pt-3 pb-4">
        <ProjectSetup
          automations={<ProjectSetupRow icon="clock" label={m.automations} onClick={open('automations')} />}
          filesExtra={<FilesRows />}
          folder={meta?.default_workdir?.trim() || null}
          instructions={instructions}
          onDraft={draft => void host.composer.insertText(null, draft)}
          runs={<RunsRows board={board} />}
        />
      </div>
    </div>
  )
}
