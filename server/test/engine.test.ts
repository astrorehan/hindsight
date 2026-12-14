import { describe, expect, it } from 'vitest'
import { createHash } from 'node:crypto'
import { canonicalize, canonicalThesisPayload, hashFromMemo, MEMO_RE, memoForHash } from '../../shared/canonical'
import { buildOutcome, decideQuadrant, downsample, evaluatePath, reasonScore } from '../src/engine/path'
import { runValidators, type ValidatorContext } from '../src/engine/validators'
import { aggregatePositions, computeReport, leftOnTable, positionStatus, pumpBeforeEntry, realizedPnl } from '../src/engine/report'
import { pickResolution, tradeLegs, type Candle, type RawTrade } from '../src/market'

const T0 = 1_797_000_000 // entry time (unix seconds)
const k = (t: number, o: number, h: number, l: number, c: number, v = 100): Candle => ({ t, o, h, l, c, v })

describe('evaluatePath', () => {
  it('detects target first', () => {
    const candles = [k(T0, 1, 1.1, 0.95, 1.05), k(T0 + 60, 1.05, 1.6, 1.0, 1.5), k(T0 + 120, 1.5, 1.5, 0.5, 0.6)]
    const r = evaluatePath(candles, T0, 1, 50, 25)
    expect(r.hit).toBe('target')
    expect(r.hitAt).toBe(T0 + 60)
    expect(r.mfePct).toBe(60)
    expect(r.maePct).toBe(-50)
    expect(r.lastPrice).toBe(0.6)
  })

  it('detects stop first', () => {
    const candles = [k(T0, 1, 1.05, 0.7, 0.72), k(T0 + 60, 0.72, 2, 0.7, 1.9)]
    const r = evaluatePath(candles, T0, 1, 50, 25)
    expect(r.hit).toBe('stop')
    expect(r.hitAt).toBe(T0)
  })

  it('counts a candle that touches both levels as the stop and flags it', () => {
    const r = evaluatePath([k(T0, 1, 1.6, 0.7, 1)], T0, 1, 50, 25)
    expect(r.hit).toBe('stop')
    expect(r.ambiguousCandle).toBe(true)
  })

  it('skips the candle that started before the entry', () => {
    const candles = [k(T0 - 30, 1, 3, 0.1, 1), k(T0 + 30, 1, 1.1, 0.9, 1.05)]
    const r = evaluatePath(candles, T0, 1, 50, 25)
    expect(r.hit).toBe('none')
    expect(r.candlesUsed).toBe(1)
  })

  it('plan return follows the plan, horizon return follows price', () => {
    const r = evaluatePath([k(T0, 1, 1.6, 0.9, 1.2)], T0, 1, 50, 25)
    const o = buildOutcome(r, 1, 50, 25, 3)
    expect(o.planReturnPct).toBe(50)
    expect(o.horizonReturnPct).toBe(20)
    expect(o.profitable).toBe(true)
    expect(o.benchmark.returnPct).toBe(3)
  })
})

describe('quadrants', () => {
  const held = { id: 'a', kind: 'premise' as const, verdict: 'held' as const, evidence: '' }
  const failed = { ...held, verdict: 'failed' as const }
  const unv = { ...held, verdict: 'unverifiable' as const }
  it('scores only checkable reasons', () => {
    expect(reasonScore([held, failed, unv])).toBe(0.5)
    expect(reasonScore([unv])).toBeNull()
  })
  it('maps score and outcome to the four quadrants', () => {
    expect(decideQuadrant(1, true)).toBe('skill')
    expect(decideQuadrant(0, true)).toBe('luck')
    expect(decideQuadrant(0.5, false)).toBe('bad_beat')
    expect(decideQuadrant(0, false)).toBe('mistake')
    expect(decideQuadrant(null, true)).toBe('unverified_win')
  })
})

describe('validators', () => {
  const base: ValidatorContext = {
    entryTime: T0,
    windowEnd: T0 + 3600,
    entryPrice: 1,
    snapshot: null,
    snapshotAtEntry: false,
    context: [],
    info: null,
    topPool: null,
    holders: null,
    liquidity: null,
  }

  it('holders_growing compares holder counts over the window', () => {
    const ctx = { ...base, holders: [[T0 - 600, 1000], [T0 + 1800, 1010], [T0 + 3500, 1030]] as [number, number][] }
    const [r] = runValidators(['holders_growing'], ctx)
    expect(r.verdict).toBe('held')
    expect(r.evidence).toContain('+3.0%')
    const [r2] = runValidators(['holders_growing'], { ...ctx, holders: [[T0 - 600, 1000], [T0 + 3500, 990]] })
    expect(r2.verdict).toBe('failed')
  })

  it('dip_buy checks the 24h move before entry', () => {
    const ctx = { ...base, context: [k(T0 - 86400 - 60, 2, 2, 2, 2), k(T0 - 60, 1, 1, 1, 1)] }
    expect(runValidators(['dip_buy'], ctx)[0].verdict).toBe('held')
    const up = { ...base, context: [k(T0 - 86400 - 60, 0.5, 0.5, 0.5, 0.5)] }
    const r = runValidators(['dip_buy'], up)[0]
    expect(r.verdict).toBe('failed')
    expect(r.evidence).toContain('+100.0%')
    expect(runValidators(['dip_buy'], base)[0].verdict).toBe('no_data')
  })

  it('early uses pool age at entry', () => {
    const fresh = { ...base, topPool: { address: 'p', createdAt: new Date((T0 - 3 * 3600) * 1000).toISOString(), reserveUsd: 1 } }
    expect(runValidators(['early'], fresh)[0].verdict).toBe('held')
    const old = { ...base, topPool: { address: 'p', createdAt: new Date((T0 - 9 * 86400) * 1000).toISOString(), reserveUsd: 1 } }
    expect(runValidators(['early'], old)[0].evidence).toContain('9.0 days')
  })

  it('liquidity_solid flags big removals', () => {
    const topPool = { address: 'p', createdAt: null, reserveUsd: 100_000 }
    const ok = { ...base, topPool, liquidity: { complete: true, events: [] } }
    expect(runValidators(['liquidity_solid'], ok)[0].verdict).toBe('held')
    const rug = { ...base, topPool, liquidity: { complete: true, events: [{ time: T0 + 100, kind: 'remove' as const, usd: 60_000, txHash: 'x' }] } }
    expect(runValidators(['liquidity_solid'], rug)[0].verdict).toBe('failed')
  })

  it('momentum compares volume before and after entry', () => {
    const before = Array.from({ length: 12 }, (_, i) => k(T0 - 3600 + i * 300, 1, 1, 1, 1, 100))
    const after = Array.from({ length: 12 }, (_, i) => k(T0 + i * 300, 1, 1, 1, 1, 30))
    const r = runValidators(['momentum'], { ...base, context: [...before, ...after] })[0]
    expect(r.verdict).toBe('failed')
    expect(r.evidence).toContain('-70.0%')
  })

  it('clean_token reads authorities and holder concentration', () => {
    const info = { mint_authority: 'no', freeze_authority: 'no', gt_score: 80, holders: { distribution_percentage: { top_10: '20' } } }
    expect(runValidators(['clean_token'], { ...base, info })[0].verdict).toBe('held')
    const bad = { ...info, mint_authority: 'yes' }
    const r = runValidators(['clean_token'], { ...base, info: bad })[0]
    expect(r.verdict).toBe('failed')
    expect(r.evidence).toContain('mint authority')
  })

  it('unverifiable reasons are labeled, unknown ids dropped', () => {
    const r = runValidators(['kol_call', 'nope'], base)
    expect(r).toHaveLength(1)
    expect(r[0].verdict).toBe('unverifiable')
  })
})

describe('report aggregation', () => {
  const SOL = 'So11111111111111111111111111111111111111112'
  const X = 'NV2RYH954cTJ3ckFUpvfqaQXU4ARqqDH3562nFSpump'
  const raw = (id: string, time: number, kind: 'buy' | 'sell', from: string, to: string, fromAmt: number, toAmt: number, usd: number, pFrom: number, pTo: number): RawTrade => ({
    id,
    attributes: {
      block_timestamp: new Date(time * 1000).toISOString(),
      tx_hash: id,
      kind,
      from_token_address: from,
      to_token_address: to,
      from_token_amount: String(fromAmt),
      to_token_amount: String(toAmt),
      price_from_in_usd: String(pFrom),
      price_to_in_usd: String(pTo),
      volume_in_usd: String(usd),
      pool_address: 'pool',
      pool_dex: 'raydium',
    },
  })

  it('maps swaps to position legs and ignores cash-to-cash', () => {
    expect(tradeLegs(raw('a', T0, 'buy', SOL, X, 1, 1000, 100, 100, 0.1))[0]).toMatchObject({ side: 'buy', mint: X, amount: 1000 })
    expect(tradeLegs(raw('b', T0, 'sell', X, SOL, 1000, 1, 100, 0.1, 100))[0]).toMatchObject({ side: 'sell', mint: X })
    expect(tradeLegs(raw('c', T0, 'buy', SOL, 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', 1, 100, 100, 100, 1))).toHaveLength(0)
  })

  it('computes realized pnl, hold time, left on table and pump chasing', () => {
    const legs = [
      raw('1', T0, 'buy', SOL, X, 1, 1000, 100, 100, 0.1),
      raw('2', T0 + 7200, 'sell', X, SOL, 1000, 1.5, 150, 0.15, 100),
    ].flatMap(tradeLegs)
    const [a] = aggregatePositions(legs)
    expect(positionStatus(a)).toBe('closed')
    expect(realizedPnl(a)).toBe(50)
    const candles = [k(T0 - 6 * 3600 - 10, 0.05, 0.05, 0.05, 0.05), k(T0 + 7200 + 3600, 0.15, 0.3, 0.15, 0.2)]
    expect(leftOnTable(a, candles)).toBe(100)
    expect(pumpBeforeEntry(a, candles)).toBe(100)
    const rep = computeReport({
      address: 'w',
      legs,
      tradeCount: 2,
      truncated: false,
      candles: new Map([[X, candles]]),
      meta: new Map(),
      lifetime: null,
      now: new Date(),
      windowDays: 30,
    })
    expect(rep.winRate).toMatchObject({ wins: 1, losses: 0, pct: 100 })
    expect(rep.positions[0].holdHours).toBe(2)
    expect(rep.pumpChasing.chasedCount).toBe(1)
  })
})

describe('canonical hashing', () => {
  it('sorts keys and drops undefined', () => {
    expect(canonicalize({ b: 1, a: [1, { d: undefined, c: 2 }] })).toBe('{"a":[1,{"c":2}],"b":1}')
  })
  it('produces a memo the regex accepts and can be read back', () => {
    const payload = canonicalThesisPayload({
      v: 1, id: 'x', owner: 'o', tradingAddress: null, mode: 'paper', mint: 'm', createdAt: 't',
      entry: { time: 't', priceUsd: 1, source: 'snapshot', txHash: null }, reasons: ['b', 'a'], conviction: 3,
      targetPct: 50, stopPct: 25, horizon: '1h', note: '', snapshot: null,
    })
    expect(payload).toContain('"reasons":["a","b"]')
    const memo = memoForHash(createHash('sha256').update(payload).digest('hex'))
    expect(MEMO_RE.test(memo)).toBe(true)
    expect(hashFromMemo(memo)).toHaveLength(64)
  })
})

describe('helpers', () => {
  it('picks a resolution under the candle cap', () => {
    expect(pickResolution(3600)).toMatchObject({ timeframe: 'minute', aggregate: 1 })
    expect(pickResolution(25 * 3600)).toMatchObject({ timeframe: 'minute', aggregate: 5 })
    expect(pickResolution(14 * 86400)).toMatchObject({ timeframe: 'hour', aggregate: 1 })
  })
  it('downsamples keeping endpoints', () => {
    const d = downsample([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 4)
    expect(d[0]).toBe(1)
    expect(d[d.length - 1]).toBe(10)
    expect(d).toHaveLength(4)
  })
})
