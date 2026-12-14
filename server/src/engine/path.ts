// Pure grading math. No network access here, so it is unit-tested with synthetic candles.
import type { GradeOutcome, Quadrant, ReasonCheck } from '../../../shared/types'
import type { Candle } from '../market'

export interface PathResult {
  hit: 'target' | 'stop' | 'none'
  hitAt: number | null
  ambiguousCandle: boolean
  mfePct: number
  maePct: number
  lastPrice: number
  candlesUsed: number
}

/**
 * Walk candles after the entry and decide whether the target or the stop was touched first.
 * Candles that started before the entry are skipped (they contain pre-entry prices), unless
 * nothing else is available. If a single candle touches both levels we cannot know the order,
 * so we count it as the stop (conservative) and flag it.
 */
export function evaluatePath(
  candles: Candle[],
  entryTime: number,
  entryPrice: number,
  targetPct: number,
  stopPct: number,
): PathResult {
  const target = entryPrice * (1 + targetPct / 100)
  const stop = entryPrice * (1 - stopPct / 100)
  let usable = candles.filter((k) => k.t >= entryTime)
  if (usable.length === 0) usable = candles.filter((k) => k.t + 1 > entryTime - 3600).slice(-1)
  let hit: PathResult['hit'] = 'none'
  let hitAt: number | null = null
  let ambiguous = false
  let maxHigh = entryPrice
  let minLow = entryPrice
  for (const k of usable) {
    if (hit === 'none') {
      const up = k.h >= target
      const down = k.l <= stop
      if (up && down) {
        hit = 'stop'
        hitAt = k.t
        ambiguous = true
      } else if (up) {
        hit = 'target'
        hitAt = k.t
      } else if (down) {
        hit = 'stop'
        hitAt = k.t
      }
    }
    if (k.h > maxHigh) maxHigh = k.h
    if (k.l < minLow) minLow = k.l
  }
  const last = usable.length ? usable[usable.length - 1].c : entryPrice
  return {
    hit,
    hitAt,
    ambiguousCandle: ambiguous,
    mfePct: pct(maxHigh, entryPrice),
    maePct: pct(minLow, entryPrice),
    lastPrice: last,
    candlesUsed: usable.length,
  }
}

export function pct(value: number, base: number): number {
  if (!base) return 0
  return round2(((value - base) / base) * 100)
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100
}

export function buildOutcome(
  path: PathResult,
  entryPrice: number,
  targetPct: number,
  stopPct: number,
  benchmarkReturnPct: number | null,
): GradeOutcome {
  const horizonReturnPct = pct(path.lastPrice, entryPrice)
  const planReturnPct = path.hit === 'target' ? targetPct : path.hit === 'stop' ? -stopPct : horizonReturnPct
  return {
    entryPrice,
    lastPrice: path.lastPrice,
    horizonReturnPct,
    planReturnPct: round2(planReturnPct),
    mfePct: path.mfePct,
    maePct: path.maePct,
    hit: path.hit,
    hitAt: path.hitAt ? new Date(path.hitAt * 1000).toISOString() : null,
    ambiguousCandle: path.ambiguousCandle,
    benchmark: { symbol: 'SOL', returnPct: benchmarkReturnPct },
    profitable: planReturnPct > 0,
  }
}

/** Fraction of checkable reasons that held, or null when none of them could be checked. */
export function reasonScore(checks: ReasonCheck[]): number | null {
  const checkable = checks.filter((c) => c.verdict === 'held' || c.verdict === 'failed')
  if (!checkable.length) return null
  return round2(checkable.filter((c) => c.verdict === 'held').length / checkable.length)
}

export function decideQuadrant(score: number | null, profitable: boolean): Quadrant {
  if (score === null) return profitable ? 'unverified_win' : 'unverified_loss'
  const reasonsRight = score >= 0.5
  if (reasonsRight && profitable) return 'skill'
  if (!reasonsRight && profitable) return 'luck'
  if (reasonsRight && !profitable) return 'bad_beat'
  return 'mistake'
}

/** Keep at most `max` points, always including first and last. */
export function downsample<T>(points: T[], max: number): T[] {
  if (points.length <= max) return points
  const out: T[] = []
  const step = (points.length - 1) / (max - 1)
  for (let i = 0; i < max; i++) out.push(points[Math.round(i * step)])
  return out
}

/** Close of the last candle that started at or before `t`. */
export function closeAtOrBefore(candles: Candle[], t: number): number | null {
  let best: Candle | null = null
  for (const k of candles) {
    if (k.t <= t) best = k
    else break
  }
  return best ? best.c : null
}

export function median(xs: number[]): number | null {
  if (!xs.length) return null
  const s = [...xs].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}
