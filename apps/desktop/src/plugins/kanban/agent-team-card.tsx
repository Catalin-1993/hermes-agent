/**
 * The Team card on an agent's page: where the agent sits in the team (its role, who it reports to, what it is for),
 * and how it works in the open project (its invocations, its budget and pause). Edited in place, with the same fields
 * as the agent's file on the Agents page; the full team is one click away.
 */

import { Button, Codicon, host, useAgentPageAgent, useQuery, useValue } from '@hermes/plugin-sdk'
import { type ReactNode, useState } from 'react'

import { AboutField, ManagerMenu, TitleField } from './agent-file'
import { AgentActions, BudgetMeter, statusOf } from './agents-view'
import { $boardSlug, $boardView, boardsKey, fetchBoards, useKanbanScope } from './api'
import { useControls } from './inbox'
import { useRoster } from './org-view'
import { cadenceLabel, RhythmTab } from './rhythm-tab'
import { TEAM } from './team-copy'
import { useRhythms } from './team-queries'
import { useKanban } from './ui'

const CARD = TEAM.card

const openTeam = () => {
  $boardView.set('agents')
  host.navigate('/kanban-board')
}

const openBoard = () => {
  $boardView.set('board')
  host.navigate('/kanban-board')
}

function Row({ children, label }: { children: ReactNode; label: string }) {
  return (
    <div className="agent-overview-row">
      <span className="shrink-0">{label}</span>
      <span className="flex min-w-0 flex-1 items-center justify-end gap-1.5 text-(--ui-text-tertiary)">{children}</span>
    </div>
  )
}

function Note({ children }: { children: ReactNode }) {
  return <p className="agent-overview-row text-(--ui-text-tertiary)">{children}</p>
}

export function AgentTeamCard() {
  const agent = useAgentPageAgent()
  const k = useKanban()
  const scope = useKanbanScope()
  const slug = useValue($boardSlug)
  const { data: roster } = useRoster()
  const { data: controls } = useControls()
  const { data: rhythms } = useRhythms()
  const { data: boards } = useQuery({ queryFn: fetchBoards, queryKey: boardsKey(scope), staleTime: 30_000 })
  const [rhythmOpen, setRhythmOpen] = useState(false)

  if (!agent) {
    return null
  }

  if (agent.elsewhere) {
    return <Note>{CARD.elsewhere}</Note>
  }

  const profile = roster?.profiles.find(item => item.name === agent.profile)

  if (!roster || !profile) {
    return <Note>…</Note>
  }

  const control = controls?.agents.find(item => item.profile === agent.profile)
  const rhythm = rhythms?.rhythms[agent.profile]
  const project = boards?.boards.find(board => board.slug === slug)?.name || slug

  return (
    <div className="flex flex-col" data-kanban-agent-team={agent.profile}>
      <Row label={CARD.role}>
        <TitleField k={k} key={profile.title ?? ''} profile={profile} />
      </Row>
      <Row label={k.file.reportsTo}>
        <ManagerMenu k={k} profile={profile} roster={roster.profiles} />
      </Row>
      <div className="agent-overview-row">
        <div className="flex-1">
          <AboutField k={k} key={profile.description} label={CARD.description} profile={profile} />
        </div>
      </div>
      <Row label={CARD.project}>{project}</Row>
      <button
        aria-expanded={rhythmOpen}
        className="agent-overview-row cursor-pointer"
        onClick={() => setRhythmOpen(open => !open)}
        type="button"
      >
        <span className="shrink-0">{CARD.invocations}</span>
        <span className="min-w-0 flex-1 truncate text-end text-(--ui-text-tertiary)">
          {rhythm?.enabled ? k.rhythm.chip(cadenceLabel(k, rhythm.every_minutes)) : k.rhythm.off}
        </span>
        <Codicon name={rhythmOpen ? 'chevron-down' : 'chevron-right'} />
      </button>
      {rhythmOpen && (
        <div className="pb-3">
          <RhythmTab k={k} name={agent.profile} onOpen={openBoard} />
        </div>
      )}
      {control && (
        <>
          <Row label={CARD.budget}>
            <span className="w-40">
              <BudgetMeter agent={control} k={k} />
            </span>
          </Row>
          <div className="agent-overview-row flex-wrap">
            <AgentActions
              agent={control}
              k={k}
              running={0}
              status={statusOf(control, undefined, !!controls?.all_paused)}
            />
          </div>
        </>
      )}
      <div className="agent-overview-footer pt-2">
        <Button onClick={openTeam} variant="textStrong">
          {CARD.openTeam}
        </Button>
      </div>
    </div>
  )
}
