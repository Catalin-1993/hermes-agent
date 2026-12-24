/**
 * The plan held against the portfolio as it stands: how far each class is from its target and what
 * would bring it back, where the next contribution goes, which rules hold and which do not, how far each
 * goal is and where the money could get to. Pure, so the numbers are tested; the page only draws them.
 */

import type { InvestmentPlan, PlanGoal, PlanProfile, PortfolioDashboard } from './api'

export interface ClassRow {
  current: number
  /** Percentage points above (+) or below (−) the target. */
  drift: number
  /** Euros to sell (+) or buy (−) to return to the target; 0 when within the band. */
  move: number
  name: string
  outside: boolean
  target: number
}

export interface RuleCheck {
  /** What breaks the rule: a position, the cash, … with its number. */
  breaches: { label: string; value: number }[]
  rule: 'max_position_pct' | 'min_cash_pct' | 'rebalance_band_pp' | 'review_loss_pct'
}

export interface GoalProgress {
  goal: PlanGoal
  /** What to put in each month to be there by the date, at the return the plan assumes; null as above. */
  monthlyNeeded: null | number
  progress: number
  /** The yearly growth still needed to reach the target by its date; null without a date or once reached. */
  yearlyNeeded: null | number
  yearsLeft: null | number
}

/** The class cash is in, as the backend names it (`plan.py` CLASSES). */
export const CASH_CLASS = 'Numerar'

export const targetSum = (plan: InvestmentPlan) =>
  Object.values(plan.targets).reduce<number>((sum, value) => sum + (value ?? 0), 0)

/** One row per class with a target or a holding; with `everyClass`, every plan class (for editing targets). */
export function classRows(
  plan: InvestmentPlan,
  data: PortfolioDashboard,
  classes: string[],
  everyClass = false
): ClassRow[] {
  const band = plan.rules.rebalance_band_pp
  // Once any target is set, a class without one is meant to be empty; before that nothing is off target.
  const planned = targetSum(plan) > 0
  const held = Object.fromEntries(data.allocation.map(slice => [slice.name, slice.value]))
  const named = everyClass ? classes : classes.filter(name => plan.targets[name] || held[name])
  const names = [...new Set([...named, ...Object.keys(held)])]

  return names.map(name => {
    const current = data.total ? ((held[name] ?? 0) / data.total) * 100 : 0
    const target = plan.targets[name] ?? 0
    const drift = current - target
    const outside = planned && Math.abs(drift) > band

    return { current, drift, move: outside ? (drift / 100) * data.total : 0, name, outside, target }
  })
}

export function ruleChecks(plan: InvestmentPlan, data: PortfolioDashboard, rows: ClassRow[]): RuleCheck[] {
  const { max_position_pct: maxPosition, min_cash_pct: minCash, review_loss_pct: reviewLoss } = plan.rules
  // The class, not only the euros: stablecoins and money-market funds are cash to the plan too.
  const cash = rows.find(row => row.name === CASH_CLASS)?.current ?? 0

  return [
    {
      breaches: data.positions.filter(p => p.weight > maxPosition).map(p => ({ label: p.symbol, value: p.weight })),
      rule: 'max_position_pct'
    },
    {
      breaches: rows.filter(row => row.outside).map(row => ({ label: row.name, value: row.drift })),
      rule: 'rebalance_band_pp'
    },
    { breaches: cash < minCash ? [{ label: CASH_CLASS, value: cash }] : [], rule: 'min_cash_pct' },
    {
      breaches: data.positions.filter(p => p.pnl_pct <= -reviewLoss).map(p => ({ label: p.symbol, value: p.pnl_pct })),
      rule: 'review_loss_pct'
    }
  ]
}

const MONTHS = 12

/** A yearly rate as the monthly one that compounds to it. */
const monthlyRate = (yearlyPct: number) => (1 + yearlyPct / 100) ** (1 / MONTHS) - 1

/** What `total` becomes after so many months at `rate` a month, with `monthly` added at the end of each. */
const grown = (total: number, monthly: number, rate: number, months: number) => {
  const growth = (1 + rate) ** months

  return total * growth + monthly * (rate ? (growth - 1) / rate : months)
}

export function goalProgress(goals: PlanGoal[], total: number, today: Date, profile: PlanProfile): GoalProgress[] {
  return goals.map(goal => {
    const progress = goal.target_eur ? Math.min(total / goal.target_eur, 1) * 100 : 0
    const yearsLeft = goal.by ? (Date.parse(goal.by) - today.getTime()) / (365.25 * 86_400_000) : null
    const open = total < goal.target_eur && yearsLeft !== null && yearsLeft > 0

    if (!open) {
      return { goal, monthlyNeeded: null, progress, yearlyNeeded: null, yearsLeft }
    }

    const months = Math.max(yearsLeft * MONTHS, 1)
    const rate = monthlyRate(profile.expected_return_pct)
    const missing = Math.max(goal.target_eur - grown(total, 0, rate, months), 0)

    return {
      goal,
      monthlyNeeded: missing / grown(0, 1, rate, months),
      progress,
      yearlyNeeded: total > 0 ? ((goal.target_eur / total) ** (1 / yearsLeft) - 1) * 100 : null,
      yearsLeft
    }
  })
}

export interface ContributionPart {
  amount: number
  name: string
}

/**
 * Where new money goes so it pulls the portfolio towards its targets without selling anything: to the classes
 * that would be under target once it is in, each by how much it is short. Largest first.
 */
export function splitContribution(rows: ClassRow[], total: number, amount: number): ContributionPart[] {
  const targets = rows.reduce((sum, row) => sum + row.target, 0)

  // A plan that does not say where everything goes yet cannot say where the next euro goes.
  if (Math.abs(targets - 100) > 0.5 || amount <= 0) {
    return []
  }

  const short = rows.map(row => ({
    amount: Math.max((row.target / 100) * (total + amount) - (row.current / 100) * total, 0),
    name: row.name
  }))

  const missing = short.reduce((sum, part) => sum + part.amount, 0)

  return short
    .filter(part => part.amount > 0)
    .map(part => ({ ...part, amount: (part.amount / missing) * amount }))
    .sort((a, b) => b.amount - a.amount)
}

/** How far a lean and a good market sit from the return the plan assumes, in points a year. */
export const SCENARIO_SPREAD = 4

export interface Projection {
  /** What was put in, with nothing earned. */
  paid: number[]
  base: number[]
  high: number[]
  low: number[]
}

/** The portfolio at the end of each year of the horizon (the first number is today), in three markets. */
export function projection(total: number, profile: PlanProfile): Projection {
  const years = Array.from({ length: Math.round(profile.horizon_years) + 1 }, (_, i) => i)

  const at = (yearlyPct: number) =>
    years.map(year => grown(total, profile.monthly_eur, monthlyRate(yearlyPct), year * MONTHS))

  return {
    base: at(profile.expected_return_pct),
    high: at(profile.expected_return_pct + SCENARIO_SPREAD),
    low: at(profile.expected_return_pct - SCENARIO_SPREAD),
    paid: at(0)
  }
}
