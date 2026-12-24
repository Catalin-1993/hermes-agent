import { describe, expect, it } from 'vitest'

import type { InvestmentPlan, PortfolioDashboard, PortfolioPosition } from './api'
import { classRows, goalProgress, projection, ruleChecks, splitContribution, targetSum } from './plan-math'

const position = (symbol: string, weight: number, pnl_pct: number) => ({ pnl_pct, symbol, weight }) as PortfolioPosition

const data = {
  allocation: [
    { name: 'Cripto', value: 3000 },
    { name: 'Acțiuni globale', value: 6500 },
    { name: 'Numerar', value: 500 }
  ],
  cash: 500,
  positions: [position('BTC', 30, 12), position('VWCE.DE', 65, 4), position('SOL', 0, -25)],
  total: 10_000
} as PortfolioDashboard

const plan: InvestmentPlan = {
  goals: [],
  profile: { expected_return_pct: 5, horizon_years: 10, max_drawdown_pct: 30, monthly_eur: 200 },
  rules: { max_position_pct: 25, min_cash_pct: 10, rebalance_band_pp: 5, review_loss_pct: 20 },
  targets: { 'Acțiuni globale': 60, Cripto: 20, Numerar: 10, Obligațiuni: 10 },
  thesis: '',
  updated: '',
  updated_by: ''
}

const CLASSES = ['Cripto', 'Acțiuni globale', 'Acțiuni BVB', 'Obligațiuni', 'Aur și materii prime', 'Numerar']

describe('plan math', () => {
  it('says how far each class is from its target and what returns it, only outside the band', () => {
    const rows = Object.fromEntries(classRows(plan, data, CLASSES).map(row => [row.name, row]))

    expect(rows.Cripto).toMatchObject({ current: 30, drift: 10, move: 1000, outside: true, target: 20 })
    expect(rows['Acțiuni globale']).toMatchObject({ drift: 5, move: 0, outside: false }) // exactly on the band
    expect(rows.Obligațiuni).toMatchObject({ current: 0, move: -1000, target: 10 }) // a target with nothing held
    expect(rows['Acțiuni BVB']).toBeUndefined() // neither targeted nor held
    expect(targetSum(plan)).toBe(100)
    expect(classRows(plan, data, CLASSES, true).map(row => row.name)).toEqual(CLASSES) // editing shows every class
  })

  it('reads a held class without a target as meant to be empty, but nothing is off target before any target is set', () => {
    const gold = { ...data, allocation: [...data.allocation, { name: 'Aur și materii prime', value: 1000 }] }
    const rows = Object.fromEntries(classRows(plan, gold, CLASSES).map(row => [row.name, row]))

    expect(rows['Aur și materii prime']).toMatchObject({ drift: 10, move: 1000, outside: true, target: 0 })
    expect(classRows({ ...plan, targets: {} }, gold, CLASSES).some(row => row.outside)).toBe(false)
  })

  it('lists what breaks each rule', () => {
    const checks = Object.fromEntries(
      ruleChecks(plan, data, classRows(plan, data, CLASSES)).map(c => [c.rule, c.breaches])
    )

    expect(checks.max_position_pct.map(b => b.label)).toEqual(['BTC', 'VWCE.DE'])
    expect(checks.rebalance_band_pp.map(b => b.label)).toEqual(['Cripto', 'Obligațiuni']) // cash is exactly on the band
    expect(checks.min_cash_pct).toEqual([{ label: 'Numerar', value: 5 }])
    expect(checks.review_loss_pct.map(b => b.label)).toEqual(['SOL'])
  })

  it('works out the yearly growth a dated goal still needs', () => {
    const [dated, open, reached] = goalProgress(
      [
        { by: '2028-10-21', id: 'a', name: 'Dublez', target_eur: 40_000 },
        { by: '', id: 'b', name: 'Fără dată', target_eur: 20_000 },
        { by: '2027-01-01', id: 'c', name: 'Atins', target_eur: 5_000 }
      ],
      10_000,
      new Date('2026-10-21'),
      plan.profile
    )

    expect(dated.progress).toBe(25)
    expect(dated.yearlyNeeded).toBeCloseTo(100, 0) // ×4 in two years: about +100% a year
    expect(open.yearlyNeeded).toBeNull()
    expect(reached).toMatchObject({ monthlyNeeded: null, progress: 100, yearlyNeeded: null })
  })

  it('works out the monthly amount that reaches a goal, less when the money earns', () => {
    const goal = { by: '2027-10-21', id: 'a', name: 'Un an', target_eur: 12_000 }
    const needed = (expected_return_pct: number) =>
      goalProgress([goal], 0, new Date('2026-10-21'), { ...plan.profile, expected_return_pct })[0].monthlyNeeded

    expect(needed(0)).toBeCloseTo(1000, -1)
    expect(needed(10)).toBeLessThan(needed(0) as number)
    // Already on the way there without another euro.
    expect(goalProgress([goal], 11_900, new Date('2026-10-21'), plan.profile)[0].monthlyNeeded).toBe(0)
  })

  it('sends new money only to the classes under target, and all of it', () => {
    const rows = classRows(plan, data, CLASSES)
    const parts = splitContribution(rows, data.total, 1000)

    // Obligațiuni is 10 points short and Numerar 5; the other two are over their targets.
    expect(parts.map(part => part.name)).toEqual(['Obligațiuni', 'Numerar', 'Acțiuni globale'].slice(0, parts.length))
    expect(parts.map(part => part.name)).not.toContain('Cripto')
    expect(parts.reduce((sum, part) => sum + part.amount, 0)).toBeCloseTo(1000)
    expect(splitContribution(classRows({ ...plan, targets: {} }, data, CLASSES), data.total, 1000)).toEqual([])
    expect(splitContribution(rows, data.total, 0)).toEqual([])
    // Targets that leave part of the portfolio undecided say nothing about the next euro.
    const half = classRows({ ...plan, targets: { Cripto: 50 } }, data, CLASSES)
    expect(splitContribution(half, data.total, 1000)).toEqual([])
  })

  it('projects one value a year from today to the horizon, in three markets', () => {
    const path = projection(1000, { ...plan.profile, expected_return_pct: 10, horizon_years: 2, monthly_eur: 0 })

    expect(path.base.map(Math.round)).toEqual([1000, 1100, 1210])
    expect(path.paid).toEqual([1000, 1000, 1000])
    expect(path.low[2]).toBeLessThan(path.base[2])
    expect(path.high[2]).toBeGreaterThan(path.base[2])
    expect(projection(0, { ...plan.profile, expected_return_pct: 0, horizon_years: 1, monthly_eur: 100 }).base[1]).toBe(
      1200
    )
  })
})
