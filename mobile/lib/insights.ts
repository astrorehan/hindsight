// Turn graded theses into patterns: which reasons actually work for you, whether your conviction
// means anything, and how much of your P&L is skill vs luck. Pure functions, unit tested.
import { REASON_BY_ID } from '@/shared/reasons'
import type { Quadrant, Snapshot, Thesis } from '@/shared/types'
import type { Rule } from '@/lib/store'
import { isPreOutcome } from '@/lib/thesis'

export interface ReasonStat {
  id: string
  label: string
  n: number
  held: number
  failed: number
  wins: number
  winRate: number | null
  holdRate: number | null
}

export interface ConvictionStat {
  level: number
  n: number
  wins: number
  winRate: number | null
}

export interface Insights {
  graded: number
  counted: number
  excludedLate: number
  wins: number
  winRate: number | null
  avgPlanReturnPct: number | null
  quadrants: Record<Quadrant, number>
  reasons: ReasonStat[]
  conviction: ConvictionStat[]
  headlines: string[]
}

const rate = (a: number, n: number) => (n > 0 ? Math.round((a / n) * 100) : null)

export function computeInsights(theses: Thesis[]): Insights {
  const graded = theses.filter((t) => t.grade?.status === 'final' && t.grade.outcome)
  const counted = graded.filter(isPreOutcome)
  const quadrants: Record<Quadrant, number> = {
    skill: 0,
    luck: 0,
    bad_beat: 0,
    mistake: 0,
    unverified_win: 0,
    unverified_loss: 0,
  }
  const reasonMap = new Map<string, ReasonStat>()
  const convMap = new Map<number, ConvictionStat>()
  let wins = 0
  let planSum = 0

  for (const t of counted) {
    const g = t.grade!
    const o = g.outcome!
    if (g.quadrant) quadrants[g.quadrant]++
    if (o.profitable) wins++
    planSum += o.planReturnPct
    for (const id of t.reasons) {
      const s = reasonMap.get(id) ?? {
        id,
        label: REASON_BY_ID[id]?.label ?? id,
        n: 0,
        held: 0,
        failed: 0,
        wins: 0,
        winRate: null,
        holdRate: null,
      }
      s.n++
      if (o.profitable) s.wins++
      const check = g.reasons.find((r) => r.id === id)
      if (check?.verdict === 'held') s.held++
      if (check?.verdict === 'failed') s.failed++
      reasonMap.set(id, s)
    }
    const c = convMap.get(t.conviction) ?? { level: t.conviction, n: 0, wins: 0, winRate: null }
    c.n++
    if (o.profitable) c.wins++
    convMap.set(t.conviction, c)
  }

  const reasons = [...reasonMap.values()]
    .map((s) => ({ ...s, winRate: rate(s.wins, s.n), holdRate: rate(s.held, s.held + s.failed) }))
    .sort((a, b) => b.n - a.n || (b.winRate ?? 0) - (a.winRate ?? 0))
  const conviction = [1, 2, 3, 4, 5].map((level) => {
    const c = convMap.get(level) ?? { level, n: 0, wins: 0, winRate: null }
    return { ...c, winRate: rate(c.wins, c.n) }
  })

  const out: Insights = {
    graded: graded.length,
    counted: counted.length,
    excludedLate: graded.length - counted.length,
    wins,
    winRate: rate(wins, counted.length),
    avgPlanReturnPct: counted.length ? planSum / counted.length : null,
    quadrants,
    reasons,
    conviction,
    headlines: [],
  }
  out.headlines = headlines(out)
  return out
}

function headlines(i: Insights): string[] {
  const h: string[] = []
  if (i.counted === 0) return h
  const totalWins = i.quadrants.skill + i.quadrants.luck
  if (totalWins > 0 && i.quadrants.luck > 0) {
    h.push(`${i.quadrants.luck} of your ${totalWins} verified wins were luck: the reasons you wrote down didn't hold.`)
  }
  if (i.quadrants.bad_beat > 0) {
    h.push(`${i.quadrants.bad_beat} loss${i.quadrants.bad_beat === 1 ? ' was a bad beat' : 'es were bad beats'}: right reasons, wrong outcome. Don't change the process for those.`)
  }
  const ranked = i.reasons.filter((r) => r.n >= 2 && r.winRate !== null)
  const best = [...ranked].sort((a, b) => b.winRate! - a.winRate!)[0]
  const worst = [...ranked].sort((a, b) => a.winRate! - b.winRate!)[0]
  if (best && best.winRate! >= 50) h.push(`"${best.label}" is your best reason so far: ${best.wins}/${best.n} wins.`)
  if (worst && worst !== best && worst.winRate! <= 34) {
    h.push(`"${worst.label}" keeps failing you: ${worst.wins}/${worst.n} wins. Consider making it a rule.`)
  }
  const hi = i.conviction.filter((c) => c.level >= 4)
  const lo = i.conviction.filter((c) => c.level <= 2)
  const hiN = hi.reduce((a, c) => a + c.n, 0)
  const loN = lo.reduce((a, c) => a + c.n, 0)
  if (hiN >= 2 && loN >= 2) {
    const hiR = rate(hi.reduce((a, c) => a + c.wins, 0), hiN)!
    const loR = rate(lo.reduce((a, c) => a + c.wins, 0), loN)!
    h.push(
      hiR > loR
        ? `Your conviction means something: high-conviction calls win ${hiR}% vs ${loR}% for low.`
        : `Your conviction is not calibrated: high-conviction calls win ${hiR}% vs ${loR}% for low.`,
    )
  }
  return h
}

/** Rules the user can adopt with one tap, derived from what keeps losing. */
export function suggestedRules(i: Insights, existing: Rule[]): Omit<Rule, 'id' | 'createdAt'>[] {
  const out: Omit<Rule, 'id' | 'createdAt'>[] = []
  for (const r of i.reasons) {
    if (r.n >= 2 && r.winRate !== null && r.winRate <= 34 && !existing.some((e) => e.kind === 'avoid_reason' && e.reasonId === r.id)) {
      out.push({ kind: 'avoid_reason', reasonId: r.id, text: `Don't buy on "${r.label}" alone (won ${r.wins}/${r.n}).` })
    }
  }
  return out
}

export const PUMP_GUARD_RULE: Omit<Rule, 'id' | 'createdAt'> = {
  kind: 'pump_guard',
  thresholdPct: 30,
  text: "Warn me before buying a token that's already up 30%+ in 6h.",
}

/** Warnings to show while writing a thesis, from the user's own rules. */
export function ruleWarnings(rules: Rule[], reasons: string[], snapshot: Snapshot | null): string[] {
  const w: string[] = []
  for (const r of rules) {
    if (r.kind === 'avoid_reason' && r.reasonId && reasons.includes(r.reasonId)) {
      const others = reasons.filter((x) => x !== r.reasonId)
      if (others.length === 0) w.push(`Your rule: ${r.text}`)
    }
    if (r.kind === 'pump_guard' && snapshot) {
      const run = snapshot.priceChangePct.h6 ?? snapshot.priceChangePct.h1
      if (run !== null && run >= (r.thresholdPct ?? 30)) {
        w.push(`Already up ${Math.round(run)}% in the last ${snapshot.priceChangePct.h6 !== null ? '6h' : '1h'}. Your rule: ${r.text}`)
      }
    }
  }
  return w
}
