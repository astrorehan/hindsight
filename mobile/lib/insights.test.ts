import { describe, expect, it } from 'vitest'
import type { Grade, Quadrant, Thesis } from '@/shared/types'
import { computeInsights, PUMP_GUARD_RULE, ruleWarnings, suggestedRules } from '@/lib/insights'
import type { Rule } from '@/lib/store'
import { fixture } from '@/lib/test-fixtures'

function graded(q: Quadrant, profitable: boolean, reasons: string[], conviction: Thesis['conviction'], held: string[] = []): Thesis {
  const grade = {
    status: 'final',
    quadrant: q,
    reasons: reasons.map((id) => ({ id, verdict: held.includes(id) ? 'held' : 'failed', kind: 'follow_through', evidence: '' })),
    outcome: { profitable, planReturnPct: profitable ? 50 : -25 },
  } as unknown as Grade
  return fixture({ id: Math.random().toString(36), reasons, conviction, grade })
}

describe('computeInsights', () => {
  const theses = [
    graded('skill', true, ['holders_growing'], 5, ['holders_growing']),
    graded('skill', true, ['holders_growing', 'momentum'], 5, ['holders_growing', 'momentum']),
    graded('luck', true, ['kol_call', 'momentum'], 2),
    graded('mistake', false, ['kol_call'], 2),
    graded('mistake', false, ['kol_call'], 1),
    { ...graded('skill', true, ['holders_growing'], 3), mode: 'retro' as const },
  ]
  const i = computeInsights(theses)

  it('counts only theses sealed before the outcome', () => {
    expect(i.graded).toBe(6)
    expect(i.counted).toBe(5)
    expect(i.excludedLate).toBe(1)
    expect(i.quadrants.skill).toBe(2)
    expect(i.winRate).toBe(60)
  })

  it('scores reasons and conviction', () => {
    const kol = i.reasons.find((r) => r.id === 'kol_call')!
    expect(kol.n).toBe(3)
    expect(kol.winRate).toBe(33)
    const holders = i.reasons.find((r) => r.id === 'holders_growing')!
    expect(holders.holdRate).toBe(100)
    expect(i.conviction.find((c) => c.level === 5)!.winRate).toBe(100)
    expect(i.headlines.some((h) => h.includes('KOL'))).toBe(true)
    expect(i.headlines.some((h) => h.includes('conviction means something'))).toBe(true)
  })

  it('suggests rules for reasons that keep failing', () => {
    const s = suggestedRules(i, [])
    expect(s.map((r) => r.reasonId)).toEqual(['kol_call'])
    const existing: Rule[] = [{ ...s[0], id: '1', createdAt: '' }]
    expect(suggestedRules(i, existing)).toEqual([])
  })
})

describe('ruleWarnings', () => {
  const rules: Rule[] = [
    { id: '1', createdAt: '', kind: 'avoid_reason', reasonId: 'kol_call', text: 'no KOL-only buys' },
    { ...PUMP_GUARD_RULE, id: '2', createdAt: '' },
  ]
  it('warns on a lone avoided reason, not when backed by another', () => {
    expect(ruleWarnings(rules, ['kol_call'], null)).toHaveLength(1)
    expect(ruleWarnings(rules, ['kol_call', 'holders_growing'], null)).toHaveLength(0)
  })
  it('warns when the token already pumped', () => {
    const snap = { priceChangePct: { m5: 1, h1: 12, h6: 45, h24: 80 } } as any
    expect(ruleWarnings(rules, ['momentum'], snap)[0]).toContain('45%')
  })
})
