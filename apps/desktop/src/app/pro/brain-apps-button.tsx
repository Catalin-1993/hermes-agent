import './brain-apps.css'

import { useStore } from '@nanostores/react'

import { Codicon } from '@/components/ui/codicon'
import { Tip } from '@/components/ui/tooltip'
import { useI18n } from '@/i18n'
import { $brainAppsOpener } from '@/store/brain-apps'
import { useProMode } from '@/store/pro-mode'
import { usePortalShell } from '@/store/shell-variant'
import { isAuxiliaryWindow } from '@/store/windows'

interface BrainAppsButtonProps {
  /** The first-run guide's chat, which offers nothing but its next step. */
  guidedChat: boolean
  hudMode: boolean
}

/** Brain (Pro Mode): the door to the installed apps, at the start of the chat bar. A window of one chat has no pages to
 *  open, so its bar keeps its whole width. */
export function BrainAppsButton({ guidedChat, hudMode }: BrainAppsButtonProps) {
  const pro = useProMode()
  const portal = usePortalShell()

  return pro && portal && !guidedChat && !hudMode && !isAuxiliaryWindow() ? <AppsButton /> : null
}

function AppsButton() {
  const { t } = useI18n()
  const open = useStore($brainAppsOpener) !== null

  return (
    <Tip label={t.appsMenu.title}>
      <button
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={t.appsMenu.title}
        className="brain-apps-button"
        data-slot="brain-apps-button"
        onClick={event => $brainAppsOpener.set(event.currentTarget)}
        type="button"
      >
        <Codicon name="dashboard" size="1.125rem" />
      </button>
    </Tip>
  )
}
