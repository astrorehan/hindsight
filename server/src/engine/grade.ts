// Grade a thesis: fetch the CoinGecko data its window needs, then run the pure path + validator logic.
import { HORIZON_SECONDS, type Grade, type GradeRequest } from '../../../shared/types'
import { REASON_BY_ID } from '../../../shared/reasons'
import {
  holdersHistory,
  isAddress,
  liquidityEvents,
  pickResolution,
  solBenchmarkCandles,
  tokenCandles,
  tokenInfo,
  tokenWithTopPool,
} from '../market'
import { buildOutcome, decideQuadrant, downsample, evaluatePath, pct, reasonScore } from './path'
import { runValidators, type ValidatorContext } from './validators'

export class GradeInputError extends Error {}

export function validateGradeRequest(body: any): GradeRequest {
  const e = (m: string) => {
    throw new GradeInputError(m)
  }
  if (!body || typeof body !== 'object') e('Body must be a JSON object')
  if (!isAddress(String(body.mint ?? ''))) e('mint must be a Solana address')
  if (!HORIZON_SECONDS[body.horizon as keyof typeof HORIZON_SECONDS]) e('horizon must be one of 15m, 1h, 4h, 24h, 7d')
  const entry = body.entry ?? {}
  const t = Date.parse(entry.time)
  if (!Number.isFinite(t)) e('entry.time must be an ISO timestamp')
  if (t > Date.now() + 5 * 60_000) e('entry.time is in the future')
  if (!(Number(entry.priceUsd) > 0)) e('entry.priceUsd must be > 0')
  const target = Number(body.targetPct)
  const stop = Number(body.stopPct)
  if (!(target > 0 && target <= 10_000)) e('targetPct must be in (0, 10000]')
  if (!(stop > 0 && stop < 100)) e('stopPct must be in (0, 100)')
  const reasons = Array.isArray(body.reasons) ? body.reasons.filter((r: unknown) => typeof r === 'string' && REASON_BY_ID[r as string]) : []
  return {
    mint: body.mint,
    mode: ['paper', 'trade', 'retro'].includes(body.mode) ? body.mode : 'paper',
    entry: { time: new Date(t).toISOString(), priceUsd: Number(entry.priceUsd), source: entry.source === 'trade' ? 'trade' : 'snapshot', txHash: entry.txHash ?? null },
    reasons: reasons.slice(0, 5),
    targetPct: target,
    stopPct: stop,
    horizon: body.horizon,
    snapshot: body.snapshot && typeof body.snapshot === 'object' && body.snapshot.mint === body.mint ? body.snapshot : null,
  }
}

export async function gradeThesis(req: GradeRequest, nowMs = Date.now()): Promise<Grade> {
  const now = Math.floor(nowMs / 1000)
  const entryTime = Math.floor(Date.parse(req.entry.time) / 1000)
  const horizonEnd = entryTime + HORIZON_SECONDS[req.horizon]
  const windowEnd = Math.min(horizonEnd, now - 30)
  const status: Grade['status'] = now >= horizonEnd + 120 ? 'final' : 'interim'
  const base = {
    gradedAt: new Date(nowMs).toISOString(),
    windowStart: new Date(entryTime * 1000).toISOString(),
    windowEnd: new Date(Math.max(windowEnd, entryTime) * 1000).toISOString(),
    targetPrice: req.entry.priceUsd * (1 + req.targetPct / 100),
    stopPrice: req.entry.priceUsd * (1 - req.stopPct / 100),
  }

  if (windowEnd - entryTime < 90) {
    return {
      ...base,
      status: 'insufficient_data',
      interval: '-',
      candles: 0,
      outcome: null,
      reasons: [],
      reasonScore: null,
      quadrant: null,
      series: [],
      message: 'Too early to grade. Give it a couple of minutes after sealing.',
    }
  }

  const span = windowEnd - entryTime
  const pathRes = pickResolution(span)
  const contextFrom = entryTime - Math.max(span, 24 * 3600)
  const contextRes = pickResolution(windowEnd - contextFrom)
  const needs = new Set(req.reasons)
  const needInfo = needs.has('clean_token')
  const needPool = needs.has('early') || needs.has('liquidity_solid')
  const holdersDays: '7' | '30' | 'max' = now - entryTime <= 6.5 * 86400 ? '7' : now - entryTime <= 29 * 86400 ? '30' : 'max'

  const [path, context, sol, info, tok] = await Promise.all([
    tokenCandles(req.mint, pathRes, entryTime, windowEnd),
    tokenCandles(req.mint, contextRes, contextFrom, windowEnd),
    solBenchmarkCandles(pathRes, entryTime, windowEnd).catch(() => []),
    needInfo ? tokenInfo(req.mint).catch(() => null) : Promise.resolve(null),
    needPool ? tokenWithTopPool(req.mint).catch(() => null) : Promise.resolve(null),
  ])

  const snapshotAtEntry =
    !!req.snapshot && Math.abs(Date.parse(req.snapshot.takenAt) / 1000 - entryTime) <= 15 * 60
  const poolForLiquidity = (snapshotAtEntry ? req.snapshot?.pool?.address : null) ?? tok?.topPool?.address ?? null
  const [holders, liquidity] = await Promise.all([
    needs.has('holders_growing') ? holdersHistory(req.mint, holdersDays).catch(() => null) : Promise.resolve(null),
    needs.has('liquidity_solid') && poolForLiquidity
      ? liquidityEvents(poolForLiquidity, entryTime).catch(() => null)
      : Promise.resolve(null),
  ])

  // The chart is "price since entry": start at the entry price, then each candle's close at the moment it closed.
  const series = downsample(
    [
      { t: entryTime, c: req.entry.priceUsd },
      ...path.map((k) => ({ t: Math.min(k.t + pathRes.seconds, windowEnd), c: k.c })).filter((p) => p.t > entryTime),
    ],
    160,
  )

  if (path.length === 0) {
    return {
      ...base,
      status: 'insufficient_data',
      interval: `${pathRes.timeframe}/${pathRes.aggregate}`,
      candles: 0,
      outcome: null,
      reasons: [],
      reasonScore: null,
      quadrant: null,
      series,
      message: 'No swaps for this token since your entry, so there is no price path to grade yet.',
    }
  }

  const result = evaluatePath(path, entryTime, req.entry.priceUsd, req.targetPct, req.stopPct)
  const benchmark = sol.length >= 2 ? pct(sol[sol.length - 1].c, sol[0].o || sol[0].c) : null
  const outcome = buildOutcome(result, req.entry.priceUsd, req.targetPct, req.stopPct, benchmark)

  const ctx: ValidatorContext = {
    entryTime,
    windowEnd,
    entryPrice: req.entry.priceUsd,
    snapshot: req.snapshot,
    snapshotAtEntry,
    context,
    info,
    topPool: tok?.topPool ? { address: tok.topPool.address, createdAt: tok.topPool.createdAt, reserveUsd: tok.topPool.reserveUsd } : null,
    holders,
    liquidity,
  }
  const reasons = runValidators(req.reasons, ctx)
  const score = reasonScore(reasons)

  return {
    ...base,
    status,
    interval: `${pathRes.timeframe}/${pathRes.aggregate}`,
    candles: result.candlesUsed,
    outcome,
    reasons,
    reasonScore: score,
    quadrant: decideQuadrant(score, outcome.profitable),
    series,
    message:
      status === 'interim'
        ? `Interim grade. The horizon ends ${new Date(horizonEnd * 1000).toISOString()}.`
        : null,
  }
}
