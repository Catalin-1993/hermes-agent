/**
 * Brain (Pro Mode): Brain's jobs in the community composer's `+` menu — Work until done and Teach a task — added
 * through the menu's own `composer.attachments` contributions, so the community menu itself stays as it ships. The
 * classic composer draws these as its own rows (attach-tiles.tsx), so they are added only on the community shell.
 * Mounted once with the shell; renders nothing itself.
 */

import { useEffect } from 'react'

import { COMPOSER_AREAS, type ComposerAttachmentProvider } from '@/app/chat/composer/contrib'
import { requestComposerFocus, requestComposerInsert } from '@/app/chat/composer/focus'
import { armTaskRecorder } from '@/app/chat/right-rail/task-recorder'
import { registry } from '@/contrib/registry'
import { useI18n } from '@/i18n'
import { useProMode } from '@/store/pro-mode'
import { usePortalShell } from '@/store/shell-variant'

/** The community composer is the main chat's; a job starts at the head of its draft. */
function startJob(command: string): void {
  requestComposerInsert(command, { mode: 'prefix', target: 'main' })
  requestComposerFocus('main')
}

export function ProComposerActionsHost() {
  const pro = useProMode()
  const portal = usePortalShell()
  const { t } = useI18n()
  const copy = t.composer.attachTasks

  useEffect(() => {
    if (!pro || !portal) {
      return
    }

    const rows: Array<{ id: string } & ComposerAttachmentProvider> = [
      { icon: 'target', id: 'brain-work-until-done', label: copy.workUntilDone, run: () => startJob('/goal') },
      {
        icon: 'mortar-board',
        id: 'brain-teach-describe',
        label: `${copy.teachTask}: ${copy.teachDescribe}`,
        run: () => startJob('/learn')
      },
      {
        icon: 'record',
        id: 'brain-teach-show',
        label: `${copy.teachTask}: ${copy.teachShow}`,
        run: () => armTaskRecorder('main')
      }
    ]

    const disposers = rows.map(({ id, ...data }) => registry.register({ area: COMPOSER_AREAS.attachments, data, id }))

    return () => disposers.forEach(dispose => dispose())
  }, [copy, portal, pro])

  return null
}
