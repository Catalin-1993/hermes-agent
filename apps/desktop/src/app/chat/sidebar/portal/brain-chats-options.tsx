/** Brain (Pro Mode): the end of the Chats caption. How many chats wait for you, or what the list is narrowed to, in one
 *  small button that lists those alone or lists everything again; and an icon that opens every choice the list has in
 *  one window: by day or by agent, the order, which chats only, search and mark all read. */

import './brain-chats-options.css'

import { useStore } from '@nanostores/react'
import { type ReactNode, useId, useRef, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Codicon } from '@/components/ui/codicon'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { RowButton } from '@/components/ui/row-button'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Tip } from '@/components/ui/tooltip'
import type { SessionInfo } from '@/hermes'
import { useI18n } from '@/i18n'
import { Search, SlidersHorizontal, X } from '@/lib/icons'
import { normalizeSessionSource } from '@/lib/session-source'
import { useStoreSelector } from '@/lib/use-session-slice'
import { $hiddenSidebarAgents } from '@/store/agent-sidebar-preferences'
import { $brainChatsByAgent, $brainChatsOrder, showOnlyChats } from '@/store/brain-chats'
import {
  $sidebarShowArchived,
  $sidebarStatusFilter,
  setSidebarShowArchived,
  SIDEBAR_SORT_KEYS,
  type SidebarSortKey,
  toggleSidebarStatusFilter
} from '@/store/layout'
import { $sessionDotStateById, sessionStatusBucket, type SessionStatusBucket } from '@/store/session-dot-state'
import { $sessionsHaveCost } from '@/store/sidebar-archive'
import {
  $sidebarEffectiveHideMessaging,
  $sidebarMessagingEligible,
  applySidebarHideMessagingChange
} from '@/store/sidebar-messaging'

import { sessionAgentKey } from '../use-simplified-agents'

import { BrainRowState } from './brain-row'
import { hasPortalSessionFilter } from './portal-session-filter'
import { markEverythingRead, type PortalSidebarSearch, useHasUnread } from './portal-sidebar-head'

const STATUSES: readonly SessionStatusBucket[] = ['needs-input', 'working', 'unread', 'draft', 'idle']

type ChatsView = 'agent' | 'recent'

/** What the list can be narrowed to, in the words the options use. */
function useStatusLabels(): Record<SessionStatusBucket, string> {
  const { t } = useI18n()
  const f = t.sidebar.filter

  return { draft: f.draft, idle: f.idle, 'needs-input': t.pro.chats.needsYou, unread: f.unread, working: f.working }
}

function showEveryChat() {
  $sidebarStatusFilter.set([])
  setSidebarShowArchived(false)
}

interface BrainChatsWaitingProps {
  /** The connection a chat with no machine of its own belongs to. */
  owner: string | null
  sessions: readonly SessionInfo[]
}

export function BrainChatsWaiting({ owner, sessions }: BrainChatsWaitingProps) {
  const { t } = useI18n()
  const c = t.pro.chats
  const labels = useStatusLabels()
  const statuses = useStore($sidebarStatusFilter)
  const archived = useStore($sidebarShowArchived)
  const hidden = useStore($hiddenSidebarAgents)

  // What the filter would list: a routine's own runs and a hidden agent's chats are not in it.
  const waiting = useStoreSelector(
    $sessionDotStateById,
    states =>
      sessions.filter(
        row =>
          sessionStatusBucket(states[row.id]) === 'needs-input' &&
          normalizeSessionSource(row.source) !== 'cron' &&
          !hidden.includes(sessionAgentKey(row, owner))
      ).length
  )

  const only = [...(archived ? [t.sidebar.filter.archived] : []), ...statuses.map(status => labels[status])]

  if (only.length > 0) {
    const label = only.length === 1 ? only[0] : c.filters(only.length)

    return (
      <Tip label={c.showAll}>
        <RowButton
          aria-label={`${label}. ${c.showAll}`}
          className="brain-chats-pill"
          data-narrowed=""
          onClick={showEveryChat}
        >
          <span>{label}</span>
          <X aria-hidden />
        </RowButton>
      </Tip>
    )
  }

  if (waiting === 0) {
    return null
  }

  return (
    <Tip label={c.showWaiting}>
      <RowButton className="brain-chats-pill" onClick={() => showOnlyChats('needs-input')}>
        <BrainRowState state="needs-input" />
        <span>{c.waiting(waiting)}</span>
      </RowButton>
    </Tip>
  )
}

export function BrainChatsOptions({ search }: { search: PortalSidebarSearch }) {
  const { t } = useI18n()
  const c = t.pro.chats
  const [open, setOpen] = useState(false)
  const order = useStore($brainChatsOrder)
  const customized =
    hasPortalSessionFilter(
      useStore($sidebarStatusFilter),
      useStore($sidebarShowArchived),
      useStore($sidebarEffectiveHideMessaging)
    ) || order !== 'updated'
  // The closing window hands focus back to its button; after Search it belongs in the field.
  const toField = useRef(false)

  return (
    <Popover onOpenChange={setOpen} open={open}>
      <Tip className={open ? 'hidden' : undefined} label={c.options}>
        <PopoverTrigger asChild>
          <Button
            aria-label={c.options}
            className="brain-section-action"
            data-active={customized ? '' : undefined}
            data-slot="brain-chats-options"
            ref={search.toggleRef}
            size="icon-xs"
            type="button"
            variant="ghost"
          >
            <SlidersHorizontal aria-hidden />
          </Button>
        </PopoverTrigger>
      </Tip>
      <PopoverContent
        align="start"
        alignOffset={-10}
        aria-label={c.options}
        className="brain-options"
        onCloseAutoFocus={event => {
          if (toField.current) {
            toField.current = false
            event.preventDefault()
            search.inputRef.current?.focus({ preventScroll: true })
          }
        }}
        variant="menu"
      >
        <OptionsBody
          customized={customized}
          onDone={() => setOpen(false)}
          onSearch={() => {
            if (search.open) {
              search.close()
            } else {
              toField.current = true
              search.reveal()
            }

            setOpen(false)
          }}
          order={order}
          searching={search.open}
        />
      </PopoverContent>
    </Popover>
  )
}

interface OptionsBodyProps {
  customized: boolean
  onDone: () => void
  onSearch: () => void
  order: SidebarSortKey
  searching: boolean
}

function OptionsBody({ customized, onDone, onSearch, order, searching }: OptionsBodyProps) {
  const { t } = useI18n()
  const c = t.pro.chats
  const f = t.sidebar.filter
  const labels = useStatusLabels()
  const byAgent = useStore($brainChatsByAgent)
  const statuses = useStore($sidebarStatusFilter)
  const archived = useStore($sidebarShowArchived)
  const messagingEligible = useStore($sidebarMessagingEligible)
  const hideMessaging = useStore($sidebarEffectiveHideMessaging)
  const hasCost = useStore($sessionsHaveCost)
  const hasUnread = useHasUnread()

  const orders: Record<SidebarSortKey, string> = {
    cost: f.cost,
    created: f.created,
    status: f.status,
    tokens: f.tokens,
    updated: c.lastMessage
  }

  return (
    <>
      <SegmentedControl<ChatsView>
        onChange={view => $brainChatsByAgent.set(view === 'agent')}
        options={[
          { id: 'recent', label: c.recent },
          { id: 'agent', label: c.byAgent }
        ]}
        value={byAgent ? 'agent' : 'recent'}
      />
      <Select onValueChange={value => $brainChatsOrder.set(value as SidebarSortKey)} value={order}>
        <SelectTrigger aria-label={c.order} className="brain-options-row brain-options-order">
          <span>{c.order}</span>
          <SelectValue />
        </SelectTrigger>
        <SelectContent align="end">
          {SIDEBAR_SORT_KEYS.filter(key => key !== 'cost' || hasCost || order === 'cost').map(key => (
            <SelectItem key={key} value={key}>
              {orders[key]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <hr />
      <div aria-label={c.showOnly} className="brain-options-only" role="group">
        <span aria-hidden>{c.showOnly}</span>
        {STATUSES.map(status => (
          <RowButton
            aria-pressed={statuses.includes(status)}
            key={status}
            onClick={() => toggleSidebarStatusFilter(status)}
          >
            {status !== 'idle' && <BrainRowState state={status} />}
            {labels[status]}
          </RowButton>
        ))}
      </div>
      <hr />
      <OptionSwitch checked={archived} label={f.archived} onChange={setSidebarShowArchived} />
      {messagingEligible && (
        <OptionSwitch
          checked={hideMessaging}
          label={f.hideMessagingChats}
          onChange={on => applySidebarHideMessagingChange(on, 'menu')}
        />
      )}
      <hr />
      <OptionAct icon={<Search aria-hidden />} onAct={onSearch}>
        {searching ? t.sidebar.clearSearch : t.sidebar.searchAria}
      </OptionAct>
      {hasUnread && (
        <OptionAct
          icon={<Codicon name="check-all" />}
          onAct={() => {
            markEverythingRead()
            onDone()
          }}
        >
          {t.sidebar.markAllRead}
        </OptionAct>
      )}
      {customized && (
        <OptionAct
          icon={<Codicon name="discard" />}
          onAct={() => {
            showEveryChat()
            $brainChatsOrder.set('updated')
            applySidebarHideMessagingChange(false, 'menu')
          }}
        >
          {f.resetToDefaults}
        </OptionAct>
      )}
    </>
  )
}

interface OptionSwitchProps {
  checked: boolean
  label: string
  onChange: (on: boolean) => void
}

function OptionSwitch({ checked, label, onChange }: OptionSwitchProps) {
  const id = useId()

  return (
    <label className="brain-options-row" htmlFor={id}>
      {label}
      <Switch checked={checked} id={id} onCheckedChange={onChange} size="xs" />
    </label>
  )
}

interface OptionActProps {
  children: ReactNode
  icon: ReactNode
  onAct: () => void
}

function OptionAct({ children, icon, onAct }: OptionActProps) {
  return (
    <RowButton className="brain-options-row" onClick={onAct}>
      {icon}
      {children}
    </RowButton>
  )
}
