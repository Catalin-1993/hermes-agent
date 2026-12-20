import { useEffect, useState } from 'react'

import { startOfLocalDay } from '@/lib/time'
import { planDay } from '@/store/day-plan'

const CHECK_MS = 60_000

/**
 * The date on the calendar and the day the list belongs to. They differ in the small hours: the date has turned at
 * midnight, the list turns when the night is over. A window left open overnight turns both by itself.
 */
export function usePlanDay(): { date: number; day: string } {
  const [date, setDate] = useState(() => startOfLocalDay(Date.now()))
  const [day, setDay] = useState(() => planDay(Date.now()))

  useEffect(() => {
    const check = () => {
      setDate(startOfLocalDay(Date.now()))
      setDay(planDay(Date.now()))
    }

    const timer = window.setInterval(check, CHECK_MS)

    window.addEventListener('focus', check)

    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', check)
    }
  }, [])

  return { date, day }
}
