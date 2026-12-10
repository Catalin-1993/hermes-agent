import { useEffect } from 'react'

import { selectRoutine } from './routines-store'

let pendingListReset: ReturnType<typeof setTimeout> | undefined

/** Leaving Routines with a routine open lands the next visit on the list. The reset waits a tick
 *  and a mount cancels it: React's development remount check (mount, cleanup, mount) must not drop
 *  the routine a link opened on the way in. */
export function useListOnNextVisit() {
  useEffect(() => {
    clearTimeout(pendingListReset)

    return () => {
      pendingListReset = setTimeout(() => selectRoutine(null))
    }
  }, [])
}
