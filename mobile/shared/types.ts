// Shared data contracts between the Hindsight API (server/) and the mobile app (mobile/).
// Keep this file dependency-free: it is compiled by esbuild on the server and by Metro in the app.

export type Horizon = '15m' | '1h' | '4h' | '24h' | '7d'

export const HORIZON_SECONDS: Record<Horizon, number> = {
  '15m': 15 * 60,
  '1h': 3600,
  '4h': 4 * 3600,
  '24h': 24 * 3600,
  '7d': 7 * 24 * 3600,
}

export type ThesisMode = 'paper' | 'trade' | 'retro'

/** A token as shown in lists (trending, search, trade inbox). */
export interface TokenSummary {
  mint: string
  symbol: string
  name: string
  image: string | null
  priceUsd: number | null
  priceChange24hPct: number | null
  liquidityUsd: number | null
  volume24hUsd: number | null
  fdvUsd: number | null
  poolAddress: string | null
  poolCreatedAt: string | null
  dex: string | null
}

/** Market state of a token at the moment a thesis is written. Hashed into the seal. */
export interface Snapshot {
  v: 1
  takenAt: string
  mint: string
  symbol: string
  name: string
  image: string | null
  priceUsd: number | null
  fdvUsd: number | null
  marketCapUsd: number | null
  liquidityUsd: number | null
  volume24hUsd: number | null
  priceChangePct: { m5: number | null; h1: number | null; h6: number | null; h24: number | null }
  pool: { address: string; dex: string | null; createdAt: string | null; ageHours: number | null } | null
  txns1h: { buys: number; sells: number; buyers: number | null; sellers: number | null } | null
  holders: { count: number | null; top10Pct: number | null } | null
  gtScore: number | null
  mintAuthority: string | null
  freezeAuthority: string | null
  devHoldingPct: number | null
  categories: string[]
  trendingRank: number | null
}

/** A swap from the wallet trades endpoint, normalized to a position-side view. */
export interface WalletTrade {
  id: string
  txHash: string
  time: string
  side: 'buy' | 'sell'
  mint: string
  symbol: string | null
  name: string | null
  image: string | null
  amount: number | null
  priceUsd: number | null
  valueUsd: number | null
  poolAddress: string | null
  dex: string | null
}

export interface ThesisEntry {
  time: string
  priceUsd: number
  source: 'snapshot' | 'trade'
  txHash: string | null
}

/** Solana cluster a seal is written to. */
export type SealCluster = 'devnet' | 'mainnet'

export interface ThesisSeal {
  signature: string
  sealedAt: string
  memo: string
  method: 'transaction' | 'message'
  /** Missing on seals made before this field existed: those are on devnet. */
  cluster?: SealCluster
}

export interface Thesis {
  id: string
  v: 1
  owner: string
  tradingAddress: string | null
  mode: ThesisMode
  mint: string
  symbol: string
  name: string
  image: string | null
  createdAt: string
  entry: ThesisEntry
  reasons: string[]
  conviction: 1 | 2 | 3 | 4 | 5
  targetPct: number
  stopPct: number
  horizon: Horizon
  note: string
  snapshot: Snapshot | null
  hash: string
  seal: ThesisSeal | null
  grade: Grade | null
}

export type Verdict = 'held' | 'failed' | 'unverifiable' | 'no_data'

export interface ReasonCheck {
  id: string
  verdict: Verdict
  kind: 'premise' | 'follow_through' | 'none'
  evidence: string
}

export type Quadrant = 'skill' | 'luck' | 'bad_beat' | 'mistake' | 'unverified_win' | 'unverified_loss'

export interface GradeOutcome {
  entryPrice: number
  lastPrice: number
  horizonReturnPct: number
  planReturnPct: number
  mfePct: number
  maePct: number
  hit: 'target' | 'stop' | 'none'
  hitAt: string | null
  ambiguousCandle: boolean
  benchmark: { symbol: 'SOL'; returnPct: number | null }
  profitable: boolean
}

export interface Grade {
  status: 'final' | 'interim' | 'insufficient_data'
  gradedAt: string
  windowStart: string
  windowEnd: string
  interval: string
  candles: number
  outcome: GradeOutcome | null
  reasons: ReasonCheck[]
  reasonScore: number | null
  quadrant: Quadrant | null
  series: { t: number; c: number }[]
  targetPrice: number | null
  stopPrice: number | null
  message: string | null
}

export interface GradeRequest {
  mint: string
  mode: ThesisMode
  entry: ThesisEntry
  reasons: string[]
  targetPct: number
  stopPct: number
  horizon: Horizon
  snapshot: Snapshot | null
}

export interface ReportPosition {
  mint: string
  symbol: string | null
  name: string | null
  image: string | null
  buys: number
  sells: number
  buyUsd: number
  sellUsd: number
  realizedPnlUsd: number | null
  status: 'closed' | 'partial' | 'open' | 'sell_only'
  firstBuyAt: string | null
  lastSellAt: string | null
  holdHours: number | null
  leftOnTablePct: number | null
  pumpBeforeEntryPct: number | null
}

export interface Report {
  address: string
  generatedAt: string
  windowDays: number
  tradeCount: number
  tokenCount: number
  truncated: boolean
  lifetime: { realizedPnlUsd: number | null; unrealizedPnlUsd: number | null } | null
  winRate: { wins: number; losses: number; pct: number | null }
  disposition: { winnerMedianHoldHours: number | null; loserMedianHoldHours: number | null; ratio: number | null }
  soldTooEarly: { measured: number; medianLeftOnTablePct: number | null; doubledAfterSell: number }
  pumpChasing: {
    measured: number
    chasedCount: number
    chasedWinRatePct: number | null
    otherWinRatePct: number | null
  }
  positions: ReportPosition[]
  headlines: string[]
}

export interface SealPrepareResponse {
  transaction: string
  feePayer: string
  expiresAt: string
}

export interface SealSubmitResponse {
  signature: string
  slot: number | null
  explorerUrl: string
  cluster: SealCluster
}

export interface SealVerifyResponse {
  signature: string
  memo: string | null
  signers: string[]
  slot: number | null
  blockTime: string | null
  explorerUrl: string
  cluster: SealCluster
}

export interface ApiConfig {
  cluster: SealCluster
  feePayer: string
  demoWallet: string
  explorerBase: string
  attribution: { coingecko: string; geckoterminal: string }
}

export interface SeekerStatus {
  address: string
  sgt: boolean | null
  skrDomain: string | null
}
