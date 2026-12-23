/** Brain (Pro Mode): the last line of the left menu, or, while the window wears its frame (store/window-frame.ts), the end
 *  of the status bar, in sight only while that is open. How many chats are at work, the way to a Nous account while there
 *  is none, and icons: the machines, then in place of the chips that stood at the window's end what the chat uses, as
 *  rows in a small window; the version; and the strip of chips itself, put away until it is asked for
 *  (store/portal-status-bar.ts). */

import { useStore } from '@nanostores/react'
import { type ReactNode, useState } from 'react'
import { useNavigate } from 'react-router'

import { useBarHiddenByViewport } from '@/app/redesign/portal-status-bar'
import { usePortalStatusBarCopy } from '@/app/redesign/portal-status-bar-copy'
import { SETTINGS_ROUTE } from '@/app/routes'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { RowButton } from '@/components/ui/row-button'
import { Tip, TipKeybindLabel } from '@/components/ui/tooltip'
import { useI18n } from '@/i18n'
import { BRAIN_ICON_STROKE } from '@/lib/brain-icons'
import { Gauge, Info, Monitor, PanelBottom } from '@/lib/icons'
import { useStoreSelector } from '@/lib/use-session-slice'
import { showOnlyChats } from '@/store/brain-chats'
import { $freeTierSignInOpen } from '@/store/free-tier'
import { openFreeTierSignIn } from '@/store/free-tier-sign-in'
import { $showsAdvancedChrome } from '@/store/interface-mode'
import { $portalStatusBarOpen, setPortalStatusBarOpen } from '@/store/portal-status-bar'
import { $workingSessionIds } from '@/store/session-states'
import { $desktopVersion, openUpdatesWindow } from '@/store/updates'
import { useBrainFramed } from '@/store/window-frame'

interface BrainStatusProps {
  /** The rows of the small window. They are mounted while it is open, and their status poll with them. */
  readouts: ReactNode
}

export function BrainStatus({ readouts }: BrainStatusProps) {
  const advanced = useStore($showsAdvancedChrome)
  const framed = useBrainFramed()
  const barHidden = useBarHiddenByViewport()

  // A window with no room for the bar keeps them here.
  if (framed && !barHidden) {
    return null
  }

  return (
    <div className="brain-status" data-slot="brain-status">
      <BrainStatusItems readouts={readouts} />
      {advanced && !framed && <StripToggle />}
    </div>
  )
}

export function BrainStatusItems({ readouts }: BrainStatusProps) {
  const { t } = useI18n()
  const c = t.pro.status
  const working = useStoreSelector($workingSessionIds, ids => ids.length)
  const advanced = useStore($showsAdvancedChrome)
  const version = useStore($desktopVersion)?.appVersion
  const nousOffered = useStore($freeTierSignInOpen)
  const navigate = useNavigate()
  const machines = t.profiles.connectGateway.replace(/…$/, '')

  return (
    <>
      {working > 0 && (
        <Tip label={c.showWorking}>
          <RowButton className="brain-status-link" onClick={() => showOnlyChats('working')}>
            {c.working(working)}
          </RowButton>
        </Tip>
      )}
      {/* Named for the account it connects: the name over this line is the agent's, not a sign-in. */}
      {nousOffered && (
        <Tip label={c.connectNousHint}>
          <RowButton className="brain-status-link" onClick={() => openFreeTierSignIn()}>
            {c.connectNous}
          </RowButton>
        </Tip>
      )}
      <Tip label={machines}>
        <Button
          aria-label={machines}
          className="brain-status-act"
          data-slot="brain-status-machines"
          onClick={() => navigate(`${SETTINGS_ROUTE}?tab=gateway`)}
          size="icon-xs"
          type="button"
          variant="ghost"
        >
          <Monitor aria-hidden />
        </Button>
      </Tip>
      {/* Simple keeps the developer's readouts out of sight, the strip of chips with them. */}
      {advanced && <Readouts>{readouts}</Readouts>}
      {version && (
        <Tip label={t.updates.version(version)}>
          <Button
            aria-label={t.updates.version(version)}
            className="brain-status-act"
            data-slot="brain-status-version"
            onClick={() => openUpdatesWindow('client')}
            size="icon-xs"
            type="button"
            variant="ghost"
          >
            <Info aria-hidden />
          </Button>
        </Tip>
      )}
    </>
  )
}

function Readouts({ children }: { children: ReactNode }) {
  const label = useI18n().t.pro.status.readouts
  const [open, setOpen] = useState(false)

  return (
    <Popover onOpenChange={setOpen} open={open}>
      <Tip className={open ? 'hidden' : undefined} label={label}>
        <PopoverTrigger asChild>
          <Button aria-label={label} className="brain-status-act" size="icon-xs" type="button" variant="ghost">
            <Gauge aria-hidden stroke={BRAIN_ICON_STROKE} />
          </Button>
        </PopoverTrigger>
      </Tip>
      <PopoverContent align="start" aria-label={label} className="brain-readouts" side="top" variant="menu">
        {children}
      </PopoverContent>
    </Popover>
  )
}

function StripToggle() {
  const copy = usePortalStatusBarCopy()
  const open = useStore($portalStatusBarOpen)
  const label = open ? copy.collapse : copy.open

  return (
    <Tip label={<TipKeybindLabel actionId="view.toggleStatusbar" text={label} />}>
      <Button
        aria-expanded={open}
        aria-label={label}
        className="brain-status-act"
        data-slot="brain-status-strip"
        onClick={() => setPortalStatusBarOpen(!open)}
        size="icon-xs"
        type="button"
        variant="ghost"
      >
        <PanelBottom aria-hidden />
      </Button>
    </Tip>
  )
}
