/**
 * Brain (Pro Mode) in the community interface: the three controls beside the macOS window buttons, as in Brain's own
 * window — put the left menu away or bring it back, and back / forward through where you have been (chats, pages,
 * open Library items). A page that claimed the arrows (store/history-arrows.ts: the Whiteboard's Undo / Redo) drives
 * them while it is on screen.
 */

import './brain-rail.css'

import { useStore } from '@nanostores/react'
import type { CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router'

import { Tip, TipKeybindLabel } from '@/components/ui/tooltip'
import { useI18n } from '@/i18n'
import { triggerHaptic } from '@/lib/haptics'
import { $globalNavHidden, toggleGlobalNavHidden } from '@/store/global-nav'
import { $historyArrows } from '@/store/history-arrows'
import { useProMode } from '@/store/pro-mode'
import { $connection } from '@/store/session'

import { $widthClass } from '../redesign/breakpoints'
import { $workspaceIsPage } from '../routes'
import { $historyPosition, canGoBack, canGoForward, goBack, historyForward } from '../shell/history-position'
import { TitlebarIcon } from '../shell/titlebar-icon'

/** The macOS window buttons are 14px tall: their middle is this far under their top. */
const WINDOW_BUTTON_MIDDLE_PX = 7

export function BrainWindowNav() {
  const pro = useProMode()
  // A phone-narrow window has no left column: its menu is a sheet with its own button.
  const compact = useStore($widthClass) === 'compact'

  // Last in the document: Electron reads drag regions in order, and the tab strips under these buttons drag the window.
  return pro && !compact ? createPortal(<WindowNavButtons />, document.body) : null
}

function WindowNavButtons() {
  const { t } = useI18n()
  const navigate = useNavigate()
  const hidden = useStore($globalNavHidden)
  const position = useStore($historyPosition)
  const onPage = useStore($workspaceIsPage)
  const claimed = useStore($historyArrows)
  const windowButtons = useStore($connection)?.windowButtonPosition

  const tools = [
    {
      action: 'view.toggleSidebar',
      enabled: true,
      icon: <TitlebarIcon className="-scale-x-100" name="layout-sidebar-right" size="1rem" />,
      id: 'menu',
      label: hidden ? t.titlebar.showSidebar : t.titlebar.hideSidebar,
      run: toggleGlobalNavHidden
    },
    {
      action: claimed ? undefined : 'nav.back',
      enabled: claimed ? claimed.canBack : canGoBack(position) || onPage,
      icon: <TitlebarIcon name="chevron-left" size="1rem" />,
      id: 'back',
      label: claimed?.backLabel ?? t.titlebar.back,
      run: () => (claimed ? claimed.back() : goBack(navigate))
    },
    {
      action: claimed ? undefined : 'nav.forward',
      enabled: claimed ? claimed.canForward : canGoForward(position),
      icon: <TitlebarIcon name="chevron-right" size="1rem" />,
      id: 'forward',
      label: claimed?.forwardLabel ?? t.titlebar.forward,
      run: () => (claimed ? claimed.forward() : historyForward())
    }
  ]

  return (
    <div
      aria-label={t.shell.windowControls}
      className="brain-window-nav"
      data-slot="brain-window-nav"
      role="toolbar"
      style={
        windowButtons
          ? ({ '--brain-window-nav-center': `${windowButtons.y + WINDOW_BUTTON_MIDDLE_PX}px` } as CSSProperties)
          : undefined
      }
    >
      {tools.map(({ action, enabled, icon, id, label, run }) => (
        <Tip
          key={id}
          label={action ? <TipKeybindLabel actionId={action} text={label} /> : label}
          placement="toolbar"
        >
          <button
            aria-expanded={id === 'menu' ? !hidden : undefined}
            aria-label={label}
            data-window-nav={id}
            disabled={!enabled}
            onClick={() => {
              triggerHaptic('tap')
              run()
            }}
            type="button"
          >
            {icon}
          </button>
        </Tip>
      ))}
    </div>
  )
}
