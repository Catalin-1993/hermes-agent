import { useStore } from '@nanostores/react'

import { Button } from '@/components/ui/button'
import { Codicon } from '@/components/ui/codicon'
import { useI18n } from '@/i18n'

import { $heldRoutine } from './routine-held-delete'
import { useRoutinesCopy } from './routines-copy'
import type { HeldDelete } from './use-held-delete'

/** "<name> deleted." with Undo and ×, at the stage's top above the breadcrumb: a change to the list,
 *  not to the routine on screen (rev 1406:24625). It stays until it is answered. */
export function DeletedBanner({ held }: { held: HeldDelete }) {
  const { t } = useI18n()
  const copy = useRoutinesCopy()
  const routine = useStore($heldRoutine)

  if (!routine) {
    return null
  }

  return (
    <div className="routines-deleted" role="status">
      <Codicon aria-hidden className="routines-deleted-icon" name="pass" />
      <p>{copy.deleted(routine.name)}</p>
      <Button onClick={() => void held.undo()} size="sm" variant="secondary">
        {copy.actions.undo}
      </Button>
      <Button aria-label={t.common.close} onClick={() => void held.dismiss()} size="icon-sm" variant="ghost">
        <Codicon name="close" />
      </Button>
    </div>
  )
}
