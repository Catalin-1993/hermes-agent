import { describe, expect, it } from 'vitest'

import type { ResearchSheet } from './api'
import { COPY } from './copy'
import type { Bar } from './market-feed'
import { dayRisk, factGroups, factSignals } from './research-facts'

const sheet = (metrics: Record<string, unknown>, technicals: ResearchSheet['technicals'] = {}): ResearchSheet => ({
  kind: 'stocks',
  profile: { metrics, profile: {} },
  status: { env: 'ready', error: '', service: 'running' },
  symbol: 'AAPL',
  technicals
})

describe('the figures by question', () => {
  it('reads a fraction and a percentage each its own way', () => {
    const groups = factGroups(sheet({ debt_to_equity: 84.286, dividend_yield: 0.33, profit_margin: 0.27604 }))
    const values = Object.fromEntries(groups.flatMap(group => group.facts.map(fact => [fact.id, fact.value])))

    // The provider sends the yield in percent already: 0.33 is a third of a percent, not 33%.
    expect(values).toEqual({ debt_to_equity: '84,3%', dividend_yield: '0,3%', profit_margin: '27,6%' })
  })

  it('leaves out what the provider does not have, and has words for every figure', () => {
    expect(factGroups(sheet({ pe_ratio: null, sector: 'x' }))).toEqual([])

    for (const group of factGroups(sheet({ category: 'World', expense_ratio: 0.002, pe_ratio: 20 }))) {
      expect(COPY.research.facts.groups[group.id]).toBeTruthy()
      group.facts.forEach(fact => expect(COPY.research.facts.metrics[fact.id].label).toBeTruthy())
    }
  })
})

describe('strengths and warnings', () => {
  it('come from the numbers, each with its figure', () => {
    const { strengths, warnings } = factSignals(
      sheet(
        { current_ratio: 0.8, earnings_growth: -0.2, revenue_growth: 0.117 },
        { change: { '1m': 1, '1w': 1, '1y': 24, '3m': 1 }, from_high_pct: -30, price: 110, sma200: 100 }
      )
    )

    expect(strengths).toEqual([
      { id: 'aboveAverage', value: '10,0%' },
      { id: 'yearUp', value: '24,0%' },
      { id: 'salesUp', value: '11,7%' }
    ])
    expect(warnings.map(signal => signal.id)).toEqual(['farFromHigh', 'earningsDown', 'shortCash'])
    expect(COPY.research.facts.signals.earningsDown(warnings[1].value)).toContain('20,0%')
  })

  it('says nothing about an asset with no numbers', () => {
    expect(factSignals({ ...sheet({}), profile: undefined, technicals: undefined })).toEqual({
      strengths: [],
      warnings: []
    })
  })
})

describe('how a day can go', () => {
  const bars = (closes: number[]) => closes.map((close, i) => ({ close, time: i * 86_400 }) as Bar)

  it('finds the worst day and the one-in-twenty day', () => {
    // 100 flat days with five falls: -10, -8, -6, -4, -2.
    const closes = [100]
    for (let i = 0; i < 100; i += 1) {
      closes.push(closes[i] * (i % 20 === 10 ? 1 - (10 - i / 10 + 1) / 100 : 1))
    }
    const risk = dayRisk(bars(closes))

    expect(risk?.worst).toBeCloseTo(-10)
    expect(risk?.bad).toBeCloseTo(0)
    expect(risk?.best).toBeCloseTo(0)
    expect(dayRisk(bars([1, 2, 3]))).toBeNull()
  })
})
