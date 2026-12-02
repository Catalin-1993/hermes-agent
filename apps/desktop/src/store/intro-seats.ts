import { Codecs, persistentAtom } from '@/lib/persisted'

/** Where the owner has moved something on the Home orbits (a memory cluster by kind, a door by kind): its orbit and
 *  its home angle on it, in degrees. Only what was moved is here; the rest keep their default seats. Presentation
 *  only, for this renderer — every profile's figure is laid out the same way. */
export interface IntroSeat {
  angle: number
  orbit: number
}

export const $introSeats = persistentAtom<Record<string, IntroSeat>>(
  'hermes.desktop.introSeats',
  {},
  Codecs.json<Record<string, IntroSeat>>(raw => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return {}
    }

    return Object.fromEntries(
      Object.entries(raw as Record<string, unknown>).filter((entry): entry is [string, IntroSeat] => {
        const seat = entry[1] as Partial<IntroSeat> | null

        return Number.isFinite(seat?.angle) && Number.isInteger(seat?.orbit)
      })
    )
  })
)

export function setIntroSeat(key: string, seat: IntroSeat): void {
  $introSeats.set({ ...$introSeats.get(), [key]: seat })
}
