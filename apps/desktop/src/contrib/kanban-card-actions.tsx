import { type ReactElement, useMemo } from 'react'

import { Codicon } from '@/components/ui/codicon'
import { DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu'

import { KANBAN_CARD_AREAS } from './kanban-card-badges'
import { useContributions } from './react/use-contributions'
import type { Contribution } from './types'

/**
 * Kanban card actions — entries a plugin adds to a card's "…" menu (Workflows' "Automate this"), without
 * touching the board's markup.
 *
 *   data kind (`data`):  kanban.card.actions  (KanbanCardActionContribution)
 *
 * The host draws the entries after its own, in plugin order, and closes the card when one is chosen. Unlike a
 * badge decorator, which runs on every render of every card, an action runs only when the owner picks it on
 * one card they have open, so it is handed that card's words (title and description) to act on.
 */

/** The card an action runs on. Frozen. Every field is a standing compatibility promise. */
export interface KanbanCardActionTarget {
  readonly assignee: null | string
  /** The card's description, as the owner wrote it ('' when it has none). */
  readonly body: string
  /** The slug of the board the card is on ('' for the default board). */
  readonly board: string
  /** The task id (`t_…`). */
  readonly id: string
  /** The column the card is in (`triage`, `ready`, `running`, …). */
  readonly status: string
  readonly title: string
}

/** Payload of a `kanban.card.actions` data contribution. */
export interface KanbanCardActionContribution {
  /** A codicon name drawn before the label. */
  icon?: string
  /** The entry's words, in the app's language — register again when it changes, as a sidebar row does. */
  label: string
  run: (card: KanbanCardActionTarget) => unknown
  /** Leave the entry out for cards it does not apply to. A pure lookup, like a badge decorator. */
  when?: (card: KanbanCardActionTarget) => boolean
}

export interface ResolvedKanbanCardAction {
  icon: null | string
  key: string
  label: string
  run: () => void
}

// Code-unit order, not localeCompare: the menu must read the same in every locale.
const compare = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0)

const byProvenance = (a: Contribution, b: Contribution) =>
  compare(a.source ?? 'core', b.source ?? 'core') || compare(a.id, b.id)

const warned = new Set<string>()

function warn(contribution: Contribution, what: string, error: unknown) {
  if (!warned.has(`${contribution.id}:${what}`)) {
    warned.add(`${contribution.id}:${what}`)
    console.warn(`[${KANBAN_CARD_AREAS.actions}] ${contribution.id} ${what}() threw`, error)
  }
}

/** The entries a card's menu shows, in menu order. An entry whose `when` throws, or that names no label or no
 *  `run`, is left out; a `run` that throws is reported once and changes nothing else. */
export function resolveKanbanCardActions(
  contributions: readonly Contribution[],
  card: KanbanCardActionTarget
): ResolvedKanbanCardAction[] {
  const target: KanbanCardActionTarget = Object.freeze({ ...card })
  const actions: ResolvedKanbanCardAction[] = []

  for (const contribution of [...contributions].sort(byProvenance)) {
    const data = contribution.data as Partial<KanbanCardActionContribution> | undefined
    const label = typeof data?.label === 'string' ? data.label.trim() : ''
    const run = data?.run

    if (!label || typeof run !== 'function') {
      continue
    }

    try {
      if (data?.when && !data.when(target)) {
        continue
      }
    } catch (error) {
      warn(contribution, 'when', error)

      continue
    }

    actions.push({
      icon: typeof data?.icon === 'string' ? data.icon : null,
      key: contribution.id,
      label,
      run: () => {
        try {
          void Promise.resolve(run(target)).catch(error => warn(contribution, 'run', error))
        } catch (error) {
          warn(contribution, 'run', error)
        }
      }
    })
  }

  return actions
}

export interface KanbanCardActionItemsProps {
  card: KanbanCardActionTarget
  /** Called after an entry runs — the card's dialog closes, so the owner sees where the action led. */
  onDone?: () => void
}

/** The entries the plugins offer for a card, in menu order — for a surface that shows its menu only when there
 *  is something in it. */
export function useKanbanCardActions(card: KanbanCardActionTarget): ResolvedKanbanCardAction[] {
  const contributions = useContributions(KANBAN_CARD_AREAS.actions)
  const { assignee, body, board, id, status, title } = card

  return useMemo(
    () => resolveKanbanCardActions(contributions, { assignee, body, board, id, status, title }),
    [assignee, body, board, contributions, id, status, title]
  )
}

/** The plugins' entries in a card's "…" menu, after a separator; nothing at all when no plugin has one. */
export function KanbanCardActionItems({ card, onDone }: KanbanCardActionItemsProps): null | ReactElement {
  const actions = useKanbanCardActions(card)

  if (actions.length === 0) {
    return null
  }

  return (
    <>
      <DropdownMenuSeparator />
      {actions.map(action => (
        <DropdownMenuItem
          data-slot="kanban-card-action"
          key={action.key}
          onSelect={() => {
            action.run()
            onDone?.()
          }}
        >
          {action.icon && <Codicon name={action.icon} size="0.85rem" />}
          {action.label}
        </DropdownMenuItem>
      ))}
    </>
  )
}
