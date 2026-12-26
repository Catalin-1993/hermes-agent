import { useEffect } from 'react'

import { $routineSelection, $routineSheet, closeRoutineSheet, selectRoutine } from './routines-store'

let pendingListReset: ReturnType<typeof setTimeout> | undefined

/** Leaving Routines with a routine or sheet open lands the next visit cleanly on the list. The reset
 *  waits a tick and a mount cancels it: React's development remount check (mount, cleanup, mount)
 *  must not drop a routine or create sheet that a link opened on the way in. */
export function useListOnNextVisit() {
  useEffect(() => {
    clearTimeout(pendingListReset)

    return () => {
      // A link can set the next visit's sheet or selection before that visit mounts.
      const selection = $routineSelection.get()
      const sheet = $routineSheet.get()
      pendingListReset = setTimeout(() => {
        if ($routineSelection.get() === selection) {
          selectRoutine(null)
        }

        if ($routineSheet.get() === sheet) {
          closeRoutineSheet()
        }
      })
    }
  }, [])
}
