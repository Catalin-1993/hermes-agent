/** The open project's name and description, from the boards list (the open board is the selected slug, or the
 *  current one). The top bar's project pill and Home's sentence read it. */

import { useQuery, useValue } from '@hermes/plugin-sdk'

import { $boardSlug, boardsKey, fetchBoards, useKanbanScope } from './api'

export function useProjectMeta() {
  const scope = useKanbanScope()
  const slug = useValue($boardSlug)
  const { data } = useQuery({ queryFn: fetchBoards, queryKey: boardsKey(scope), staleTime: 30_000 })
  const wanted = slug || data?.current

  return data?.boards.find(board => board.slug === wanted) ?? null
}
