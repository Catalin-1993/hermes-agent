/**
 * What the dashboard and the Work zone share: the card open in the Work zone's panel (so "Answer" on the
 * dashboard lands on that card), and adding a card or an idea to the open project's board.
 */

import { atom, host, useMutation, useQueryClient } from '@hermes/plugin-sdk'

import { cardsKey, createCard, waitingKey } from './api'
import { openTab } from './navigation'

/** The card shown in the Work zone's panel; null shows none. */
export const $openCard = atom<null | string>(null)

/** Open a card of the open project in the Work zone. */
export function openCard(id: string): void {
  $openCard.set(id)
  openTab('work')
}

const errorText = (error: unknown, fallback: string) =>
  error instanceof Error && error.message ? error.message : fallback

/** Add a card to the project's board: an idea (`triage`) waits to be sorted, anything else is ready to work.
 *  `done` is said in a toast once it landed. */
export function useAddCard(project: string, done: string, failed: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (card: { body?: string; title: string; triage: boolean }) => createCard(project, card),
    onError: error => host.notify({ kind: 'error', message: errorText(error, failed) }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: cardsKey(project) })
      void queryClient.invalidateQueries({ queryKey: waitingKey })
      host.notify({ kind: 'success', message: done })
    }
  })
}
