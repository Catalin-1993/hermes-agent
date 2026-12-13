import { useStore } from '@nanostores/react'
import { computed } from 'nanostores'
import { useCallback, useEffect, useState } from 'react'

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
import { Hand, type IconComponent, Shield, ShieldAlert, ShieldCheck } from '@/lib/icons'
import { cn } from '@/lib/utils'
import { requestGatewayForActiveRoute } from '@/store/active-route-request'
import {
  $approvalModes,
  type ApprovalMode,
  type ApprovalModeRequester,
  setApprovalModeForProfile,
  syncApprovalModeForProfile
} from '@/store/approval-mode'
import { $gateway } from '@/store/gateway'
import { $activeGatewayProfile } from '@/store/profile'
import { $gatewayState } from '@/store/session'
import { $lastApprovalContentPane, isApprovalContentPane } from '@/store/session-focus'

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

const MODES = ['manual', 'smart', 'off'] as const satisfies readonly ApprovalMode[]

// What each mode means, at a glance: a palm up — it asks you first; a shield — it checks and asks when needed;
// an open lock — nothing guards, nothing asks.
const MODE_ICON: Record<ApprovalMode, IconComponent> = { manual: Hand, off: ShieldAlert, smart: ShieldCheck }

const PILL = cn(
  'h-(--composer-control-size) shrink-0 gap-1 rounded-md px-1.5 text-xs font-normal',
  'text-(--ui-text-tertiary) hover:bg-(--chrome-action-hover) hover:text-foreground'
)

/**
 * How autonomous the agent is (approvals.mode), beside the composer's "+".
 * Approval mode is a PROFILE setting, so the pill dials the profile it shows
 * directly — never the session-routed dispatcher, which re-scopes to the
 * focused session's owner (#125969).
 */
export function ApprovalModeMenu({ disabled = false }: { disabled?: boolean }) {
  const { t } = useI18n()
  const copy = t.shell.approvalMode
  const profile = useStore($activeGatewayProfile)
  const gatewayState = useStore($gatewayState)
  const modes = useStore($approvalModes)
  const mode = modes[profile.trim() || 'default'] ?? 'smart'
  const [open, setOpen] = useState(false)
  const hasProfileTarget = !useStore($showsPerProfileWorkspace)

  // Dial the shown profile's route directly: the session-routed dispatcher re-scopes to the FOCUSED session's owner.
  const requestGateway = useCallback<ApprovalModeRequester>(
    (method, params) => requestGatewayForActiveRoute(profile, method, params),
    [profile]
  )

  // The active socket is part of the route: `default` on two gateways shares a name, so re-read on a move.
  const routeIdentity = useStore($gateway)

  useEffect(() => {
    // The shell (and this chip) mount before the gateway socket opens at
    // boot, and a sync issued that early rejects with "Hermes gateway
    // unavailable" — the swallow below then leaves the chip on its
    // optimistic 'smart' default until some later session event reconciles
    // it. Gate on the open socket and re-run when it opens (or a reconnect
    // lands), the same way useStatusSnapshot does.
    if (gatewayState !== 'open') {
      return
    }

    void syncApprovalModeForProfile(requestGateway, profile).catch(() => undefined)
  }, [gatewayState, profile, requestGateway, routeIdentity])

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

  const title = copy.ariaLabel(labels[mode])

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
            className={cn(PILL, mode === 'off' && 'text-(--ui-red) hover:text-(--ui-red)')}
            data-slot="composer-approval-mode"
            disabled={disabled}
            type="button"
            variant="ghost"
          >
            <ModeIcon className="size-3.5" mode={mode} />
            <span>{labels[mode]}</span>
          </Button>
        </DropdownMenuTrigger>
      </Tip>
      <DropdownMenuContent align="end" className="brain-access-menu w-72 p-1" side="top" sideOffset={8}>
        <DropdownMenuLabel>{copy.title}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup
          onValueChange={value => {
            void setApprovalModeForProfile(requestGateway, profile, value as ApprovalMode).catch(() => undefined)
          }}
          value={mode}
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
