import type { DragEvent } from 'react'

/* The Library's own drag payload: the ids of the items in hand. The listing writes it; folders, the path,
   the view tabs and the Trash zone read it. */

/** The drag payload for Library items moving inside the Library. */
export const LIBRARY_DND = 'application/x-hermes-library-items'

/** Whether a drag carries this type (readable during dragover, unlike the data itself). */
export const carries = (event: DragEvent, type: string) => event.dataTransfer.types.includes(type)

/** The ids a Library drag carries, on drop. */
export function dragIds(event: DragEvent): string[] {
  try {
    const parsed = JSON.parse(event.dataTransfer.getData(LIBRARY_DND) || '[]') as unknown

    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : []
  } catch {
    return []
  }
}
