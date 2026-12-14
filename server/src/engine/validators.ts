// Reason validators: one function per reason chip. Each looks at CoinGecko data around the entry
// and answers "did the reason you wrote down hold?" independently of whether the trade made money.
import type { ReasonCheck, Snapshot } from '../../../shared/types'
import { REASON_BY_ID } from '../../../shared/reasons'
import type { Candle, LiquidityEvent } from '../market'
import { closeAtOrBefore, round2 } from './path'

export interface ValidatorContext {
  entryTime: number
  windowEnd: number
  entryPrice: number
  /** Snapshot sealed with the thesis; only trusted for premises if taken close to the entry. */
  snapshot: Snapshot | null
  snapshotAtEntry: boolean
  /** Candles covering [entry - max(span, 24h), windowEnd]. */
  context: Candle[]
  /** Current token info (authorities, holders distribution, GT score). */
  info: Record<string, any> | null
  /** Current top pool. */
  topPool: { address: string; createdAt: string | null; reserveUsd: number | null } | null
  holders: [number, number][] | null
  liquidity: { events: LiquidityEvent[]; complete: boolean } | null
}

type Validator = (ctx: ValidatorContext) => Omit<ReasonCheck, 'id' | 'kind'>

const fmtUsd = (n: number) =>
  n >= 1e6 ? `$${(n / 1e6).toFixed(2)}M` : n >= 1e3 ? `$${(n / 1e3).toFixed(1)}k` : `$${n.toFixed(n < 10 ? 2 : 0)}`
const fmtPct = (n: number) => `${n >= 0 ? '+' : ''}${n.toFixed(1)}%`
const fmtInt = (n: number) => Math.round(n).toLocaleString('en-US')
const fmtAge = (h: number) => (h < 48 ? `${h.toFixed(1)}h` : `${(h / 24).toFixed(1)} days`)

function pointAtOrBefore(series: [number, number][], t: number): [number, number] | null {
  let best: [number, number] | null = null
  for (const p of series) {
    if (p[0] <= t) best = p
    else break
  }
  return best
}

const holdersGrowing: Validator = (ctx) => {
  const h = ctx.holders
  if (!h || h.length < 2) return { verdict: 'no_data', evidence: 'No holder history for this token on GeckoTerminal.' }
  const start = pointAtOrBefore(h, ctx.entryTime) ?? h[0]
  const end = pointAtOrBefore(h, ctx.windowEnd)
  if (!end || Math.abs(start[0] - ctx.entryTime) > 3 * 3600)
    return { verdict: 'no_data', evidence: 'Holder history does not cover your entry time.' }
  if (end[0] - start[0] < 10 * 60) return { verdict: 'no_data', evidence: 'Not enough holder history since your entry yet.' }
  const delta = ((end[1] - start[1]) / start[1]) * 100
  const line = `Holders ${fmtInt(start[1])} → ${fmtInt(end[1])} (${fmtPct(delta)}) during the horizon.`
  return delta >= 0.5 ? { verdict: 'held', evidence: line } : { verdict: 'failed', evidence: line }
}

const liquiditySolid: Validator = (ctx) => {
  const base = (ctx.snapshotAtEntry ? ctx.snapshot?.liquidityUsd : null) ?? ctx.topPool?.reserveUsd ?? null
  if (!ctx.liquidity || !base) return { verdict: 'no_data', evidence: 'No liquidity data for the top pool.' }
  const inWindow = ctx.liquidity.events.filter((e) => e.time >= ctx.entryTime && e.time <= ctx.windowEnd)
  const removed = inWindow.filter((e) => e.kind === 'remove').reduce((s, e) => s + e.usd, 0)
  const added = inWindow.filter((e) => e.kind === 'add').reduce((s, e) => s + e.usd, 0)
  const biggest = inWindow.filter((e) => e.kind === 'remove').reduce((m, e) => Math.max(m, e.usd), 0)
  const net = removed - added
  if (removed === 0) {
    return { verdict: 'held', evidence: `No liquidity was pulled from the top pool (${fmtUsd(base)} at entry).` }
  }
  const netPct = (net / base) * 100
  const line = `${fmtUsd(removed)} removed, ${fmtUsd(added)} added vs ${fmtUsd(base)} liquidity at entry (net ${fmtPct(-netPct)}).`
  const ok = net < 0.2 * base && biggest < 0.1 * base
  return { verdict: ok ? 'held' : 'failed', evidence: line }
}

const momentum: Validator = (ctx) => {
  const span = ctx.windowEnd - ctx.entryTime
  if (span < 300) return { verdict: 'no_data', evidence: 'Too early to compare volume.' }
  const after = ctx.context.filter((k) => k.t >= ctx.entryTime && k.t < ctx.windowEnd)
  const before = ctx.context.filter((k) => k.t >= ctx.entryTime - span && k.t < ctx.entryTime)
  const volAfter = after.reduce((s, k) => s + k.v, 0)
  const volBefore = before.reduce((s, k) => s + k.v, 0)
  if (before.length < 2 || volBefore <= 0)
    return { verdict: 'no_data', evidence: 'No trading before your entry to compare with.' }
  const perHour = (v: number) => (v / span) * 3600
  const ratio = volAfter / volBefore
  const line = `Volume after entry ${fmtUsd(perHour(volAfter))}/h vs ${fmtUsd(perHour(volBefore))}/h before (${fmtPct((ratio - 1) * 100)}).`
  return { verdict: ratio >= 0.8 ? 'held' : 'failed', evidence: line }
}

const cleanToken: Validator = (ctx) => {
  const useSnap = ctx.snapshotAtEntry && ctx.snapshot
  const mintAuth = useSnap ? ctx.snapshot!.mintAuthority : ctx.info?.mint_authority ?? null
  const freezeAuth = useSnap ? ctx.snapshot!.freezeAuthority : ctx.info?.freeze_authority ?? null
  const top10 = useSnap
    ? ctx.snapshot!.holders?.top10Pct ?? null
    : Number(ctx.info?.holders?.distribution_percentage?.top_10 ?? NaN)
  const score = useSnap ? ctx.snapshot!.gtScore : Number(ctx.info?.gt_score ?? NaN)
  const has = (x: unknown) => x !== null && x !== undefined && !(typeof x === 'number' && Number.isNaN(x))
  if (!has(mintAuth) && !has(freezeAuth) && !has(top10) && !has(score))
    return { verdict: 'no_data', evidence: 'GeckoTerminal has no security info for this token.' }
  const flags: string[] = []
  if (mintAuth === 'yes') flags.push('mint authority still enabled')
  if (freezeAuth === 'yes') flags.push('freeze authority enabled')
  if (has(top10) && (top10 as number) > 50) flags.push(`top 10 holders own ${(top10 as number).toFixed(0)}%`)
  if (has(score) && (score as number) < 50) flags.push(`GeckoTerminal score ${(score as number).toFixed(0)}/100`)
  const source = useSnap ? '' : ' (current data)'
  if (flags.length) return { verdict: 'failed', evidence: `Red flags you bought into: ${flags.join(', ')}${source}.` }
  const parts = [
    mintAuth === 'no' && freezeAuth === 'no' ? 'mint & freeze revoked' : null,
    has(top10) ? `top 10 hold ${(top10 as number).toFixed(0)}%` : null,
    has(score) ? `GT score ${(score as number).toFixed(0)}` : null,
  ].filter(Boolean)
  return { verdict: 'held', evidence: `Clean at entry: ${parts.join(', ')}${source}.` }
}

const dipBuy: Validator = (ctx) => {
  const prior = closeAtOrBefore(ctx.context, ctx.entryTime - 24 * 3600)
  if (prior === null) return { verdict: 'no_data', evidence: 'No price history 24h before your entry (token too new).' }
  const change = ((ctx.entryPrice - prior) / prior) * 100
  if (change <= -15) return { verdict: 'held', evidence: `Price was ${fmtPct(change)} in the 24h before entry, a real dip.` }
  return { verdict: 'failed', evidence: `Price was ${fmtPct(change)} in the 24h before entry, that's not a dip.` }
}

const early: Validator = (ctx) => {
  const createdAt = (ctx.snapshotAtEntry ? ctx.snapshot?.pool?.createdAt : null) ?? ctx.topPool?.createdAt ?? null
  const created = createdAt ? Date.parse(createdAt) / 1000 : NaN
  if (!Number.isFinite(created)) return { verdict: 'no_data', evidence: 'Pool creation time unknown.' }
  const ageH = (ctx.entryTime - created) / 3600
  if (ageH < 0) return { verdict: 'no_data', evidence: 'The current top pool was created after your entry.' }
  if (ageH < 24) return { verdict: 'held', evidence: `Top pool was ${fmtAge(ageH)} old at entry.` }
  return { verdict: 'failed', evidence: `Top pool was ${fmtAge(ageH)} old at entry, that's not early.` }
}

const trending: Validator = (ctx) => {
  if (!ctx.snapshotAtEntry || !ctx.snapshot)
    return { verdict: 'no_data', evidence: 'Trending status is only captured when a thesis is sealed at entry.' }
  const r = ctx.snapshot.trendingRank
  return r
    ? { verdict: 'held', evidence: `Ranked #${r} in Solana trending pools when you sealed.` }
    : { verdict: 'failed', evidence: 'Not in the Solana trending pools list when you sealed.' }
}

const unverifiable: Validator = () => ({
  verdict: 'unverifiable',
  evidence: 'Market data cannot check this one, so it is graded on outcome only.',
})

const VALIDATORS: Record<string, Validator> = {
  holders_growing: holdersGrowing,
  liquidity_solid: liquiditySolid,
  momentum,
  clean_token: cleanToken,
  dip_buy: dipBuy,
  early,
  trending,
  kol_call: unverifiable,
  gut_feeling: unverifiable,
}

export function runValidators(reasonIds: string[], ctx: ValidatorContext): ReasonCheck[] {
  return reasonIds
    .filter((id) => REASON_BY_ID[id])
    .map((id) => {
      const v = VALIDATORS[id] ?? unverifiable
      try {
        const r = v(ctx)
        return { id, kind: REASON_BY_ID[id].kind, ...r }
      } catch (e) {
        return { id, kind: REASON_BY_ID[id].kind, verdict: 'no_data' as const, evidence: 'Could not evaluate this reason.' }
      }
    })
}

export const _internals = { fmtUsd, fmtPct, round2 }
