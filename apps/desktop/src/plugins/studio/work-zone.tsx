/**
 * The Work zone — the Work step's second level. The project's board in the five lanes a person follows, narrowed
 * to what is blocked, what waits for review or one agent's cards; the card picked opens in the column beside it
 * (card-panel.tsx), where the owner answers, approves or sends it back. The same column holds the automations —
 * what starts on its own, and how it last ran — with the Workflows editor one click away. A new card is one dialog
 * away; the full Kanban page opens from the zone's row and from the card's panel.
 */

import {
  Button,
  cn,
  Codicon,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  ErrorState,
  Input,
  isSubmitEnter,
  Loader,
  relativeTime,
  Textarea,
  Tip,
  useQuery,
  useValue
} from '@hermes/plugin-sdk'
import { useState } from 'react'

import {
  type Automations,
  automationsKey,
  cardsKey,
  fetchAutomations,
  fetchProjectCards,
  type ProjectCard,
  type StudioProject
} from './api'
import { agents, LANES, lanes } from './board-model'
import { CardPanel } from './card-panel'
import { useStudioCopy } from './copy'
import { useStudioLanguage, useZonesCopy, type ZonesCopy } from './copy-zones'
import { SectionLink } from './dashboard-parts'
import { AutomationList } from './dashboard-side'
import { $automationsOpen, openTool } from './navigation'
import { $openCard, useAddCard } from './zone-state'

const POLL_MS = 30_000
const FIELD_LABEL = 'text-[0.75rem] font-medium text-(--ui-text-secondary)'

/** Which cards the lanes show: all, the blocked, those to review, or one agent's. */
type Filter = 'all' | 'blocked' | 'review' | `agent:${string}`

const FILTERS: Record<'all' | 'blocked' | 'review', (card: ProjectCard) => boolean> = {
  all: () => true,
  blocked: card => card.status === 'blocked',
  review: card => card.status === 'review'
}

function matches(filter: Filter, card: ProjectCard): boolean {
  return filter.startsWith('agent:')
    ? card.assignee === filter.slice('agent:'.length)
    : FILTERS[filter as keyof typeof FILTERS](card)
}

function FilterChip({
  active,
  children,
  onClick,
  tone
}: {
  active: boolean
  children: React.ReactNode
  onClick: () => void
  tone?: string
}) {
  return (
    <Button
      aria-pressed={active}
      className={cn(active && 'bg-(--ui-bg-quaternary) text-(--ui-text-primary)', !active && tone)}
      onClick={onClick}
      size="sm"
      variant="ghost"
    >
      {children}
    </Button>
  )
}

function CardTile({ card, open, selected }: { card: ProjectCard; open: () => void; selected: boolean }) {
  const studio = useStudioCopy()
  const language = useStudioLanguage()

  const since =
    card.status === 'running' && card.started_at ? relativeTime(card.started_at * 1000, Date.now(), language) : null

  const line =
    card.status === 'blocked'
      ? studio.waits.blocked
      : card.status === 'review'
        ? studio.waits.review
        : [card.assignee, since].filter(Boolean).join(' · ')

  return (
    <button
      aria-pressed={selected}
      className={cn(
        'flex cursor-pointer flex-col gap-1 rounded-lg bg-(--ui-bg-elevated) px-3 py-2.5 text-left transition-colors hover:bg-(--chrome-action-hover)',
        card.status === 'blocked' && 'shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--ui-red)_55%,transparent)]',
        card.status === 'review' && 'shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--ui-yellow)_55%,transparent)]',
        selected && 'ring-2 ring-ring/50'
      )}
      onClick={open}
      type="button"
    >
      <span
        className={cn(
          'text-[0.8125rem] leading-snug text-(--ui-text-primary)',
          card.status === 'done' && 'text-(--ui-text-secondary)'
        )}
      >
        {card.title}
      </span>
      {line && (
        <span
          className={cn(
            'truncate text-[0.6875rem] text-(--ui-text-tertiary)',
            card.status === 'blocked' && 'text-(--ui-red)',
            card.status === 'review' && 'text-(--ui-yellow)'
          )}
        >
          {line}
        </span>
      )}
    </button>
  )
}

function NewCardDialog({ copy, onClose, project }: { copy: ZonesCopy; onClose: () => void; project: StudioProject }) {
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const add = useAddCard(project.id, copy.newCard.added, copy.failed)
  const ready = Boolean(title.trim()) && !add.isPending

  const submit = () =>
    ready && add.mutate({ body: body.trim(), title: title.trim(), triage: false }, { onSuccess: onClose })

  return (
    <Dialog onOpenChange={open => !open && onClose()} open>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{copy.newCard.title}</DialogTitle>
          <DialogDescription>{copy.newCard.lead}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className={FIELD_LABEL}>{copy.newCard.what}</span>
            <Input
              autoFocus
              maxLength={200}
              onChange={event => setTitle(event.target.value)}
              onKeyDown={event => isSubmitEnter(event) && submit()}
              value={title}
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={FIELD_LABEL}>{copy.newCard.body}</span>
            <Textarea
              className="min-h-20 resize-none"
              maxLength={4000}
              onChange={event => setBody(event.target.value)}
              value={body}
            />
          </label>
        </div>
        <DialogFooter>
          <Button onClick={onClose} variant="text">
            {copy.newCard.cancel}
          </Button>
          <Button disabled={!ready} onClick={submit}>
            {add.isPending ? copy.newCard.creating : copy.newCard.create}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** The column beside the board shows the automations: the card in it gives way. */
function showAutomations(): void {
  $openCard.set(null)
  $automationsOpen.set(true)
}

function AutomationsPanel({ automations, copy }: { automations?: Automations; copy: ZonesCopy }) {
  return (
    <AutomationList
      action={
        <>
          <SectionLink onClick={() => openTool('workflows')}>{copy.automations.editor}</SectionLink>
          <Tip label={copy.automations.close}>
            <Button
              aria-label={copy.automations.close}
              onClick={() => $automationsOpen.set(false)}
              size="icon-sm"
              variant="ghost"
            >
              <Codicon name="close" size="0.75rem" />
            </Button>
          </Tip>
        </>
      }
      automations={automations}
      copy={copy}
    />
  )
}

function Board({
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
  const [filter, setFilter] = useState<Filter>('all')
  const [adding, setAdding] = useState(false)
  const open = useValue($openCard)
  const automationsOpen = useValue($automationsOpen) && !open
  const shown = lanes(cards.filter(card => matches(filter, card)))
  const count = (status: string) => cards.filter(card => card.status === status).length

  return (
    <main className="flex min-w-0 flex-[999_1_40rem] flex-col gap-4 overflow-y-auto px-6 py-5">
      <div className="flex flex-wrap items-center gap-1">
        <FilterChip active={filter === 'all'} onClick={() => setFilter('all')}>
          {copy.work.filters.all} · {cards.length}
        </FilterChip>
        <FilterChip active={filter === 'blocked'} onClick={() => setFilter('blocked')} tone="text-(--ui-red)">
          {copy.work.filters.blocked} · {count('blocked')}
        </FilterChip>
        <FilterChip active={filter === 'review'} onClick={() => setFilter('review')} tone="text-(--ui-yellow)">
          {copy.work.filters.review} · {count('review')}
        </FilterChip>
        {agents(cards).map(agent => (
          <FilterChip
            active={filter === `agent:${agent.name}`}
            key={agent.name}
            onClick={() => setFilter(`agent:${agent.name}`)}
          >
            {agent.name}
          </FilterChip>
        ))}
        <span className="flex-1" />
        {/* The other ways to see the same work, side by side; the one way to add to it stands apart. */}
        <FilterChip
          active={automationsOpen}
          onClick={() => (automationsOpen ? $automationsOpen.set(false) : showAutomations())}
        >
          <Codicon name="zap" size="0.75rem" />
          {copy.automations.title} · {automations?.workflows.length ?? 0}
        </FilterChip>
        <Tip label={copy.work.full}>
          <Button aria-label={copy.work.full} onClick={() => openTool('kanban')} size="sm" variant="ghost">
            <Codicon name="link-external" size="0.75rem" />
            {copy.work.kanban}
          </Button>
        </Tip>
        <span aria-hidden className="mx-1 h-4 w-px bg-(--ui-stroke-tertiary)" />
        <Button onClick={() => setAdding(true)} size="sm">
          <Codicon name="add" size="0.75rem" />
          {copy.work.newCard}
        </Button>
      </div>

      {cards.length ? (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(10rem,1fr))] gap-3">
          {LANES.map(lane => (
            <div className="flex min-w-0 flex-col gap-2" key={lane.id}>
              <span className="flex justify-between text-[0.75rem] font-medium text-(--ui-text-tertiary)">
                <span>{copy.work.lanes[lane.id]}</span>
                <span className="tabular-nums">{shown[lane.id].length}</span>
              </span>
              {shown[lane.id].map(card => (
                <CardTile card={card} key={card.id} open={() => $openCard.set(card.id)} selected={card.id === open} />
              ))}
            </div>
          ))}
        </div>
      ) : (
        <p className="m-0 mt-8 text-center text-[0.8125rem] text-(--ui-text-tertiary)">{copy.work.empty}</p>
      )}
      {adding && <NewCardDialog copy={copy} onClose={() => setAdding(false)} project={project} />}
    </main>
  )
}

export function WorkZone({ project }: { project: StudioProject }) {
  const copy = useZonesCopy()
  const open = useValue($openCard)
  const automationsOpen = useValue($automationsOpen)

  const cards = useQuery({
    queryFn: () => fetchProjectCards(project.id),
    queryKey: cardsKey(project.id),
    refetchInterval: POLL_MS
  })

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

  // A card from another project (left open when the project changed) is not this board's.
  const card = open && cards.data.some(entry => entry.id === open) ? open : null

  return (
    <div className="flex h-full min-h-0 flex-wrap" data-studio-work="">
      <Board automations={automations.data} cards={cards.data} copy={copy} project={project} />
      {automationsOpen && !card ? (
        <aside
          aria-label={copy.automations.title}
          className="min-w-0 flex-[1_1_22rem] overflow-y-auto border-l border-(--ui-stroke-tertiary) px-6 py-5"
          data-studio-automations=""
        >
          <AutomationsPanel automations={automations.data} copy={copy} />
        </aside>
      ) : (
        <CardPanel card={card} project={project} />
      )}
    </div>
  )
}
