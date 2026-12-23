/**
 * The watchdog's findings on screen: what looks stuck, in words, with the action that unsticks it —
 * restart a silent or runaway card, wake the dispatcher for one nobody took, open the agent that is
 * spending fast, or open the card. The Overview shows them all as a panel; the Inbox lists the ones
 * that need a decision (`inbox-model`).
 */

import { Button, Codicon, host, useQueryClient, useValue } from '@hermes/plugin-sdk'

import {
  $agentFile,
  $boardSlug,
  boardKeyPrefix,
  nudgeDispatcher,
  reclaimTask,
  useKanbanScope,
  watchdogKey
} from './api'
import { TONE } from './tones'
import type { WatchFinding, WatchKind } from './types'
import { errText, type KanbanText, usd } from './ui'

export const WATCH_META: Record<WatchKind, { icon: string; tone: string }> = {
  budget_pace: { icon: 'credit-card', tone: TONE.orange },
  failing: { icon: 'error', tone: TONE.red },
  slow: { icon: 'watch', tone: TONE.amber },
  stalled: { icon: 'debug-disconnect', tone: TONE.red },
  unclaimed: { icon: 'inbox', tone: TONE.violet },
  waiting: { icon: 'history', tone: 'var(--ui-text-tertiary)' }
}

const SHOWN: Record<WatchKind, (value: number) => string> = {
  budget_pace: usd,
  failing: value => String(Math.round(value)),
  slow: value => value.toFixed(1),
  stalled: value => String(Math.round(value)),
  unclaimed: value => String(Math.round(value)),
  waiting: value => String(Math.round(value))
}

/** The finding in one sentence. */
export const watchDetail = (k: KanbanText, finding: WatchFinding) =>
  k.watch.detail[finding.kind](SHOWN[finding.kind](finding.value))

/** The one action that unsticks a finding, or null when opening the card is all there is. */
export function WatchAction({ finding, k }: { finding: WatchFinding; k: KanbanText }) {
  const qc = useQueryClient()
  const scope = useKanbanScope()
  const slug = useValue($boardSlug)

  const run = async (write: () => Promise<unknown>, done: string) => {
    try {
      await write()
      host.notify({ kind: 'success', message: done })
    } catch (error) {
      host.notify({ kind: 'error', message: errText(error) })
    }

    void qc.invalidateQueries({ queryKey: watchdogKey(scope, slug) })
    void qc.invalidateQueries({ queryKey: boardKeyPrefix(scope) })
  }

  if (finding.kind === 'stalled' || finding.kind === 'slow') {
    return (
      <Button
        onClick={() => void run(() => reclaimTask(finding.task_id), k.watch.restarted)}
        size="sm"
        variant="outline"
      >
        <Codicon name="debug-restart" size="0.75rem" />
        {k.watch.restart}
      </Button>
    )
  }

  if (finding.kind === 'unclaimed') {
    return (
      <Button onClick={() => void run(nudgeDispatcher, k.watch.nudged)} size="sm" variant="outline">
        <Codicon name="rocket" size="0.75rem" />
        {k.watch.nudge}
      </Button>
    )
  }

  if (finding.kind === 'budget_pace') {
    return (
      <Button onClick={() => $agentFile.set(finding.profile)} size="sm" variant="outline">
        <Codicon name="person" size="0.75rem" />
        {k.watch.openAgent}
      </Button>
    )
  }

  return null
}
