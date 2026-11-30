/**
 * The Work zone's card panel: one card of the project, with the decision it waits for in front — a blocked card
 * shows the agent's question and takes the owner's answer (it goes back to work), a card to review is approved
 * or sent back with a note — then its words, what it produced, its activity, and the plugins' actions on it
 * (Workflows' "Automate this"). Everything else about the card is one click away, in the full Kanban.
 */

import {
  Badge,
  Button,
  cn,
  Codicon,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
  ErrorState,
  host,
  KanbanCardActionItems,
  Loader,
  MessageTextContent,
  relativeTime,
  Textarea,
  useKanbanCardActions,
  useMutation,
  useQuery,
  useQueryClient
} from '@hermes/plugin-sdk'
import { useState } from 'react'

import {
  answerCard,
  type CardDetail,
  cardKey,
  cardsKey,
  fetchCard,
  reviewCard,
  type StudioProject,
  waitingKey
} from './api'
import { useStudioCopy } from './copy'
import { useStudioLanguage, useZonesCopy, type ZonesCopy } from './copy-zones'
import { DISPLAY } from './dashboard-parts'
import { openTool } from './navigation'
import { openBoard } from './project'

const BADGE: Record<string, 'default' | 'destructive' | 'muted' | 'success' | 'warn'> = {
  blocked: 'destructive',
  done: 'success',
  review: 'warn',
  running: 'default'
}

const LABEL = 'text-[0.75rem] font-medium text-(--ui-text-secondary)'

const errorText = (error: unknown, fallback: string) =>
  error instanceof Error && error.message ? error.message : fallback

/** The write that settles a card, then a refresh of the card, the board and what waits. */
function useSettle(project: StudioProject, card: string, copy: ZonesCopy) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ write }: { done: string; write: () => Promise<unknown> }) => write(),
    onError: error => host.notify({ kind: 'error', message: errorText(error, copy.failed) }),
    onSuccess: (_, { done }) => {
      void queryClient.invalidateQueries({ queryKey: cardKey(project.id, card) })
      void queryClient.invalidateQueries({ queryKey: cardsKey(project.id) })
      void queryClient.invalidateQueries({ queryKey: waitingKey })
      host.notify({ kind: 'success', message: done })
    }
  })
}

function Question({ card, copy, project }: { card: CardDetail; copy: ZonesCopy; project: StudioProject }) {
  const [text, setText] = useState('')
  const settle = useSettle(project, card.id, copy)

  const send = () =>
    settle.mutate(
      { done: copy.card.answered, write: () => answerCard(project.id, card.id, text.trim()) },
      { onSuccess: () => setText('') }
    )

  return (
    <div className="flex flex-col gap-2.5 rounded-xl bg-(--ui-bg-elevated) p-3.5">
      <span className="text-[0.75rem] text-(--ui-text-tertiary)">{copy.card.asks(card.assignee || '—')}</span>
      <p className="m-0 text-[0.8125rem] leading-relaxed text-(--ui-text-primary)">
        {card.question || copy.card.noQuestion}
      </p>
      <label className="flex flex-col gap-1.5">
        <span className={LABEL}>{copy.card.yourAnswer}</span>
        <Textarea
          className="min-h-20 resize-none"
          maxLength={4000}
          onChange={event => setText(event.target.value)}
          placeholder={copy.card.yourAnswerPlaceholder}
          value={text}
        />
      </label>
      <Button className="self-end" disabled={!text.trim() || settle.isPending} onClick={send} size="sm">
        {copy.card.sendAnswer}
      </Button>
    </div>
  )
}

function Review({ card, copy, project }: { card: CardDetail; copy: ZonesCopy; project: StudioProject }) {
  const [note, setNote] = useState('')
  const settle = useSettle(project, card.id, copy)

  const decide = (approve: boolean) =>
    settle.mutate({
      done: approve ? copy.card.approved : copy.card.sentBack,
      write: () => reviewCard(project.id, card.id, { approve, note: note.trim() })
    })

  return (
    <div className="flex flex-col gap-2.5 rounded-xl bg-(--ui-bg-elevated) p-3.5">
      {card.result && (
        <div className="text-[0.8125rem] leading-relaxed text-(--ui-text-primary)">
          <MessageTextContent text={card.result} />
        </div>
      )}
      <Textarea
        className="min-h-16 resize-none"
        maxLength={4000}
        onChange={event => setNote(event.target.value)}
        placeholder={copy.card.notePlaceholder}
        value={note}
      />
      <span className="flex justify-end gap-2">
        <Button disabled={settle.isPending} onClick={() => decide(false)} size="sm" variant="secondary">
          {copy.card.sendBack}
        </Button>
        <Button disabled={settle.isPending} onClick={() => decide(true)} size="sm">
          {copy.card.approve}
        </Button>
      </span>
    </div>
  )
}

/** The plugins' actions on the card (Workflows' "Automate this"), behind "…" — only when there are some. */
function CardActions({ card, copy, project }: { card: CardDetail; copy: ZonesCopy; project: StudioProject }) {
  const target = {
    assignee: card.assignee,
    body: card.body,
    board: project.board,
    id: card.id,
    status: card.status,
    title: card.title
  }

  if (!useKanbanCardActions(target).length) {
    return null
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button aria-label={copy.card.actions} size="icon-xs" variant="ghost">
          <Codicon name="ellipsis" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <KanbanCardActionItems card={target} />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function CardBody({ card, project }: { card: CardDetail; project: StudioProject }) {
  const copy = useZonesCopy()
  const studio = useStudioCopy()
  const language = useStudioLanguage()
  const since = card.started_at ? relativeTime(card.started_at * 1000, Date.now(), language) : null

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <Badge variant={BADGE[card.status] ?? 'muted'}>{studio.results.statuses[card.status] ?? card.status}</Badge>
        <span className="truncate text-[0.75rem] text-(--ui-text-tertiary)">
          {[card.assignee, since].filter(Boolean).join(' · ')}
        </span>
        <span className="flex-1" />
        <CardActions card={card} copy={copy} project={project} />
      </div>
      <h2 className={cn(DISPLAY, 'm-0 text-[1.625rem] leading-tight text-(--ui-text-primary)')}>{card.title}</h2>

      {card.status === 'blocked' && <Question card={card} copy={copy} project={project} />}
      {card.status === 'review' && <Review card={card} copy={copy} project={project} />}

      {card.body && (
        <section className="flex flex-col gap-1.5">
          <h3 className={cn(LABEL, 'm-0')}>{copy.card.description}</h3>
          <div className="text-[0.8125rem] leading-relaxed text-(--ui-text-secondary)">
            <MessageTextContent text={card.body} />
          </div>
        </section>
      )}
      {card.status === 'done' && card.result && (
        <section className="flex flex-col gap-1.5">
          <h3 className={cn(LABEL, 'm-0')}>{copy.card.result}</h3>
          <p className="m-0 text-[0.8125rem] leading-relaxed text-(--ui-text-secondary)">{card.result}</p>
        </section>
      )}

      <section className="flex flex-col gap-2">
        <h3 className={cn(LABEL, 'm-0')}>{copy.card.activity}</h3>
        {card.activity.length ? (
          <ol className="m-0 flex list-none flex-col gap-2 p-0 text-[0.75rem] text-(--ui-text-secondary)">
            {card.activity.map((entry, index) => (
              <li className="flex flex-col gap-0.5" key={`${entry.at}:${index}`}>
                <span className="text-(--ui-text-tertiary)">
                  {[entry.author, entry.at ? relativeTime(entry.at * 1000, Date.now(), language) : null]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
                <span>{entry.text}</span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="m-0 text-[0.75rem] text-(--ui-text-tertiary)">{copy.card.noActivity}</p>
        )}
      </section>

      <Button
        className="self-start"
        onClick={() => {
          openBoard(project.board)
          openTool('kanban')
        }}
        size="sm"
        variant="ghost"
      >
        {copy.card.openFull}
        <Codicon name="arrow-right" size="0.75rem" />
      </Button>
    </div>
  )
}

export function CardPanel({ card, project }: { card: null | string; project: StudioProject }) {
  const copy = useZonesCopy()

  const detail = useQuery({
    enabled: Boolean(card),
    queryFn: () => fetchCard(project.id, card ?? ''),
    queryKey: cardKey(project.id, card ?? '')
  })

  const body = !card ? (
    <p className="m-0 mt-10 text-center text-[0.8125rem] text-(--ui-text-tertiary)">{copy.card.pick}</p>
  ) : detail.isPending ? (
    <div className="grid h-40 place-items-center">
      <Loader type="lemniscate-bloom" />
    </div>
  ) : detail.isError ? (
    <ErrorState description={errorText(detail.error, '')} title={copy.failed}>
      <Button onClick={() => void detail.refetch()} variant="secondary">
        {copy.retry}
      </Button>
    </ErrorState>
  ) : (
    <CardBody card={detail.data} project={project} />
  )

  return (
    <aside
      aria-label={copy.card.panel}
      className="min-w-0 flex-[1_1_22rem] overflow-y-auto border-l border-(--ui-stroke-tertiary) px-6 py-5"
      data-studio-card-panel=""
    >
      {body}
    </aside>
  )
}
