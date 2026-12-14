// Market data access on top of the CoinGecko Pro API (GeckoTerminal onchain endpoints, network `solana`).
// Every function here maps raw JSON:API responses to the small shapes in shared/types.ts.
import type { Snapshot, TokenSummary, WalletTrade } from '../../shared/types'
import { cg, cgOrNull } from './cg'

export const NETWORK = 'solana'
export const SOL_MINT = 'So11111111111111111111111111111111111111112'

/** Tokens treated as cash: a swap between one of these and a token is a buy or sell of that token. */
export const QUOTE_MINTS = new Set([
  SOL_MINT,
  'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', // USDC
  'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB', // USDT
  'USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB', // USD1
  '2b1kV6DkPAnxd5ixfnxCpjxmKwqjjaYmCZfHsFu24GXo', // PYUSD
  '2u1tszSeqZ3qBWF3uNGPFc8TzMk2tdiwknnRMWGWjGWH', // USDG
])

const BASE58_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/
export function isAddress(s: string): boolean {
  return BASE58_RE.test(s)
}

export function num(x: unknown): number | null {
  if (x === null || x === undefined || x === '') return null
  const n = typeof x === 'number' ? x : Number(x)
  return Number.isFinite(n) ? n : null
}

function idToAddress(id: string | undefined | null): string | null {
  if (!id) return null
  const i = id.indexOf('_')
  return i >= 0 ? id.slice(i + 1) : id
}

const MIN = 60_000

// ---------------------------------------------------------------- pools & tokens

interface RawPool {
  id: string
  attributes: Record<string, any>
  relationships?: Record<string, { data?: { id: string } | null }>
}

function poolToSummary(p: RawPool, tokenById: Map<string, Record<string, any>>): TokenSummary | null {
  const a = p.attributes
  const baseId = p.relationships?.base_token?.data?.id
  const mint = idToAddress(baseId)
  if (!mint || QUOTE_MINTS.has(mint)) return null
  const t = baseId ? tokenById.get(baseId) : undefined
  const poolName: string = a.name ?? ''
  return {
    mint,
    symbol: t?.symbol ?? poolName.split('/')[0]?.trim() ?? '?',
    name: t?.name ?? poolName,
    image: t?.image_url && t.image_url !== 'missing.png' ? t.image_url : null,
    priceUsd: num(a.base_token_price_usd),
    priceChange24hPct: num(a.price_change_percentage?.h24),
    liquidityUsd: num(a.reserve_in_usd),
    volume24hUsd: num(a.volume_usd?.h24),
    fdvUsd: num(a.fdv_usd),
    poolAddress: a.address ?? idToAddress(p.id),
    poolCreatedAt: a.pool_created_at ?? null,
    dex: idToAddress(p.relationships?.dex?.data?.id) ?? null,
  }
}

function includedTokens(included: any[] | undefined): Map<string, Record<string, any>> {
  const m = new Map<string, Record<string, any>>()
  for (const x of included ?? []) if (x?.type === 'token') m.set(x.id, x.attributes)
  return m
}

export async function trendingTokens(): Promise<TokenSummary[]> {
  const res = await cg(`/onchain/networks/${NETWORK}/trending_pools`, { include: 'base_token', page: 1 }, 2 * MIN)
  const tokens = includedTokens(res.included)
  const out: TokenSummary[] = []
  const seen = new Set<string>()
  for (const p of res.data as RawPool[]) {
    const s = poolToSummary(p, tokens)
    if (s && !seen.has(s.mint)) {
      seen.add(s.mint)
      out.push(s)
    }
  }
  return out
}

/** Rank of a mint in the Solana trending pools list (1-based), or null. */
export async function trendingRank(mint: string): Promise<number | null> {
  const list = await trendingTokens()
  const i = list.findIndex((t) => t.mint === mint)
  return i >= 0 ? i + 1 : null
}

export async function searchTokens(query: string): Promise<TokenSummary[]> {
  const q = query.trim()
  if (!q) return []
  if (isAddress(q)) {
    const t = await tokenWithTopPool(q)
    return t ? [t.summary] : []
  }
  const res = await cg(`/onchain/search/pools`, { query: q, network: NETWORK, include: 'base_token' }, 5 * MIN)
  const tokens = includedTokens(res.included)
  const out: TokenSummary[] = []
  const seen = new Set<string>()
  for (const p of res.data as RawPool[]) {
    const s = poolToSummary(p, tokens)
    if (s && !seen.has(s.mint)) {
      seen.add(s.mint)
      out.push(s)
    }
  }
  return out.slice(0, 15)
}

export interface TopPool {
  address: string
  dex: string | null
  createdAt: string | null
  reserveUsd: number | null
  attributes: Record<string, any>
}

export async function tokenWithTopPool(
  mint: string,
): Promise<{ summary: TokenSummary; attributes: Record<string, any>; topPool: TopPool | null } | null> {
  const res = await cgOrNull(`/onchain/networks/${NETWORK}/tokens/${mint}`, { include: 'top_pools' }, MIN)
  if (!res?.data) return null
  const a = res.data.attributes
  const pools = (res.included ?? []).filter((x: any) => x.type === 'pool') as RawPool[]
  const topId = res.data.relationships?.top_pools?.data?.[0]?.id
  const top = pools.find((p) => p.id === topId) ?? pools[0]
  const topPool: TopPool | null = top
    ? {
        address: top.attributes.address ?? idToAddress(top.id)!,
        dex: idToAddress(top.relationships?.dex?.data?.id),
        createdAt: top.attributes.pool_created_at ?? null,
        reserveUsd: num(top.attributes.reserve_in_usd),
        attributes: top.attributes,
      }
    : null
  const summary: TokenSummary = {
    mint,
    symbol: a.symbol ?? '?',
    name: a.name ?? a.symbol ?? mint,
    image: a.image_url && a.image_url !== 'missing.png' ? a.image_url : null,
    priceUsd: num(a.price_usd),
    priceChange24hPct: num(topPool?.attributes.price_change_percentage?.h24),
    liquidityUsd: num(a.total_reserve_in_usd) ?? topPool?.reserveUsd ?? null,
    volume24hUsd: num(a.volume_usd?.h24),
    fdvUsd: num(a.fdv_usd),
    poolAddress: topPool?.address ?? null,
    poolCreatedAt: topPool?.createdAt ?? null,
    dex: topPool?.dex ?? null,
  }
  return { summary, attributes: a, topPool }
}

export async function tokenInfo(mint: string): Promise<Record<string, any> | null> {
  const res = await cgOrNull(`/onchain/networks/${NETWORK}/tokens/${mint}/info`, {}, 10 * MIN)
  return res?.data?.attributes ?? null
}

/** Symbol/name/image for many mints (chunked multi-token endpoint). */
export async function tokensMeta(
  mints: string[],
): Promise<Map<string, { symbol: string; name: string; image: string | null }>> {
  const out = new Map<string, { symbol: string; name: string; image: string | null }>()
  const unique = [...new Set(mints)].filter(isAddress)
  for (let i = 0; i < unique.length; i += 30) {
    const chunk = unique.slice(i, i + 30)
    const res = await cgOrNull(`/onchain/networks/${NETWORK}/tokens/multi/${chunk.join(',')}`, {}, 30 * MIN)
    for (const t of res?.data ?? []) {
      const a = t.attributes
      out.set(a.address, {
        symbol: a.symbol ?? '?',
        name: a.name ?? a.symbol ?? a.address,
        image: a.image_url && a.image_url !== 'missing.png' ? a.image_url : null,
      })
    }
  }
  return out
}

export async function buildSnapshot(mint: string, now = new Date()): Promise<Snapshot | null> {
  const [tok, info, rank] = await Promise.all([
    tokenWithTopPool(mint),
    tokenInfo(mint).catch(() => null),
    trendingRank(mint).catch(() => null),
  ])
  if (!tok) return null
  const p = tok.topPool?.attributes
  const created = tok.topPool?.createdAt ? Date.parse(tok.topPool.createdAt) : NaN
  const tx = p?.transactions?.h1
  const dist = info?.holders?.distribution_percentage
  return {
    v: 1,
    takenAt: now.toISOString(),
    mint,
    symbol: tok.summary.symbol,
    name: tok.summary.name,
    image: tok.summary.image ?? (info?.image_url && info.image_url !== 'missing.png' ? info.image_url : null),
    priceUsd: tok.summary.priceUsd,
    fdvUsd: tok.summary.fdvUsd,
    marketCapUsd: num(tok.attributes.market_cap_usd),
    liquidityUsd: tok.topPool?.reserveUsd ?? tok.summary.liquidityUsd,
    volume24hUsd: tok.summary.volume24hUsd,
    priceChangePct: {
      m5: num(p?.price_change_percentage?.m5),
      h1: num(p?.price_change_percentage?.h1),
      h6: num(p?.price_change_percentage?.h6),
      h24: num(p?.price_change_percentage?.h24),
    },
    pool: tok.topPool
      ? {
          address: tok.topPool.address,
          dex: tok.topPool.dex,
          createdAt: tok.topPool.createdAt,
          ageHours: Number.isFinite(created) ? round((now.getTime() - created) / 3_600_000, 2) : null,
        }
      : null,
    txns1h: tx ? { buys: tx.buys ?? 0, sells: tx.sells ?? 0, buyers: tx.buyers ?? null, sellers: tx.sellers ?? null } : null,
    holders: info?.holders ? { count: num(info.holders.count), top10Pct: num(dist?.top_10) } : null,
    gtScore: num(info?.gt_score) === null ? null : round(num(info?.gt_score)!, 1),
    mintAuthority: info?.mint_authority ?? null,
    freezeAuthority: info?.freeze_authority ?? null,
    devHoldingPct: num(info?.developer_holding_percentage),
    categories: Array.isArray(info?.categories) ? info.categories.slice(0, 6) : [],
    trendingRank: rank,
  }
}

function round(n: number, d: number): number {
  const f = 10 ** d
  return Math.round(n * f) / f
}

// ---------------------------------------------------------------- wallet

export interface RawTrade {
  id: string
  attributes: {
    block_timestamp: string
    tx_hash: string
    kind: 'buy' | 'sell'
    from_token_address: string
    to_token_address: string
    from_token_amount: string
    to_token_amount: string
    price_from_in_usd: string | null
    price_to_in_usd: string | null
    volume_in_usd: string | null
    pool_address: string | null
    pool_dex: string | null
    is_anomalous?: boolean
  }
}

/** Raw wallet trades in [fromSec, toSec], newest first. Window must be <= 30 days. */
export async function walletTrades(
  address: string,
  fromSec: number,
  toSec: number,
  maxPages = 3,
): Promise<{ trades: RawTrade[]; truncated: boolean }> {
  const trades: RawTrade[] = []
  let cursor: string | null = null
  let pages = 0
  // Round the window to the minute so repeated calls hit the cache.
  const from = new Date(Math.floor(fromSec / 60) * 60_000).toISOString().slice(0, 16)
  const to = new Date(Math.floor(toSec / 60) * 60_000).toISOString().slice(0, 16)
  do {
    const res: any = await cg(
      `/onchain/networks/${NETWORK}/wallets/${address}/trades`,
      { from, to, per_page: 300, cursor: cursor ?? undefined },
      MIN,
    )
    trades.push(...(res.data ?? []))
    cursor = res.meta?.next_cursor ?? null
    pages++
  } while (cursor && pages < maxPages)
  return { trades, truncated: Boolean(cursor) }
}

/** Map a raw swap to position-side legs: buying token X with SOL/USDC is a "buy X", and so on. */
export function tradeLegs(t: RawTrade): Omit<WalletTrade, 'symbol' | 'name' | 'image'>[] {
  const a = t.attributes
  const fromQ = QUOTE_MINTS.has(a.from_token_address)
  const toQ = QUOTE_MINTS.has(a.to_token_address)
  const legs: Omit<WalletTrade, 'symbol' | 'name' | 'image'>[] = []
  const base = {
    txHash: a.tx_hash,
    time: a.block_timestamp,
    poolAddress: a.pool_address ?? null,
    dex: a.pool_dex ?? null,
    valueUsd: num(a.volume_in_usd),
  }
  if (fromQ && toQ) return legs
  if (!toQ) {
    legs.push({
      ...base,
      id: `${t.id}:buy`,
      side: 'buy',
      mint: a.to_token_address,
      amount: num(a.to_token_amount),
      priceUsd: num(a.price_to_in_usd),
    })
  }
  if (!fromQ) {
    legs.push({
      ...base,
      id: `${t.id}:sell`,
      side: 'sell',
      mint: a.from_token_address,
      amount: num(a.from_token_amount),
      priceUsd: num(a.price_from_in_usd),
    })
  }
  return legs
}

/**
 * Turn raw trades into position legs, collapsing multi-hop routes: all swaps in one transaction are
 * netted per token, so a SOL -> ANT -> CALYPSO route becomes a single "buy CALYPSO" and split routes
 * across two pools become one leg.
 */
export function legsFromTrades(trades: RawTrade[]): Omit<WalletTrade, 'symbol' | 'name' | 'image'>[] {
  const byTx = new Map<string, RawTrade[]>()
  for (const t of trades) {
    if (t.attributes.is_anomalous) continue
    const k = t.attributes.tx_hash
    const g = byTx.get(k)
    if (g) g.push(t)
    else byTx.set(k, [t])
  }
  const out: Omit<WalletTrade, 'symbol' | 'name' | 'image'>[] = []
  for (const [tx, group] of byTx) {
    if (group.length === 1) {
      out.push(...tradeLegs(group[0]))
      continue
    }
    const flows = new Map<string, { net: number; gross: number; price: number | null; pool: string | null; dex: string | null }>()
    const touch = (mint: string, delta: number, price: number | null, pool: string | null, dex: string | null) => {
      const f = flows.get(mint) ?? { net: 0, gross: 0, price: null, pool: null, dex: null }
      f.net += delta
      f.gross += Math.abs(delta)
      if (price !== null) f.price = price
      if (pool && !f.pool) {
        f.pool = pool
        f.dex = dex
      }
      flows.set(mint, f)
    }
    for (const t of group) {
      const a = t.attributes
      touch(a.from_token_address, -(num(a.from_token_amount) ?? 0), num(a.price_from_in_usd), a.pool_address, a.pool_dex)
      touch(a.to_token_address, num(a.to_token_amount) ?? 0, num(a.price_to_in_usd), a.pool_address, a.pool_dex)
    }
    const time = group[0].attributes.block_timestamp
    for (const [mint, f] of flows) {
      if (QUOTE_MINTS.has(mint) || f.gross === 0 || Math.abs(f.net) < 0.02 * f.gross) continue
      const amount = Math.abs(f.net)
      out.push({
        id: `${tx}:${mint}`,
        txHash: tx,
        time,
        side: f.net > 0 ? 'buy' : 'sell',
        mint,
        amount,
        priceUsd: f.price,
        valueUsd: f.price !== null ? amount * f.price : null,
        poolAddress: f.pool,
        dex: f.dex,
      })
    }
  }
  return out.sort((a, b) => Date.parse(b.time) - Date.parse(a.time))
}

export async function normalizedTrades(address: string, days: number): Promise<{ trades: WalletTrade[]; truncated: boolean }> {
  const now = Math.floor(Date.now() / 1000)
  const { trades, truncated } = await walletTrades(address, now - days * 86400, now, days > 7 ? 3 : 1)
  const legs = legsFromTrades(trades)
  const meta = await tokensMeta(legs.map((l) => l.mint).slice(0, 120))
  return {
    truncated,
    trades: legs.map((l) => ({
      ...l,
      symbol: meta.get(l.mint)?.symbol ?? null,
      name: meta.get(l.mint)?.name ?? null,
      image: meta.get(l.mint)?.image ?? null,
    })),
  }
}

export async function walletPnlTotals(
  address: string,
): Promise<{ realizedPnlUsd: number | null; unrealizedPnlUsd: number | null } | null> {
  const res = await cgOrNull(`/onchain/wallets/${address}/pnl`, { networks: NETWORK, per_page: 1 }, 5 * MIN)
  const a = res?.data?.attributes
  if (!a) return null
  return { realizedPnlUsd: num(a.total_realized_pnl_usd), unrealizedPnlUsd: num(a.total_unrealized_pnl_usd) }
}

// ---------------------------------------------------------------- candles, holders, liquidity

export interface Candle {
  t: number
  o: number
  h: number
  l: number
  c: number
  v: number
}

export interface Resolution {
  timeframe: 'minute' | 'hour' | 'day'
  aggregate: number
  seconds: number
}

const RESOLUTIONS: Resolution[] = [
  { timeframe: 'minute', aggregate: 1, seconds: 60 },
  { timeframe: 'minute', aggregate: 5, seconds: 300 },
  { timeframe: 'minute', aggregate: 15, seconds: 900 },
  { timeframe: 'hour', aggregate: 1, seconds: 3600 },
  { timeframe: 'hour', aggregate: 4, seconds: 14400 },
  { timeframe: 'hour', aggregate: 12, seconds: 43200 },
  { timeframe: 'day', aggregate: 1, seconds: 86400 },
]

/** Finest resolution that covers `spanSec` in at most `maxCandles` candles. */
export function pickResolution(spanSec: number, maxCandles = 900): Resolution {
  return RESOLUTIONS.find((r) => spanSec / r.seconds <= maxCandles) ?? RESOLUTIONS[RESOLUTIONS.length - 1]
}

async function ohlcv(path: string, extra: Record<string, string>, res: Resolution, fromSec: number, toSec: number): Promise<Candle[]> {
  const limit = Math.min(1000, Math.ceil((toSec - fromSec) / res.seconds) + 2)
  const before = Math.floor(toSec / res.seconds) * res.seconds + res.seconds - 1
  const settled = toSec < Date.now() / 1000 - 2 * 3600
  const json = await cgOrNull(
    path,
    { aggregate: res.aggregate, before_timestamp: before, limit, currency: 'usd', ...extra },
    settled ? 6 * 60 * MIN : MIN,
  )
  const list: number[][] = json?.data?.attributes?.ohlcv_list ?? []
  return list
    .map(([t, o, h, l, c, v]) => ({ t, o, h, l, c, v }))
    .filter((k) => k.t + res.seconds > fromSec && k.t <= toSec && k.c > 0)
    .sort((a, b) => a.t - b.t)
}

/** Token candles in USD. CoinGecko takes them from the token's most liquid pool. */
export function tokenCandles(mint: string, res: Resolution, fromSec: number, toSec: number): Promise<Candle[]> {
  return ohlcv(`/onchain/networks/${NETWORK}/tokens/${mint}/ohlcv/${res.timeframe}`, {}, res, fromSec, toSec)
}

/** Candles of one pool, priced in USD for `token` (base, quote or a token address). */
export function poolCandles(pool: string, token: string, res: Resolution, fromSec: number, toSec: number): Promise<Candle[]> {
  return ohlcv(`/onchain/networks/${NETWORK}/pools/${pool}/ohlcv/${res.timeframe}`, { token }, res, fromSec, toSec)
}

const USDC_MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'
/** Orca SOL/USDC: the busiest SOL/USDC pool when this was written. Used only if the lookup below fails. */
export const SOL_USDC_FALLBACK_POOL = 'Czfq3xZZDmsdGdUyrNLtRhGc47cXcZtLG4crryfu44zE'

/**
 * The pool the SOL benchmark is read from: the SOL/USDC pool with the most 24h volume.
 * Token OHLCV can't be used for wrapped SOL: its "most liquid pool" is ranked by reported reserve,
 * and pools with a fake multi-billion reserve and almost no trades currently top that list.
 */
export async function solUsdcPool(): Promise<string> {
  const json = await cgOrNull(`/onchain/networks/${NETWORK}/tokens/${SOL_MINT}/pools`, { sort: 'h24_volume_usd_desc', page: 1 }, 6 * 60 * MIN)
  const sol = `${NETWORK}_${SOL_MINT}`
  const usdc = `${NETWORK}_${USDC_MINT}`
  const pools: any[] = json?.data ?? []
  const hit = pools.find((p) => {
    const b = p?.relationships?.base_token?.data?.id
    const q = p?.relationships?.quote_token?.data?.id
    return (b === sol && q === usdc) || (b === usdc && q === sol)
  })
  const address = hit?.attributes?.address
  return typeof address === 'string' && isAddress(address) ? address : SOL_USDC_FALLBACK_POOL
}

/** SOL price candles in USD for the benchmark ("what if you had just held SOL?"). */
export async function solBenchmarkCandles(res: Resolution, fromSec: number, toSec: number): Promise<Candle[]> {
  const pool = await solUsdcPool().catch(() => SOL_USDC_FALLBACK_POOL)
  return poolCandles(pool, SOL_MINT, res, fromSec, toSec)
}

/** Holder count history as [unixSeconds, count] ascending. */
export async function holdersHistory(mint: string, days: '7' | '30' | 'max'): Promise<[number, number][] | null> {
  const json = await cgOrNull(`/onchain/networks/${NETWORK}/tokens/${mint}/holders_chart`, { days }, 10 * MIN)
  const list: [string, number][] | undefined = json?.data?.attributes?.token_holders_list
  if (!list?.length) return null
  return list
    .map(([ts, n]) => [Math.floor(Date.parse(ts) / 1000), Number(n)] as [number, number])
    .filter(([t, n]) => Number.isFinite(t) && Number.isFinite(n))
    .sort((a, b) => a[0] - b[0])
}

export interface LiquidityEvent {
  time: number
  kind: 'add' | 'remove'
  usd: number
  txHash: string
}

/** Liquidity events of a pool since `sinceSec` (newest first, paginated, capped). */
export async function liquidityEvents(pool: string, sinceSec: number, maxPages = 4): Promise<{ events: LiquidityEvent[]; complete: boolean }> {
  const events: LiquidityEvent[] = []
  let cursor: string | null = null
  let pages = 0
  let reachedSince = false
  do {
    const json: any = await cgOrNull(
      `/onchain/networks/${NETWORK}/pools/${pool}/liquidity_events`,
      { per_page: 50, cursor: cursor ?? undefined },
      2 * MIN,
    )
    if (!json) break
    for (const e of json.data ?? []) {
      const a = e.attributes
      const time = Math.floor(Date.parse(a.block_timestamp) / 1000)
      if (time < sinceSec) {
        reachedSince = true
        continue
      }
      events.push({ time, kind: a.kind === 'remove' ? 'remove' : 'add', usd: num(a.volume_in_usd) ?? 0, txHash: a.tx_hash })
    }
    cursor = json.meta?.next_cursor ?? null
    pages++
  } while (cursor && !reachedSince && pages < maxPages)
  return { events, complete: reachedSince || !cursor }
}
