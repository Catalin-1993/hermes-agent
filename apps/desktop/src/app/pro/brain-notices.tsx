/**
 * Brain (Pro Mode): Notifications, the side panel's page behind the bell. What waits for the person leads, then what
 * the chats and routines did while they were elsewhere, then the installation's own news. A part with nothing to say
 * is not drawn. The rows come from the feed (store/notification-feed.ts) and the app's tray (discovery/tray-items.tsx).
 */

import './brain-notices.css'

import { useStore } from '@nanostores/react'
import { type ComponentType, type ReactNode, useEffect, useState } from 'react'
import { useNavigate } from 'react-router'

import { useDiscoveryCopy } from '@/app/discovery/discovery-copy'
import {
  notificationTray,
  TrayCardViewContext,
  type TrayCardViewProps,
  TrayItemClearContext,
  type TrayItemDefinition
} from '@/app/discovery/tray-items'
import { useOpenFeedItem } from '@/app/notifications/open-feed-item'
import { CAPABILITIES_ROUTE, NEW_CHAT_ROUTE } from '@/app/routes'
import { latestRoutineResult } from '@/app/routines/routine-model'
import { $narrowViewport } from '@/components/pane-shell/tree/store'
import { useViewedInterval } from '@/hooks/use-viewed-interval'
import { useI18n } from '@/i18n'
import type { Translations } from '@/i18n/types'
import { formatAgo } from '@/lib/time'
import { openCrashHelp, openCrashLogs } from '@/store/crash-recovery-notice'
import { $cronJobs } from '@/store/cron'
import { $firstTimeSplashReopenable, reopenFirstTimeSplash } from '@/store/first-time-splash'
import { disableTroubledServer, openMcpServerPage } from '@/store/mcp-health'
import { $mcpTroubles, clearMcpTrouble, type McpTrouble } from '@/store/mcp-troubles'
import { $notificationFeed, type FeedItem, markFeedItemsRead, removeFeedItems } from '@/store/notification-feed'
import { $renameSplashReopenable, reopenRenameSplash } from '@/store/rename-splash'
import { $startupNotices, clearStartupNotice } from '@/store/startup-notices'

import { toggleBrainPanel } from './brain-panel'
import { type NoticeAction, NoticeRow } from './notice-row'
import {
  feedAsks,
  type FeedEntryGroup,
  feedHasRoutine,
  groupFeed,
  groupStartupNotices,
  needsPerson,
  type NoticeEntry,
  plainLine
} from './notices-model'
import { PaneBlock, PaneLink, PanePage } from './pane-page'

type FeedCopy = Translations['notificationFeed']

const FEED_LINE: Record<FeedItem['kind'], (copy: FeedCopy, failed: boolean) => string> = {
  agent: (copy, failed) => (failed ? copy.agentFailed : copy.agent),
  approval: copy => copy.approval,
  error: copy => copy.error,
  plugin: copy => copy.plugin,
  process: (copy, failed) => (failed ? copy.processFailed : copy.process),
  question: copy => copy.question,
  reply: copy => copy.reply,
  scheduled: copy => copy.scheduled
}

/** So many of the newest stand in sight; the rest are one press away. */
const IN_SIGHT = 6
/** A longer text is not a sentence to read in passing: it goes under Details. */
const REMARK_LIMIT = 140

/** Over a narrow window the panel is a sheet on top of the place a row leads to, so it steps aside. */
function leavePanel() {
  if ($narrowViewport.get()) {
    toggleBrainPanel('notifications')
  }
}

const leading = (run: () => void) => () => {
  leavePanel()
  run()
}

function useNow(): number {
  const [now, setNow] = useState(() => Date.now())
  useViewedInterval(() => setNow(Date.now()), 30_000, true)

  return now
}

/** Being on this page sees the tray's news; the rows that were new say so until it closes. */
function useFreshTrayIds(): ReadonlySet<string> {
  const unseen = useStore(notificationTray.$unseen)
  const [fresh, setFresh] = useState<ReadonlySet<string>>(unseen)

  useEffect(() => {
    if (unseen.size > 0) {
      setFresh(known => new Set([...known, ...unseen]))
      notificationTray.markAllSeen()
    }
  }, [unseen])

  return fresh
}

const trayRow = (asks: boolean): ComponentType<TrayCardViewProps> =>
  function TrayRow({ action, actions, clear, description, detail, title, unseen }) {
    return (
      <NoticeRow
        actions={action ? [action] : actions}
        clear={clear}
        detail={detail}
        mark={asks ? 'asks' : unseen ? 'new' : 'read'}
        remark={description}
        title={title}
      />
    )
  }

const AskingTrayRow = trayRow(true)
const QuietTrayRow = trayRow(false)

interface TrayRowsProps {
  asks?: boolean
  fresh: ReadonlySet<string>
  items: readonly TrayItemDefinition[]
}

function TrayRows({ asks, fresh, items }: TrayRowsProps) {
  return (
    <TrayCardViewContext value={asks ? AskingTrayRow : QuietTrayRow}>
      {items.map(({ Card, id }) => (
        <TrayItemClearContext key={id} value={() => notificationTray.clear(id)}>
          <Card close={leavePanel} dismiss={() => undefined} unseen={fresh.has(id)} />
        </TrayItemClearContext>
      ))}
    </TrayCardViewContext>
  )
}

/** What the agent said about the installation, in a person's words where it is a line about plugins. */
function StartupRow({ entry, now }: { entry: NoticeEntry; now: number }) {
  const { t } = useI18n()
  const copy = t.pro.notices
  const navigate = useNavigate()
  const { notices, plugin } = entry
  const [lead] = notices
  const mark = needsPerson(entry) ? 'asks' : 'done'
  const time = formatAgo(lead.at, t.agents, now)

  const clear = {
    label: copy.dismiss,
    run: () => notices.forEach(({ id }) => clearStartupNotice(id))
  }

  if (plugin) {
    const said = notices.map(({ body, title }) => [title, body].filter(Boolean).join('. ')).join('\n\n')

    const review: NoticeAction = {
      label: plugin.state === 'needsReview' ? copy.review : copy.openPlugins,
      run: leading(() => navigate(`${CAPABILITIES_ROUTE}?tab=plugins`))
    }

    return (
      <NoticeRow
        actions={plugin.state === 'updated' ? undefined : [review]}
        clear={clear}
        detail={said}
        mark={mark}
        remark={copy.plugin[plugin.state]}
        time={time}
        title={plugin.state === 'updated' ? copy.pluginsUpdated(plugin.names) : copy.pluginNotUpdated(plugin.names[0])}
      />
    )
  }

  const body = plainLine(lead.body)
  const long = body.length > REMARK_LIMIT

  const crash = lead.crash && [
    { label: t.boot.crashNotice.openLogs, run: openCrashLogs },
    { label: t.boot.crashNotice.getHelp, run: openCrashHelp }
  ]

  return (
    <NoticeRow
      actions={crash || undefined}
      clear={clear}
      detail={[long ? lead.body : '', lead.detail].filter(Boolean).join('\n\n') || undefined}
      mark={mark}
      remark={long ? undefined : body}
      time={time}
      title={plainLine(lead.title)}
    />
  )
}

function McpRow({ now, trouble }: { now: number; trouble: McpTrouble }) {
  const { t } = useI18n()
  const words = t.notifications.mcp
  const copy = t.pro.notices
  const signIn = trouble.status === 'needs-auth'

  return (
    <NoticeRow
      actions={[
        { label: signIn ? words.signIn : words.view, run: leading(() => openMcpServerPage(trouble.name)) },
        { label: words.disable, run: () => void disableTroubledServer(trouble) }
      ]}
      clear={{ label: copy.dismiss, run: () => clearMcpTrouble(trouble) }}
      mark="asks"
      remark={signIn ? copy.serverSignIn : copy.serverDown}
      time={formatAgo(trouble.at, t.agents, now)}
      title={trouble.name}
    />
  )
}

function FeedRow({ group, now }: { group: FeedEntryGroup; now: number }) {
  const { t } = useI18n()
  const openItem = useOpenFeedItem()
  const [lead] = group.items
  const failed = Boolean(lead.failed) || lead.kind === 'error'
  const said = plainLine(lead.body ?? '')

  const line = [
    FEED_LINE[lead.kind](t.notificationFeed, failed),
    group.items.length > 1 ? t.pro.notices.times(group.items.length) : '',
    lead.detail
  ].filter(Boolean)

  return (
    <NoticeRow
      mark={feedAsks(lead) ? 'asks' : group.unread === 0 ? 'read' : failed ? 'failed' : 'new'}
      onOpen={event => {
        leavePanel()
        markFeedItemsRead(new Set(group.items.map(item => item.id)))
        openItem(lead, event)
      }}
      remark={
        <>
          {line.join(' · ')}
          {said && ` · ${said}`}
        </>
      }
      time={formatAgo(lead.at, t.agents, now)}
      title={plainLine(lead.title)}
    />
  )
}

function ChatsBlock({ children, feed, now }: { children: ReactNode; feed: readonly FeedItem[]; now: number }) {
  const { t } = useI18n()
  const copy = t.pro.notices
  const [everything, setEverything] = useState(false)
  const groups = groupFeed(feed)
  const hidden = groups.length - IN_SIGHT
  const unread = feed.some(item => !item.read)
  // Only what this block lists: a chat still waiting for an answer keeps its row above.
  const settle = () => (unread ? markFeedItemsRead : removeFeedItems)(new Set(feed.map(item => item.id)))

  return (
    <PaneBlock
      aside={feed.length > 0 && <PaneLink onClick={settle}>{unread ? copy.markAllRead : copy.clear}</PaneLink>}
      data-section="chats"
      title={copy.chats}
    >
      <ul className="pane-lines">
        {children}
        {(everything ? groups : groups.slice(0, IN_SIGHT)).map(group => (
          <FeedRow group={group} key={group.items[0].id} now={now} />
        ))}
      </ul>
      {hidden > 0 && (
        <PaneLink onClick={() => setEverything(!everything)}>
          {everything ? t.pro.projects.showFewer : t.pro.projects.more(hidden)}
        </PaneLink>
      )}
    </PaneBlock>
  )
}

/** The way back to the welcome screen once its own row was put away. */
function useIntroduction(listed: readonly TrayItemDefinition[]): (() => void) | null {
  const navigate = useNavigate()
  const rename = useStore($renameSplashReopenable)
  const firstTime = useStore($firstTimeSplashReopenable)
  const reopen = rename ? reopenRenameSplash : firstTime ? reopenFirstTimeSplash : null

  if (!reopen || listed.some(({ id }) => id === 'rename-splash' || id === 'first-time-splash')) {
    return null
  }

  return leading(() => {
    reopen()
    navigate(NEW_CHAT_ROUTE)
  })
}

// Drawn from their own stores here, one row each with its time.
const OWN_ROWS: ReadonlySet<string> = new Set(['mcp-troubles', 'startup-notices'])
const ASKING_ITEMS: ReadonlySet<string> = new Set(['sign-up'])
const ROUTINE_ITEM = 'routine-result'

export function BrainNotices() {
  const { t } = useI18n()
  const copy = t.pro.notices
  const now = useNow()
  const fresh = useFreshTrayIds()
  const listed = useStore(notificationTray.$listed).filter(({ id }) => !OWN_ROWS.has(id))
  const feed = useStore($notificationFeed)
  const servers = useStore($mcpTroubles)
  const startup = groupStartupNotices(useStore($startupNotices))
  const routine = latestRoutineResult(useStore($cronJobs))
  const introduction = useIntroduction(listed)
  const trayCopy = useDiscoveryCopy().tray

  const asked = feed.filter(feedAsks)
  const settled = feed.filter(item => !feedAsks(item))
  const troubles = startup.filter(needsPerson)
  const news = startup.filter(entry => !needsPerson(entry))
  const askingItems = listed.filter(({ id }) => ASKING_ITEMS.has(id))
  // The feed tells of the same run with what it wrote.
  const routineItems = listed.filter(
    ({ id }) => id === ROUTINE_ITEM && !(routine && feedHasRoutine(feed, routine.job.id))
  )
  const updateItems = listed.filter(({ id }) => !ASKING_ITEMS.has(id) && id !== ROUTINE_ITEM)

  const askedGroups = groupFeed(asked)
  const needs = askedGroups.length + askingItems.length + servers.length + troubles.length
  const chats = settled.length + routineItems.length
  const updates = updateItems.length + news.length

  return (
    <PanePage aria-label={t.sidebar.notifications} data-slot="brain-notices">
      {needs > 0 && (
        <PaneBlock aside={needs} data-section="needs" title={t.pro.chats.needsYou}>
          <ul>
            {askedGroups.map(group => (
              <FeedRow group={group} key={group.items[0].id} now={now} />
            ))}
            <TrayRows asks fresh={fresh} items={askingItems} />
            {servers.map(trouble => (
              <McpRow key={trouble.name} now={now} trouble={trouble} />
            ))}
            {troubles.map(entry => (
              <StartupRow entry={entry} key={entry.notices[0].id} now={now} />
            ))}
          </ul>
        </PaneBlock>
      )}
      {chats > 0 && (
        <ChatsBlock feed={settled} now={now}>
          <TrayRows fresh={fresh} items={routineItems} />
        </ChatsBlock>
      )}
      {updates > 0 && (
        <PaneBlock data-section="updates" title={copy.updates}>
          <ul>
            <TrayRows fresh={fresh} items={updateItems} />
            {news.map(entry => (
              <StartupRow entry={entry} key={entry.notices[0].id} now={now} />
            ))}
          </ul>
        </PaneBlock>
      )}
      {needs + chats + updates === 0 && (
        <div className="notices-empty">
          <p>{t.notificationFeed.allRead}</p>
          <p>{t.notificationFeed.emptyBody}</p>
        </div>
      )}
      {introduction && (
        <div className="pane-links">
          <PaneLink onClick={introduction}>{trayCopy.openIntroduction}</PaneLink>
        </div>
      )}
    </PanePage>
  )
}
