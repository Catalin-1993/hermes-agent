/**
 * The dashboard's side column: the idea (the goal, a field that turns a thought into a card to sort, the ideas
 * still to sort), the automations with what starts them and how they last ran, the agents and who is stuck, and
 * the latest of the project's Library folder.
 */

import { Codicon, Input, isSubmitEnter, library, relativeTime, StatusDot, useQuery } from '@hermes/plugin-sdk'
import { type ReactNode, useState } from 'react'

import type { Automations, ProjectCard, StudioProject } from './api'
import { agents } from './board-model'
import { useStudioCopy } from './copy'
import { useStudioLanguage, type ZonesCopy } from './copy-zones'
import { Quiet, Row, Section, SectionLink } from './dashboard-parts'
import { openAutomations, openTab, openTool } from './navigation'
import { libraryKey, useSaveToLibrary } from './save-hooks'
import { openCard, useAddCard } from './zone-state'

const IDEAS_SHOWN = 3
const LIBRARY_SHOWN = 4

function Idea({ cards, copy, project }: { cards: ProjectCard[]; copy: ZonesCopy; project: StudioProject }) {
  const [text, setText] = useState('')
  const add = useAddCard(project.id, copy.idea.added, copy.failed)
  const toSort = cards.filter(card => card.status === 'triage').slice(0, IDEAS_SHOWN)

  const submit = () => {
    const title = text.trim()

    if (title && !add.isPending) {
      add.mutate({ title, triage: true }, { onSuccess: () => setText('') })
    }
  }

  return (
    <Section onOpen={() => openTab('idea')} title={copy.idea.title}>
      <label className="flex flex-col gap-1.5">
        <span className="text-[0.75rem] text-(--ui-text-tertiary)">{copy.idea.hint}</span>
        <Input
          disabled={add.isPending}
          maxLength={200}
          onChange={event => setText(event.target.value)}
          onKeyDown={event => isSubmitEnter(event) && submit()}
          placeholder={copy.idea.placeholder}
          value={text}
        />
      </label>
      {toSort.length ? (
        <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
          {toSort.map(card => (
            <li key={card.id}>
              <button
                className="-mx-1.5 w-[calc(100%+0.75rem)] cursor-pointer truncate rounded-md px-1.5 py-1 text-left text-[0.8125rem] text-(--ui-text-secondary) transition-colors hover:bg-(--chrome-action-hover) hover:text-(--ui-text-primary)"
                onClick={() => openCard(card.id)}
                type="button"
              >
                {card.title}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <Quiet>{copy.idea.none}</Quiet>
      )}
    </Section>
  )
}

const RUN_TONE: Record<string, 'bad' | 'good' | 'muted' | 'warn'> = {
  failed: 'bad',
  rejected: 'bad',
  succeeded: 'good',
  waiting: 'warn'
}

/** The automations, each with what starts it and how it last ran — on the dashboard (leading into the Work zone's
 *  panel), and as that panel (with its own actions at the right of the title). */
export function AutomationList({
  action,
  automations,
  copy,
  onOpen
}: {
  action?: ReactNode
  automations?: Automations
  copy: ZonesCopy
  onOpen?: () => void
}) {
  const language = useStudioLanguage()
  const flows = automations?.workflows ?? []

  return (
    <Section action={action} onOpen={onOpen} title={copy.automations.title}>
      {flows.length ? (
        <ul className="m-0 flex list-none flex-col p-0">
          {flows.map(flow => {
            const run = flow.last_run

            const last = run
              ? `${copy.automations.last[run.status] ?? run.status} · ${relativeTime(run.created_at * 1000, Date.now(), language)}`
              : copy.automations.never

            return (
              <Row
                key={flow.id}
                lead={<StatusDot tone={run ? (RUN_TONE[run.status] ?? 'muted') : 'muted'} />}
                line={`${copy.automations.triggers[flow.trigger] ?? flow.trigger} · ${last}`}
                title={flow.name}
              />
            )
          })}
        </ul>
      ) : (
        <Quiet>{copy.automations.none}</Quiet>
      )}
    </Section>
  )
}

function Agents({ cards, copy }: { cards: ProjectCard[]; copy: ZonesCopy }) {
  const team = agents(cards)

  return (
    <Section title={copy.agents.title}>
      {team.length ? (
        <ul className="m-0 flex list-none flex-col p-0">
          {team.map(agent => (
            <Row
              end={
                <span
                  className={
                    agent.state === 'blocked'
                      ? 'text-[0.75rem] text-(--ui-red)'
                      : agent.state === 'working'
                        ? 'text-[0.75rem] text-(--ui-green)'
                        : 'text-[0.75rem] text-(--ui-text-tertiary)'
                  }
                >
                  {agent.state === 'blocked' ? copy.agents.blocked(agent.blocked) : copy.agents[agent.state]}
                </span>
              }
              key={agent.name}
              lead={
                <span className="grid size-7 place-items-center rounded-full bg-(--ui-bg-quaternary) text-[0.6875rem] font-semibold text-(--ui-text-secondary) uppercase">
                  {agent.name.slice(0, 1)}
                </span>
              }
              line={agent.on ?? undefined}
              title={agent.name}
            />
          ))}
        </ul>
      ) : (
        <Quiet>{copy.agents.none}</Quiet>
      )}
    </Section>
  )
}

function ProjectLibrary({ copy, project }: { copy: ZonesCopy; project: StudioProject }) {
  const studio = useStudioCopy()
  const language = useStudioLanguage()
  const save = useSaveToLibrary(project)
  const folder = project.library_folder

  const items = useQuery({
    enabled: Boolean(folder),
    queryFn: () => library.list(folder),
    queryKey: libraryKey(folder)
  })

  const shown = (items.data ?? []).filter(item => !item.trashed_at).slice(0, LIBRARY_SHOWN)

  return (
    <Section
      action={
        <SectionLink onClick={() => save.mutate()}>
          {save.isPending ? studio.results.saving : studio.results.save}
        </SectionLink>
      }
      onOpen={() => openTool('library')}
      title={copy.library.title}
    >
      {shown.length ? (
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {shown.map(item => (
            <li className="flex items-center gap-2 text-[0.8125rem] text-(--ui-text-primary)" key={item.id}>
              <Codicon
                className="shrink-0 text-(--ui-text-tertiary)"
                name={item.kind === 'folder' ? 'folder' : 'note'}
                size="0.8125rem"
              />
              <span className="min-w-0 flex-1 truncate">{item.title}</span>
              <span className="shrink-0 text-[0.75rem] text-(--ui-text-tertiary)">
                {relativeTime(item.updated_at * 1000, Date.now(), language)}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <Quiet>{copy.library.empty}</Quiet>
      )}
    </Section>
  )
}

export function DashboardSide({
  automations,
  cards,
  copy,
  project
}: {
  automations?: Automations
  cards: ProjectCard[]
  copy: ZonesCopy
  project: StudioProject
}) {
  return (
    <aside className="flex min-w-0 flex-[1_1_20rem] flex-col gap-9">
      <Idea cards={cards} copy={copy} project={project} />
      <AutomationList automations={automations} copy={copy} onOpen={openAutomations} />
      <Agents cards={cards} copy={copy} />
      <ProjectLibrary copy={copy} project={project} />
    </aside>
  )
}
