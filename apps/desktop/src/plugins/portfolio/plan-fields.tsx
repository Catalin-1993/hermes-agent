/** What the Plan page's cards edit with: the draft being changed, and its number field. */

import { cn } from '@hermes/plugin-sdk'

import type { InvestmentPlan } from './api'
import { FIELD } from './ui'

/** The plan's editing fields are the page's field, as wide as what goes in them. */
export const PLAN_FIELD = cn(FIELD, 'w-auto tabular-nums')

export interface Editing {
  draft: InvestmentPlan
  onChange: (next: InvestmentPlan) => void
}

export function NumberField({
  label,
  onChange,
  suffix,
  value,
  wide = false
}: {
  label: string
  onChange: (value: number) => void
  suffix: string
  value: number
  wide?: boolean
}) {
  return (
    <span className="inline-flex items-center gap-1">
      <input
        aria-label={label}
        className={cn(PLAN_FIELD, wide ? 'w-24' : 'w-16', 'text-right')}
        inputMode="decimal"
        min={0}
        onChange={event => onChange(Number(event.target.value.replace(',', '.')) || 0)}
        step="0.5"
        type="number"
        value={value}
      />
      <span className="text-[0.75rem] text-(--ui-text-tertiary)">{suffix}</span>
    </span>
  )
}
