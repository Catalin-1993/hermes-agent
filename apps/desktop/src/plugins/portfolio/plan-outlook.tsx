/**
 * The Plan page's look ahead: the investor's profile, where the next contribution goes, and what the portfolio
 * could be worth over the horizon — three markets, from the return the owner assumes. Arithmetic, not a forecast.
 */

import { cn } from '@hermes/plugin-sdk'
import { LineSeries, LineStyle } from 'lightweight-charts'
import { useEffect, useMemo, useRef } from 'react'

import type { InvestmentPlan, PlanGoal, PlanProfile } from './api'
import { resolveColor } from './chart-colors'
import { COPY } from './copy'
import { euro, percent } from './format'
import { createLineChart, linePoints } from './line-chart'
import { type Editing, NumberField } from './plan-fields'
import { type ClassRow, projection, SCENARIO_SPREAD, splitContribution } from './plan-math'
import { CARD, CARD_PAD, CardHead, EmptyDashed, HAIRLINE, MUTED } from './ui'
import { useThemeTick } from './use-theme-tick'

const PROFILE_FIELDS: (keyof PlanProfile)[] = [
  'horizon_years',
  'monthly_eur',
  'expected_return_pct',
  'max_drawdown_pct'
]

const PROFILE_TEXT: Record<keyof PlanProfile, (value: number) => string> = {
  expected_return_pct: percent,
  horizon_years: COPY.plan.profile.years,
  max_drawdown_pct: value => percent(-value),
  monthly_eur: euro
}

export function ProfileCard({
  editing,
  profile,
  total
}: {
  editing: Editing | null
  profile: PlanProfile
  total: number
}) {
  const copy = COPY.plan.profile

  return (
    <section className={cn(CARD, CARD_PAD, 'gap-1.5')} data-portfolio-plan-profile="">
      <CardHead title={copy.title} />
      <dl className="m-0 flex flex-col">
        {PROFILE_FIELDS.map(field => (
          <div className={cn('flex flex-col gap-0.5 border-t py-2.5 first:border-t-0', HAIRLINE)} key={field}>
            <div className="flex items-center justify-between gap-3 text-[0.8125rem]">
              <dt className="text-(--ui-text-secondary)">{copy.labels[field]}</dt>
              <dd className="m-0 font-medium tabular-nums text-(--ui-text-primary)">
                {editing ? (
                  <NumberField
                    label={copy.labels[field]}
                    onChange={value =>
                      editing.onChange({ ...editing.draft, profile: { ...editing.draft.profile, [field]: value } })
                    }
                    suffix={copy.units[field]}
                    value={editing.draft.profile[field]}
                    wide={field === 'monthly_eur'}
                  />
                ) : (
                  PROFILE_TEXT[field](profile[field])
                )}
              </dd>
            </div>
            <span className={cn('text-[0.71875rem] leading-snug', MUTED)}>
              {field === 'max_drawdown_pct'
                ? copy.drawdownHint(euro((total * profile.max_drawdown_pct) / 100))
                : copy.hints[field]}
            </span>
          </div>
        ))}
      </dl>
    </section>
  )
}

export function ContributionCard({ plan, rows, total }: { plan: InvestmentPlan; rows: ClassRow[]; total: number }) {
  const copy = COPY.plan.contribution
  const amount = plan.profile.monthly_eur
  const parts = splitContribution(rows, total, amount)

  return (
    <section className={cn(CARD, CARD_PAD, 'gap-3')} data-portfolio-plan-contribution="">
      <CardHead large subtitle={copy.subtitle} title={copy.title}>
        {amount > 0 && (
          <span className="text-[0.875rem] font-medium tabular-nums text-(--ui-text-primary)">{euro(amount)}</span>
        )}
      </CardHead>
      {parts.length ? (
        <ul className="m-0 flex list-none flex-col gap-2 p-0 text-[0.8125rem]">
          {parts.map(part => (
            <li className="grid grid-cols-[minmax(6rem,11rem)_minmax(0,1fr)_4.5rem] items-center gap-3" key={part.name}>
              <span className="truncate text-(--ui-text-primary)">{part.name}</span>
              <span className="block h-1.5 overflow-hidden rounded-full bg-(--card-well)">
                <span
                  className="block h-full rounded-full bg-(--ui-accent)"
                  style={{ width: `${(part.amount / amount) * 100}%` }}
                />
              </span>
              <span className="text-right font-medium tabular-nums text-(--ui-text-primary)">{euro(part.amount)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyDashed>{amount > 0 ? copy.noTargets : copy.noAmount}</EmptyDashed>
      )}
    </section>
  )
}

const LINES = {
  high: { color: 'var(--ui-green)', dashed: true },
  base: { color: 'var(--ui-blue)', dashed: false },
  low: { color: 'var(--ui-red)', dashed: true },
  paid: { color: 'var(--ui-text-tertiary)', dashed: true }
} as const

const LINE_IDS = ['high', 'base', 'low', 'paid'] as const

export function ProjectionCard({ goals, profile, total }: { goals: PlanGoal[]; profile: PlanProfile; total: number }) {
  const copy = COPY.plan.projection
  const host = useRef<HTMLDivElement>(null)
  const themeTick = useThemeTick()
  const path = useMemo(() => projection(total, profile), [profile, total])

  useEffect(() => {
    const element = host.current

    if (!element) {
      return
    }

    const chart = createLineChart(element, euro)
    const today = new Date()

    const at = (year: number) => Date.UTC(today.getUTCFullYear() + year, today.getUTCMonth(), today.getUTCDate()) / 1000

    for (const id of LINE_IDS) {
      const series = chart.addSeries(LineSeries, {
        color: resolveColor(LINES[id].color),
        lastValueVisible: false,
        lineStyle: LINES[id].dashed ? LineStyle.Dashed : LineStyle.Solid,
        lineWidth: 2,
        priceLineVisible: false
      })

      series.setData(linePoints(path[id].map((value, year) => [at(year), value])))

      // A goal is a height the lines may cross; one far above them would only flatten the chart.
      if (id === 'base') {
        goals
          .filter(goal => goal.target_eur <= Math.max(...path.high))
          .forEach(goal =>
            series.createPriceLine({
              axisLabelVisible: false,
              color: resolveColor('var(--ui-text-quaternary)'),
              lineStyle: LineStyle.Dotted,
              lineWidth: 1,
              price: goal.target_eur,
              title: goal.name
            })
          )
      }
    }

    chart.timeScale().fitContent()

    return () => chart.remove()
  }, [goals, path, themeTick])

  return (
    <section className={cn(CARD, CARD_PAD, 'gap-3')} data-portfolio-plan-projection="">
      <CardHead
        large
        subtitle={copy.subtitle(COPY.plan.profile.years(profile.horizon_years), euro(profile.monthly_eur))}
        title={copy.title}
      />
      <dl className="m-0 grid grid-cols-2 gap-x-6 gap-y-3 @3xl/pf:grid-cols-4">
        {LINE_IDS.map(id => (
          <div className="flex flex-col gap-0.5" key={id}>
            <dt className={cn('flex items-center gap-1.5 text-[0.71875rem]', MUTED)}>
              <span className="h-0.5 w-2.5 rounded-sm" style={{ background: LINES[id].color }} />
              {copy.lines[id]}
            </dt>
            <dd className="m-0 text-[0.9375rem] font-medium tabular-nums text-(--ui-text-primary)">
              {euro(path[id][path[id].length - 1])}
            </dd>
          </div>
        ))}
      </dl>
      <div className="h-56" ref={host} />
      <p className={cn('m-0 text-[0.71875rem] leading-relaxed', MUTED)}>
        {copy.note(percent(profile.expected_return_pct), SCENARIO_SPREAD)}
      </p>
    </section>
  )
}
