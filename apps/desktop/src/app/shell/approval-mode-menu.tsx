import { useStore } from '@nanostores/react'
import { computed } from 'nanostores'
import { useMemo, useState } from 'react'

import type { StatusbarItem } from '@/app/shell/statusbar-controls'
import { findGroup, findGroupOfPane } from '@/components/pane-shell/tree/model'
import {
  $activeTreeGroup,
  $collapsedTreeSides,
  $dismissedPanes,
  $hiddenTreePanes,
  $layoutTree,
  isPaneVisible
} from '@/components/pane-shell/tree/store'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { releaseTypingFocus } from '@/components/ui/keyboard-first'
import { Tip } from '@/components/ui/tooltip'
import { $registryVersion, registry } from '@/contrib/registry'
import type { PluginWorkspaceOptions } from '@/contrib/types'
import { useI18n } from '@/i18n'
import { Hand, type IconComponent, Shield, ShieldAlert, ShieldCheck, ShieldOff } from '@/lib/icons'
import { cn } from '@/lib/utils'
import {
  $approvalModes,
  type ApprovalMode,
  approvalModeIn,
  approvalModeRead,
  type ApprovalOwner,
  setApprovalModeForOwner
} from '@/store/approval-mode'
import { $gateway } from '@/store/gateway'
import { $gatewayState } from '@/store/session'
import { $lastApprovalContentPane, isApprovalContentPane } from '@/store/session-focus'

import { useApprovalOwnerRequester, useApprovalOwnerSync, useFocusedApprovalOwner } from './approval-owner'

const declaresPerProfileApprovals = (paneId: string): boolean =>
  (registry.getArea('panes').find(c => c.id === paneId)?.data as Partial<PluginWorkspaceOptions> | undefined)
    ?.approvalScope === 'per-profile'

// A workspace that declares `approvalScope: 'per-profile'` (a group room) runs several
// independently gated profiles, so the ambient profile's mode neither describes nor controls it.
const $showsPerProfileWorkspace = computed(
  [
    $activeTreeGroup,
    $layoutTree,
    $lastApprovalContentPane,
    $dismissedPanes,
    $hiddenTreePanes,
    $collapsedTreeSides,
    $registryVersion
  ],
  (groupId, tree, remembered) => {
    const active = tree && groupId ? findGroup(tree, groupId)?.active : undefined
    const visible = (paneId?: null | string) => (paneId && isPaneVisible(paneId) ? paneId : undefined)

    // A preview fronting the remembered pane's group covers it without leaving it.
    const covered = (paneId: null | string) => {
      if (!paneId || !tree || $hiddenTreePanes.get().has(paneId) || $dismissedPanes.get().has(paneId)) {
        return undefined
      }

      const front = findGroupOfPane(tree, paneId)?.active

      return front && !isApprovalContentPane(front) && visible(front) ? paneId : undefined
    }

    const content =
      (isApprovalContentPane(active) && visible(active)) ||
      visible(remembered) ||
      covered(remembered) ||
      visible(tree ? findGroupOfPane(tree, 'workspace')?.active : undefined)

    return Boolean(content && declaresPerProfileApprovals(content))
  }
)

export function useApprovalModeStatusbarItem(
  // The agent the chip describes and writes: the focused chat's owner, never a bare
  // profile name, which every gateway serving a `default` shares (#166589).
  owner: ApprovalOwner,
  gatewayState: string,
  // Identity of the window's active route: a move between gateways re-reads the mode.
  routeIdentity?: unknown
): StatusbarItem {
  const { t } = useI18n()
  const copy = t.shell.approvalMode
  const modes = useStore($approvalModes)
  const mode = approvalModeIn(modes, owner)
  const requestGateway = useApprovalOwnerRequester(owner)
  const hasProfileTarget = !useStore($showsPerProfileWorkspace)

  const labels = useMemo<Record<ApprovalMode, string>>(
    () => ({ manual: copy.manual, smart: copy.smart, off: copy.off }),
    [copy.manual, copy.off, copy.smart]
  )

  const descriptions = useMemo<Record<ApprovalMode, string>>(
    () => ({
      manual: copy.manualDescription,
      smart: copy.smartDescription,
      off: copy.offDescription
    }),
    [copy.manualDescription, copy.offDescription, copy.smartDescription]
  )

  // The shell (and this chip) mount before the gateway socket opens at boot, and a sync issued
  // that early rejects with "Hermes gateway unavailable", leaving the chip on its optimistic
  // 'smart' default until some later session event reconciles it. Gate on the open socket and
  // re-run when it opens (or a reconnect lands), the same way useStatusSnapshot does.
  const ownerOpen = useApprovalOwnerSync(owner, gatewayState === 'open', routeIdentity)
  // The safety indicator never shows a mode it has not read: while the owner's gateway is down, or
  // before its first read lands, it says so instead of a cached or assumed mode.
  const read = ownerOpen && approvalModeRead(modes, owner)

  if (!hasProfileTarget) {
    return {
      icon: <Shield className="size-3.5 opacity-70" />,
      id: 'approval-mode',
      label: copy.perProfile,
      menuAlign: 'end',
      menuClassName: 'w-72 p-1',
      menuContent: <DropdownMenuLabel className="whitespace-normal">{copy.perProfileDescription}</DropdownMenuLabel>,
      title: copy.perProfileDescription,
      variant: 'menu'
    }
  }

  const menu = (
    <>
      <DropdownMenuLabel>{copy.title}</DropdownMenuLabel>
      {!read && (
        <DropdownMenuLabel className="whitespace-normal font-normal text-(--ui-text-tertiary)">
          {copy.unreadDescription}
        </DropdownMenuLabel>
      )}
      <DropdownMenuSeparator />
      <DropdownMenuRadioGroup
        onValueChange={value => {
          void setApprovalModeForOwner(requestGateway, owner, value as ApprovalMode).catch(() => undefined)
        }}
        value={read ? mode : ''}
      >
        {(['manual', 'smart', 'off'] as const).map(value => (
          <DropdownMenuRadioItem className="items-start gap-2" key={value} value={value}>
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="text-xs text-foreground">{labels[value]}</span>
              <span className="text-[0.6875rem] leading-snug text-(--ui-text-tertiary)">{descriptions[value]}</span>
            </span>
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
    </>
  )

  if (!read) {
    return {
      icon: <Shield className="size-3.5 opacity-40" />,
      id: 'approval-mode',
      label: copy.unread,
      menuAlign: 'end',
      menuClassName: 'w-72 p-1',
      menuContent: menu,
      title: copy.ariaLabel(copy.unread),
      variant: 'menu'
    }
  }

  return {
    // `approval-mode-off` is the redesign bar's hook: its chip rule restyles every chip alike (portal-status-bar.css).
    className: mode === 'off' ? 'approval-mode-off bg-(--chrome-action-hover) text-foreground' : undefined,
    icon: mode === 'off' ? <ShieldOff className="size-3.5" /> : <Shield className="size-3.5 opacity-70" />,
    id: 'approval-mode',
    label: labels[mode],
    menuAlign: 'end',
    menuClassName: 'w-72 p-1',
    menuContent: menu,
    title: copy.ariaLabel(labels[mode]),
    variant: 'menu'
  }
}

const MODES = ['manual', 'smart', 'off'] as const satisfies readonly ApprovalMode[]

// What each mode means, at a glance: a palm up — it asks you first; a shield — it checks and asks when needed;
// an open lock — nothing guards, nothing asks.
const MODE_ICON: Record<ApprovalMode, IconComponent> = { manual: Hand, off: ShieldAlert, smart: ShieldCheck }

const PILL = cn(
  'h-(--composer-control-size) shrink-0 gap-1 rounded-md px-1.5 text-xs font-normal',
  'text-(--ui-text-tertiary) hover:bg-(--chrome-action-hover) hover:text-foreground'
)

/**
 * Brain: how autonomous the agent is (approvals.mode), as a pill beside the composer's "+" instead of a
 * status-bar chip. It describes and writes the focused chat's owner, the same agent the status-bar chip
 * would (never a bare profile name, which every gateway serving a `default` shares, #166589).
 */
export function ApprovalModeMenu({ disabled = false }: { disabled?: boolean }) {
  const { t } = useI18n()
  const copy = t.shell.approvalMode
  const owner = useFocusedApprovalOwner()
  const gatewayState = useStore($gatewayState)
  const routeIdentity = useStore($gateway)
  const modes = useStore($approvalModes)
  const mode = approvalModeIn(modes, owner)
  const requestGateway = useApprovalOwnerRequester(owner)
  const [open, setOpen] = useState(false)
  const hasProfileTarget = !useStore($showsPerProfileWorkspace)
  const ownerOpen = useApprovalOwnerSync(owner, gatewayState === 'open', routeIdentity)
  // Never show a mode it has not read: while the owner's gateway is down, or before its first read lands.
  const read = ownerOpen && approvalModeRead(modes, owner)

  const labels: Record<ApprovalMode, string> = { manual: copy.manual, off: copy.off, smart: copy.smart }

  const descriptions: Record<ApprovalMode, string> = {
    manual: copy.manualDescription,
    off: copy.offDescription,
    smart: copy.smartDescription
  }

  // A room of several independently gated profiles (`approvalScope: 'per-profile'`): the ambient
  // profile's mode neither describes nor controls it, so the pill says so instead of lying.
  if (!hasProfileTarget) {
    return (
      <Tip label={copy.perProfileDescription} side="top">
        <Button className={PILL} data-slot="composer-approval-mode" disabled type="button" variant="ghost">
          <Shield className="size-3.5 opacity-70" />
          <span>{copy.perProfile}</span>
        </Button>
      </Tip>
    )
  }

  const shown = read ? labels[mode] : copy.unread
  const title = copy.ariaLabel(shown)

  return (
    <DropdownMenu
      onOpenChange={next => {
        setOpen(next)

        if (!next) {
          releaseTypingFocus()
        }
      }}
      open={open}
    >
      <Tip label={title} side="top">
        <DropdownMenuTrigger asChild>
          <Button
            aria-label={title}
            className={cn(PILL, read && mode === 'off' && 'text-(--ui-red) hover:text-(--ui-red)')}
            data-slot="composer-approval-mode"
            disabled={disabled}
            type="button"
            variant="ghost"
          >
            {read ? <ModeIcon className="size-3.5" mode={mode} /> : <Shield className="size-3.5 opacity-40" />}
            <span>{shown}</span>
          </Button>
        </DropdownMenuTrigger>
      </Tip>
      <DropdownMenuContent align="end" className="brain-access-menu w-72 p-1" side="top" sideOffset={8}>
        <DropdownMenuLabel>{copy.title}</DropdownMenuLabel>
        {!read && (
          <DropdownMenuLabel className="whitespace-normal font-normal text-(--ui-text-tertiary)">
            {copy.unreadDescription}
          </DropdownMenuLabel>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup
          onValueChange={value => {
            void setApprovalModeForOwner(requestGateway, owner, value as ApprovalMode).catch(() => undefined)
          }}
          value={read ? mode : ''}
        >
          {MODES.map(value => (
            <DropdownMenuRadioItem className="items-start gap-2.5" key={value} value={value}>
              <ModeIcon
                className={cn(
                  'mt-0.5 size-4 shrink-0',
                  value === 'off' ? 'text-(--ui-red)' : 'text-(--ui-text-tertiary)'
                )}
                mode={value}
              />
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className={cn('text-xs', value === 'off' ? 'text-(--ui-red)' : 'text-foreground')}>
                  {labels[value]}
                </span>
                <span
                  className={cn(
                    'text-[0.6875rem] leading-snug',
                    value === 'off' ? 'text-(--ui-red)/80' : 'text-(--ui-text-tertiary)'
                  )}
                >
                  {descriptions[value]}
                </span>
              </span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function ModeIcon({ className, mode }: { className?: string; mode: ApprovalMode }) {
  const Icon = MODE_ICON[mode]

  return <Icon aria-hidden="true" className={className} />
}
