/**
 * Brain (Pro Mode): Activity, the side panel's first page, about the chat on screen. What waits for you leads, then
 * where the work stands and what it made; the rest of what the chat uses is one row each under Details
 * (activity-details.tsx), folded until it is asked for.
 */

import { useStore } from '@nanostores/react'
import { useState } from 'react'

import { useChatItemsCopy } from '@/app/chat/items/chat-items-copy'
import { useChatOwner } from '@/app/chat/use-chat-owner'
import {
  focusReviewTarget,
  type OutputKind,
  type OutputRow,
  useNeedsItems,
  useOutputs
} from '@/app/redesign/overview-pane'
import { Codicon } from '@/components/ui/codicon'
import { PixelIcon } from '@/components/ui/pixel-icon'
import { PortalStatusGlyph } from '@/components/ui/portal-status-glyph'
import { Tip } from '@/components/ui/tooltip'
import { useI18n } from '@/i18n'
import { formatAgo } from '@/lib/time'
import type { TodoStatus } from '@/lib/todos'
import { $activeGatewayProfile } from '@/store/profile'
import { $focusedStoredSessionId } from '@/store/session-focus'

import { ActivityDetails } from './activity-details'
import { useActivityPart } from './activity-open'
import { type CatchUpLive, useCatchUp, useChatBoard } from './board-live'
import type { CatchUpStatus } from './board-model'
import { $chatRuntimeId } from './chat-on-screen'
import { PaneAct, PaneBlock, PaneLine, PaneLines, PaneLink, PaneMeter, PanePage } from './pane-page'
import { useAgo } from './pro-ui'

/** What the chat cannot go on without: each asks in its own words, and the button leads to its card in the chat. */
function NeedsYou() {
  const { t } = useI18n()
  const needs = useNeedsItems(useStore($chatRuntimeId), useStore($focusedStoredSessionId))

  if (needs.length === 0) {
    return null
  }

  return (
    <PaneBlock aside={needs.length} data-section="needs" title={t.pro.chats.needsYou}>
      <PaneLines>
        {needs.map(item => (
          <PaneLine
            key={item.key}
            mark={<PortalStatusGlyph state="needs-input" />}
            meta={<PaneAct onClick={focusReviewTarget}>{t.pro.activity.review}</PaneAct>}
          >
            {item.label}
          </PaneLine>
        ))}
      </PaneLines>
    </PaneBlock>
  )
}

const STEP_GLYPH: Record<Exclude<TodoStatus, 'in_progress'>, string> = {
  cancelled: 'circle-slash',
  completed: 'pass',
  pending: 'circle-large-outline'
}

function StepMark({ status, working }: { status: TodoStatus; working: boolean }) {
  if (status === 'in_progress') {
    return working ? <PortalStatusGlyph state="working" /> : <Codicon name={STEP_GLYPH.pending} />
  }

  return <Codicon data-done={status === 'completed' || undefined} name={STEP_GLYPH[status]} />
}

const CATCH_UP_MARK: Record<CatchUpStatus, { done?: true; name: string }> = {
  done: { done: true, name: 'pass' },
  next: { name: 'circle-large-outline' },
  now: { name: 'circle-large-outline' },
  waiting: { name: 'question' }
}

/** What happened while you were away, until you close it. */
function CatchUpBlock({ catchUp }: { catchUp: CatchUpLive }) {
  const { t } = useI18n()
  const copy = t.pro.board
  const away = useAgo(catchUp.result?.since)

  return (
    <PaneBlock
      aside={
        <PaneLink aria-label={t.common.close} onClick={catchUp.close}>
          <Codicon name="close" />
        </PaneLink>
      }
      data-section="catch-up"
      title={catchUp.writing || !catchUp.result ? copy.catchUp : copy.sinceAway(away ?? '')}
    >
      {catchUp.writing ? (
        <p className="pane-text">{copy.catchingUp}</p>
      ) : catchUp.result ? (
        <>
          <p className="pane-text">{catchUp.result.summary}</p>
          <PaneLines>
            {catchUp.result.items.map(item => (
              <PaneLine
                key={item.title}
                mark={<Codicon data-done={CATCH_UP_MARK[item.status].done} name={CATCH_UP_MARK[item.status].name} />}
                meta={copy.catchUpStatus[item.status]}
                now={item.status === 'now'}
              >
                {item.title}
                {item.detail && <span className="pane-remark">{item.detail}</span>}
              </PaneLine>
            ))}
          </PaneLines>
        </>
      ) : (
        <p className="pane-text pane-alert">{catchUp.error}</p>
      )}
    </PaneBlock>
  )
}

/** Where the work stands: a sentence about it, then the agent's own steps. */
function Progress() {
  const { t } = useI18n()
  const copy = t.pro.board
  const fold = useActivityPart('progress')
  const { board, busy, empty, error, todos, write, writing } = useChatBoard()
  const catchUp = useCatchUp(board)
  const ago = useAgo(board?.at)
  const done = todos.filter(todo => todo.status === 'completed').length

  if (empty) {
    return <PaneBlock aside={t.pro.activity.noneYet} data-section="progress" title={t.pro.tabs.progress} />
  }

  return (
    <>
      {catchUp.open && <CatchUpBlock catchUp={catchUp} />}
      <PaneBlock
        aside={
          <>
            <Tip label={ago ? `${copy.refresh} · ${copy.updated(ago)}` : copy.refresh}>
              <PaneLink
                aria-label={copy.refresh}
                className={writing || error ? undefined : 'pane-quiet'}
                disabled={writing}
                onClick={write}
              >
                <Codicon name="refresh" spinning={writing} />
              </PaneLink>
            </Tip>
            {catchUp.available && (
              <Tip label={copy.catchUpHint}>
                <PaneLink disabled={catchUp.writing} onClick={catchUp.start}>
                  {copy.catchUp}
                </PaneLink>
              </Tip>
            )}
          </>
        }
        data-section="progress"
        fold={fold}
        title={t.pro.tabs.progress}
      >
        {error ? (
          <p className="pane-text pane-alert">{error}</p>
        ) : (
          <p className="pane-text">{board?.where || (writing ? copy.writing : copy.notYet)}</p>
        )}
        {todos.length > 0 && (
          <>
            <PaneMeter done={done} label={copy.ofTotal(done, todos.length)} total={todos.length} />
            <PaneLines>
              {todos.map(todo => {
                const now = todo.status === 'in_progress'

                return (
                  <PaneLine
                    key={todo.id}
                    mark={<StepMark status={todo.status} working={busy} />}
                    meta={now ? copy.stepNow : undefined}
                    now={now}
                  >
                    {todo.content}
                  </PaneLine>
                )
              })}
            </PaneLines>
          </>
        )}
      </PaneBlock>
    </>
  )
}

/** So many of the newest stand in sight; the rest are one press away. */
const OUTPUTS_IN_SIGHT = 6

/** What the chat made or found. */
function Outputs({ rows, kinds }: ReturnType<typeof useOutputs>) {
  const { t } = useI18n()
  const items = useChatItemsCopy()
  const fold = useActivityPart('outputs')
  const [filter, setFilter] = useState<'all' | OutputKind>('all')
  const [everything, setEverything] = useState(false)
  const kind = kinds.some(({ id }) => id === filter) ? filter : 'all'
  const shown = kind === 'all' ? rows : rows.filter(row => row.kind === kind)
  const inSight = everything ? shown : shown.slice(0, OUTPUTS_IN_SIGHT)
  const hidden = shown.length - OUTPUTS_IN_SIGHT

  if (rows.length === 0) {
    return <PaneBlock aside={t.pro.activity.noneYet} data-section="items" title={t.pro.activity.outputs} />
  }

  return (
    <PaneBlock aside={rows.length} data-section="items" fold={fold} title={t.pro.activity.outputs}>
      {kinds.length > 1 && (
        <div aria-label={items.tabsLabel} className="pane-choice" role="group">
          {[{ count: rows.length, id: 'all' as const, label: items.tabs.all }, ...kinds].map(({ count, id, label }) => (
            <PaneLink aria-pressed={kind === id} key={id} onClick={() => setFilter(id)}>
              {label} {id !== 'all' && <span>{count}</span>}
            </PaneLink>
          ))}
        </div>
      )}
      <PaneLines>
        {inSight.map(row => (
          <OutputLine key={row.key} row={row} />
        ))}
      </PaneLines>
      {hidden > 0 && (
        <PaneLink onClick={() => setEverything(!everything)}>
          {everything ? t.pro.projects.showFewer : t.pro.projects.more(hidden)}
        </PaneLink>
      )}
    </PaneBlock>
  )
}

function OutputLine({ row }: { row: OutputRow }) {
  const { t } = useI18n()

  return (
    <PaneLine mark={<PixelIcon name={row.icon} />} meta={formatAgo(row.at, t.agents)} onClick={row.onOpen}>
      <Tip label={`${row.title} · ${row.meta}`}>
        <span className="pane-clip">{row.title}</span>
      </Tip>
    </PaneLine>
  )
}

export function BrainActivity() {
  const { t } = useI18n()
  const sessionId = useStore($focusedStoredSessionId)
  const ambient = useStore($activeGatewayProfile)
  const owner = useChatOwner(sessionId)
  const outputs = useOutputs(sessionId, owner)

  return (
    <PanePage aria-label={t.pro.tabs.activity} data-slot="brain-activity">
      <NeedsYou />
      <Progress />
      <Outputs {...outputs} />
      <ActivityDetails owner={owner} profile={owner.profile ?? ambient} />
    </PanePage>
  )
}
