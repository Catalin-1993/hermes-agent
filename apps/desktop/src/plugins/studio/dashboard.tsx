/**
 * The project's dashboard — Studio's first level. One calm page: the project and its numbers; what waits on the
 * owner, each with the action that settles it; the work, folded into five lanes; the results as charts. Beside
 * them: the idea, the automations, the agents and the project's Library folder (dashboard-side.tsx). Every title
 * leads into its zone, and the plugins' whole pages open on demand from the header.
 */

import { Button, ChartFigure, cn, ErrorState, Loader, parseChartSpec, useQuery } from '@hermes/plugin-sdk'

import {
  type Automations,
  automationsKey,
  cardsKey,
  fetchAutomations,
  fetchProjectCards,
  fetchWaiting,
  type ProjectCard,
  type StudioProject,
  type WaitingItem,
  waitingKey
} from './api'
import { finishedPerDay, LANES, lanes, projectNumbers } from './board-model'
import { useStudioCopy } from './copy'
import { useStudioLanguage, useZonesCopy, type ZonesCopy } from './copy-zones'
import { DISPLAY, Mark, NumberTile, Quiet, Row, Section, SectionLink } from './dashboard-parts'
import { DashboardSide } from './dashboard-side'
import { openTab, openTool } from './navigation'
import { useMakeReport, useReportAvailable } from './save-hooks'
import { openCard } from './zone-state'

const POLL_MS = 30_000
const LANE_PREVIEW = 2

function Numbers({ automations, cards, copy }: { automations?: Automations; cards: ProjectCard[]; copy: ZonesCopy }) {
  const n = projectNumbers(cards)
  const flows = automations?.workflows ?? []
  const automatic = flows.filter(flow => flow.trigger !== 'manual').length

  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(9.5rem,1fr))] gap-3">
      <NumberTile label={copy.numbers.running} value={n.running} />
      <NumberTile label={copy.numbers.blocked} tone="text-(--ui-red)" value={n.blocked} />
      <NumberTile label={copy.numbers.review} tone="text-(--ui-yellow)" value={n.review} />
      <NumberTile label={copy.numbers.done} of={copy.numbers.of(n.total)} tone="text-(--ui-green)" value={n.done} />
      <NumberTile label={copy.numbers.automatic} of={copy.numbers.of(flows.length)} value={automatic} />
    </div>
  )
}

const WAIT: Record<'blocked' | 'review' | 'run', { icon: string; tone: string }> = {
  blocked: { icon: 'question', tone: 'text-(--ui-red)' },
  review: { icon: 'eye', tone: 'text-(--ui-yellow)' },
  run: { icon: 'type-hierarchy-sub', tone: 'text-(--ui-yellow)' }
}

function Waiting({ copy, items }: { copy: ZonesCopy; items: WaitingItem[] }) {
  const studio = useStudioCopy()

  return (
    <Section count={items.length} title={copy.waiting.title}>
      {items.length ? (
        <ul className="m-0 flex list-none flex-col p-0">
          {items.map(item => {
            const kind = item.kind === 'card' ? item.status : 'run'

            const label =
              item.kind === 'run' ? copy.waiting.open : copy.waiting[item.status === 'blocked' ? 'answer' : 'review']

            return (
              <Row
                end={
                  <Button
                    onClick={() => (item.kind === 'card' ? openCard(item.id) : openTool('workflows'))}
                    size="sm"
                    variant="secondary"
                  >
                    {label}
                  </Button>
                }
                key={`${item.kind}:${item.id}`}
                lead={<Mark icon={WAIT[kind].icon} tone={WAIT[kind].tone} />}
                line={item.kind === 'card' ? studio.waits[item.status] : studio.waits.run}
                title={item.title || studio.tabs.automations}
              />
            )
          })}
        </ul>
      ) : (
        <Quiet>{copy.waiting.none}</Quiet>
      )}
    </Section>
  )
}

function WorkLanes({ cards, copy }: { cards: ProjectCard[]; copy: ZonesCopy }) {
  const byLane = lanes(cards)

  return (
    <Section
      action={<SectionLink onClick={() => openTool('kanban')}>{copy.work.full}</SectionLink>}
      onOpen={() => openTab('work')}
      title={copy.work.title}
    >
      {cards.length ? (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(8.5rem,1fr))] gap-2.5">
          {LANES.map(lane => {
            const own = byLane[lane.id]

            return (
              <div className="flex min-w-0 flex-col gap-1.5" key={lane.id}>
                <span
                  className={cn(
                    'text-[0.75rem] text-(--ui-text-tertiary)',
                    lane.id === 'done' && own.length && 'text-(--ui-green)'
                  )}
                >
                  {copy.work.lanes[lane.id]} · {own.length}
                </span>
                {own.slice(0, LANE_PREVIEW).map(card => (
                  <button
                    className={cn(
                      'cursor-pointer truncate rounded-lg bg-(--ui-bg-quaternary) px-2.5 py-2 text-left text-[0.75rem] text-(--ui-text-primary) transition-colors hover:bg-(--chrome-action-hover)',
                      card.status === 'blocked' &&
                        'shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--ui-red)_55%,transparent)]'
                    )}
                    key={card.id}
                    onClick={() => openCard(card.id)}
                    title={card.title}
                    type="button"
                  >
                    {card.title}
                  </button>
                ))}
                {own.length > LANE_PREVIEW && (
                  <span className="text-[0.6875rem] text-(--ui-text-tertiary)">
                    {copy.work.more(own.length - LANE_PREVIEW)}
                  </span>
                )}
              </div>
            )
          })}
        </div>
      ) : (
        <Quiet>{copy.work.empty}</Quiet>
      )}
    </Section>
  )
}

function Results({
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
  const studio = useStudioCopy()
  const language = useStudioLanguage()
  const days = finishedPerDay(cards, new Date())
  const dayLabel = new Intl.DateTimeFormat(language, { day: 'numeric', month: 'short' })
  const label = (day: string) => dayLabel.format(new Date(`${day}T12:00:00`))
  const week = automations?.week ?? { failed: 0, succeeded: 0 }

  const perDay = parseChartSpec(
    JSON.stringify({
      categories: days.map(entry => label(entry.day)),
      kind: 'bar',
      series: [{ data: days.map(entry => entry.count), name: copy.results.chart }],
      subtitle: copy.results.chartLabel(label(days[0].day), label(days[days.length - 1].day)),
      title: copy.results.chart
    })
  )

  const runs = parseChartSpec(
    JSON.stringify({
      kind: 'donut',
      slices: [
        { name: copy.results.succeeded(week.succeeded), value: week.succeeded },
        { name: copy.results.failed(week.failed), value: week.failed }
      ],
      title: copy.results.runs
    })
  )

  const canReport = useReportAvailable()
  const report = useMakeReport(project)

  return (
    <Section
      action={canReport ? <SectionLink onClick={() => report.mutate()}>{studio.results.makeReport}</SectionLink> : null}
      onOpen={() => openTab('results')}
      title={copy.results.title}
    >
      <div className="grid grid-cols-[repeat(auto-fit,minmax(16rem,1fr))] gap-4">
        {'spec' in perDay && <ChartFigure spec={perDay.spec} toolbar={false} />}
        {week.succeeded + week.failed > 0 && 'spec' in runs ? (
          <ChartFigure spec={runs.spec} toolbar={false} />
        ) : (
          <Quiet>{copy.results.noRuns}</Quiet>
        )}
      </div>
    </Section>
  )
}

export function Dashboard({ project }: { project: StudioProject }) {
  const copy = useZonesCopy()

  const cards = useQuery({
    queryFn: () => fetchProjectCards(project.id),
    queryKey: cardsKey(project.id),
    refetchInterval: POLL_MS
  })

  const waiting = useQuery({ queryFn: fetchWaiting, queryKey: waitingKey, refetchInterval: POLL_MS })
  const automations = useQuery({ queryFn: fetchAutomations, queryKey: automationsKey, refetchInterval: POLL_MS })

  if (cards.isPending) {
    return (
      <div className="grid h-full place-items-center">
        <Loader type="lemniscate-bloom" />
      </div>
    )
  }

  if (cards.isError) {
    return (
      <div className="grid h-full place-items-center p-8">
        <ErrorState description={cards.error instanceof Error ? cards.error.message : undefined} title={copy.failed}>
          <Button onClick={() => void cards.refetch()} variant="secondary">
            {copy.retry}
          </Button>
        </ErrorState>
      </div>
    )
  }

  const items = (waiting.data ?? []).filter(item => item.kind === 'run' || item.project === project.id)

  return (
    <div className="h-full overflow-y-auto" data-studio-dashboard="">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-8 pt-8 pb-14">
        <header className="flex flex-col gap-2">
          <h1 className={cn(DISPLAY, 'm-0 text-[2.25rem] leading-[1.05] text-(--ui-text-primary)')}>{project.name}</h1>
          {project.goal && <p className="m-0 max-w-2xl text-[0.875rem] text-(--ui-text-secondary)">{project.goal}</p>}
        </header>
        <Numbers automations={automations.data} cards={cards.data} copy={copy} />
        <div className="flex flex-wrap items-start gap-10">
          <div className="flex min-w-0 flex-[999_1_34rem] flex-col gap-9">
            <Waiting copy={copy} items={items} />
            <WorkLanes cards={cards.data} copy={copy} />
            <Results automations={automations.data} cards={cards.data} copy={copy} project={project} />
          </div>
          <DashboardSide automations={automations.data} cards={cards.data} copy={copy} project={project} />
        </div>
      </div>
    </div>
  )
}
