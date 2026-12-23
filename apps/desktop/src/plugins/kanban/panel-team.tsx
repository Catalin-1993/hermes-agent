/**
 * The team as it stands in the project panel: this project's members only, one line each (what they do now, what
 * they finished, what they spent against their limit), the month's spend on top. A member opens their file (load,
 * budget, rhythm, pause); adding one opens the app's New agent dialog, the whole organisation chart the full project view.
 */

import { Button, cn, Codicon, host } from '@hermes/plugin-sdk'

import { $agentFile, $boardView } from './api'
import { HOME } from './home-copy'
import { summarizeBudget } from './home-model'
import { useControls } from './inbox'
import { NewAgentButton } from './new-agent'
import { teamRows } from './overview-model'
import { PANEL } from './panel-copy'
import type { KanbanBoard } from './types'
import { AgentName, Avatar, usd } from './ui'

const t = PANEL.team

/** Every agent, on this project or not, in the main window. */
export const openWholeTeam = () => {
  $boardView.set('agents')
  host.navigate('/kanban-board')
}

export function PanelTeam({ board }: { board: KanbanBoard; onOpen: (id: string) => void }) {
  const { data: controls } = useControls()
  const agents = controls?.agents ?? []
  const rows = teamRows(board)
  const running = board.columns.find(column => column.name === 'running')?.tasks ?? []
  const budget = summarizeBudget(agents, new Date())

  const doing = (name: string, blocked: number) =>
    running.find(task => task.assignee === name)?.title || (blocked ? HOME.team.stuck : HOME.team.free)

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto" data-kanban-panel-team="">
      <div className="flex flex-col gap-3 px-3 pt-3 pb-4">
        <div className="flex items-center gap-3 rounded-lg kanban-surface px-3 py-2">
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-[1.0625rem] leading-tight font-semibold text-foreground tabular-nums">
              {usd(budget.spend)}
            </span>
            <span className="truncate text-[0.6875rem] text-(--ui-text-tertiary)">
              {t.spend} · {budget.budget ? HOME.kpi.budgetOf(usd(budget.budget)) : HOME.kpi.budgetNoLimit}
            </span>
          </span>
          <NewAgentButton className="kanban-gold-button" size="xs">
            <Codicon name="add" size="0.75rem" />
            {HOME.team.add}
          </NewAgentButton>
        </div>

        {rows.length ? (
          <ul className="flex flex-col rounded-lg kanban-surface p-1">
            {rows.map(row => {
              const agent = agents.find(candidate => candidate.profile === row.name)
              const limit = agent?.monthly_budget_usd

              return (
                <li key={row.name}>
                  <button
                    className="flex w-full min-w-0 cursor-pointer items-center gap-2.5 rounded-md px-1.5 py-1.5 text-left transition-colors hover:bg-(--chrome-action-hover)"
                    onClick={() => $agentFile.set(row.name)}
                    type="button"
                  >
                    <Avatar name={row.name} size="1.5rem" />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="flex items-center gap-1.5">
                        <span className="truncate text-[0.8125rem] font-medium text-foreground">
                          <AgentName profile={row.name} />
                        </span>
                        {agent?.paused && (
                          <span className="shrink-0 text-[0.625rem] text-(--ui-yellow)">{t.paused}</span>
                        )}
                      </span>
                      <span
                        className={cn(
                          'truncate text-[0.6875rem]',
                          row.running
                            ? 'text-(--ui-blue)'
                            : row.blocked
                              ? 'text-(--ui-red)'
                              : 'text-(--ui-text-tertiary)'
                        )}
                      >
                        {doing(row.name, row.blocked)}
                      </span>
                    </span>
                    <span className="flex shrink-0 flex-col items-end text-[0.6875rem] leading-tight text-(--ui-text-tertiary) tabular-nums">
                      <span className="text-(--ui-text-secondary)">{HOME.team.doneCount(row.done)}</span>
                      <span>
                        {usd(agent?.month_spend_usd ?? 0)}
                        {limit ? ` / ${usd(limit)}` : ''}
                      </span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="px-1 text-[0.8125rem] text-(--ui-text-tertiary)">{t.empty}</p>
        )}

        <p className="px-1 text-[0.6875rem] text-(--ui-text-tertiary)">{t.hint}</p>
        <Button className="self-start" onClick={openWholeTeam} size="xs" variant="ghost">
          <Codicon name="organization" size="0.75rem" />
          {t.org}
        </Button>
      </div>
    </div>
  )
}
