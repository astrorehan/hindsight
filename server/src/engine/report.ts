// The 30-day "first report": behavioral patterns computed from a wallet's real trades.
// Pure aggregation lives in computeReport(); buildReport() fetches the data.
import type { Report, ReportPosition, WalletTrade } from '../../../shared/types'
import {
  type Candle,
  pickResolution,
  tokenCandles,
  tokensMeta,
  legsFromTrades,
  walletPnlTotals,
  walletTrades,
} from '../market'
import { closeAtOrBefore, median, round2 } from './path'

type Leg = Omit<WalletTrade, 'symbol' | 'name' | 'image'>

interface Acc {
  mint: string
  buys: number
  sells: number
  buyUsd: number
  sellUsd: number
  boughtAmt: number
  soldAmt: number
  firstBuy: number | null
  lastSell: number | null
  firstBuyPrice: number | null
}

export function aggregatePositions(legs: Leg[]): Acc[] {
  const by = new Map<string, Acc>()
  const sorted = [...legs].sort((a, b) => Date.parse(a.time) - Date.parse(b.time))
  for (const l of sorted) {
    let a = by.get(l.mint)
    if (!a) {
      a = { mint: l.mint, buys: 0, sells: 0, buyUsd: 0, sellUsd: 0, boughtAmt: 0, soldAmt: 0, firstBuy: null, lastSell: null, firstBuyPrice: null }
      by.set(l.mint, a)
    }
    const t = Math.floor(Date.parse(l.time) / 1000)
    const usd = l.valueUsd ?? (l.amount && l.priceUsd ? l.amount * l.priceUsd : 0)
    if (l.side === 'buy') {
      a.buys++
      a.buyUsd += usd
      a.boughtAmt += l.amount ?? 0
      if (a.firstBuy === null) {
        a.firstBuy = t
        a.firstBuyPrice = l.priceUsd
      }
    } else {
      a.sells++
      a.sellUsd += usd
      a.soldAmt += l.amount ?? 0
      a.lastSell = t
    }
  }
  return [...by.values()]
}

export function positionStatus(a: Acc): ReportPosition['status'] {
  if (a.boughtAmt <= 0) return 'sell_only'
  if (a.soldAmt <= 0) return 'open'
  // Sold far more than was bought inside the window: most of the bag predates the window.
  if (a.soldAmt > 1.25 * a.boughtAmt) return 'sell_only'
  return a.soldAmt >= 0.95 * a.boughtAmt ? 'closed' : 'partial'
}

export function realizedPnl(a: Acc): number | null {
  if (a.boughtAmt <= 0 || a.soldAmt <= 0) return null
  const avgBuy = a.buyUsd / a.boughtAmt
  const soldPart = Math.min(a.soldAmt, a.boughtAmt)
  const proceeds = a.sellUsd * (soldPart / a.soldAmt)
  return round2(proceeds - avgBuy * soldPart)
}

/** Highest high in the 24h after the last sell vs the average sell price. */
export function leftOnTable(a: Acc, candles: Candle[] | undefined): number | null {
  if (!candles?.length || a.lastSell === null || a.soldAmt <= 0 || a.sellUsd <= 0) return null
  const avgSell = a.sellUsd / a.soldAmt
  const after = candles.filter((k) => k.t >= a.lastSell! && k.t <= a.lastSell! + 24 * 3600)
  if (!after.length) return null
  const peak = Math.max(...after.map((k) => k.h))
  return round2(((peak - avgSell) / avgSell) * 100)
}

/** Price change over the 6h before the first buy. */
export function pumpBeforeEntry(a: Acc, candles: Candle[] | undefined): number | null {
  if (!candles?.length || a.firstBuy === null || !a.firstBuyPrice) return null
  const prior = closeAtOrBefore(candles, a.firstBuy - 6 * 3600)
  if (!prior) return null
  return round2(((a.firstBuyPrice - prior) / prior) * 100)
}

export function computeReport(input: {
  address: string
  legs: Leg[]
  tradeCount: number
  truncated: boolean
  candles: Map<string, Candle[]>
  meta: Map<string, { symbol: string; name: string; image: string | null }>
  lifetime: Report['lifetime']
  now: Date
  windowDays: number
}): Report {
  const accs = aggregatePositions(input.legs)
  const positions: ReportPosition[] = accs.map((a) => {
    const c = input.candles.get(a.mint)
    const hold = a.firstBuy !== null && a.lastSell !== null && a.lastSell > a.firstBuy ? (a.lastSell - a.firstBuy) / 3600 : null
    return {
      mint: a.mint,
      symbol: input.meta.get(a.mint)?.symbol ?? null,
      name: input.meta.get(a.mint)?.name ?? null,
      image: input.meta.get(a.mint)?.image ?? null,
      buys: a.buys,
      sells: a.sells,
      buyUsd: round2(a.buyUsd),
      sellUsd: round2(a.sellUsd),
      realizedPnlUsd: realizedPnl(a),
      status: positionStatus(a),
      firstBuyAt: a.firstBuy ? new Date(a.firstBuy * 1000).toISOString() : null,
      lastSellAt: a.lastSell ? new Date(a.lastSell * 1000).toISOString() : null,
      holdHours: hold === null ? null : round2(hold),
      leftOnTablePct: leftOnTable(a, c),
      pumpBeforeEntryPct: pumpBeforeEntry(a, c),
    }
  })

  const realized = positions.filter((p) => p.realizedPnlUsd !== null && (p.status === 'closed' || p.status === 'partial'))
  const wins = realized.filter((p) => p.realizedPnlUsd! > 0)
  const losses = realized.filter((p) => p.realizedPnlUsd! <= 0)
  const winPct = realized.length ? round2((wins.length / realized.length) * 100) : null

  const closed = positions.filter((p) => p.status === 'closed' && p.holdHours !== null && p.realizedPnlUsd !== null)
  const winHold = median(closed.filter((p) => p.realizedPnlUsd! > 0).map((p) => p.holdHours!))
  const loseHold = median(closed.filter((p) => p.realizedPnlUsd! <= 0).map((p) => p.holdHours!))
  const ratio = winHold && loseHold && winHold > 0 ? round2(loseHold / winHold) : null

  const lot = positions.filter((p) => p.leftOnTablePct !== null)
  const medLot = median(lot.map((p) => p.leftOnTablePct!))
  const doubled = lot.filter((p) => p.leftOnTablePct! >= 100).length

  const pumpMeasured = positions.filter((p) => p.pumpBeforeEntryPct !== null)
  const chased = pumpMeasured.filter((p) => p.pumpBeforeEntryPct! >= 30)
  const winRateOf = (ps: ReportPosition[]) => {
    const r = ps.filter((p) => p.realizedPnlUsd !== null)
    return r.length ? round2((r.filter((p) => p.realizedPnlUsd! > 0).length / r.length) * 100) : null
  }
  const notChased = pumpMeasured.filter((p) => p.pumpBeforeEntryPct! < 30)

  const report: Report = {
    address: input.address,
    generatedAt: input.now.toISOString(),
    windowDays: input.windowDays,
    tradeCount: input.tradeCount,
    tokenCount: positions.length,
    truncated: input.truncated,
    lifetime: input.lifetime,
    winRate: { wins: wins.length, losses: losses.length, pct: winPct },
    disposition: {
      winnerMedianHoldHours: winHold === null ? null : round2(winHold),
      loserMedianHoldHours: loseHold === null ? null : round2(loseHold),
      ratio,
    },
    soldTooEarly: { measured: lot.length, medianLeftOnTablePct: medLot === null ? null : round2(medLot), doubledAfterSell: doubled },
    pumpChasing: {
      measured: pumpMeasured.length,
      chasedCount: chased.length,
      chasedWinRatePct: winRateOf(chased),
      otherWinRatePct: winRateOf(notChased),
    },
    positions: positions.sort((a, b) => b.buyUsd + b.sellUsd - (a.buyUsd + a.sellUsd)),
    headlines: [],
  }
  report.headlines = headlines(report)
  return report
}

export function headlines(r: Report): string[] {
  const out: string[] = []
  if (r.winRate.pct !== null && r.winRate.wins + r.winRate.losses >= 3) {
    out.push(`You made money on ${r.winRate.pct.toFixed(0)}% of the tokens you sold (${r.winRate.wins} of ${r.winRate.wins + r.winRate.losses}).`)
  }
  const d = r.disposition
  if (d.ratio !== null && d.winnerMedianHoldHours !== null && d.loserMedianHoldHours !== null) {
    if (d.ratio >= 1.3) out.push(`You hold losers ${d.ratio.toFixed(1)}x longer than winners (${fmtH(d.loserMedianHoldHours)} vs ${fmtH(d.winnerMedianHoldHours)}).`)
    else if (d.ratio <= 0.77) out.push(`You cut losers faster than winners (${fmtH(d.loserMedianHoldHours)} vs ${fmtH(d.winnerMedianHoldHours)}). That's discipline.`)
    else out.push(`You hold winners and losers about equally long (~${fmtH(d.winnerMedianHoldHours)}).`)
  }
  const s = r.soldTooEarly
  if (s.medianLeftOnTablePct !== null && s.measured >= 3) {
    const doubled = s.doubledAfterSell ? `; ${s.doubledAfterSell} of them doubled` : ''
    if (s.medianLeftOnTablePct >= 20)
      out.push(`After you sold, tokens ran another +${s.medianLeftOnTablePct.toFixed(0)}% (median) within 24h${doubled}.`)
    else if (s.medianLeftOnTablePct >= 10)
      out.push(`After you sold, tokens ran a modest +${s.medianLeftOnTablePct.toFixed(0)}% (median) within 24h${doubled}.`)
    else out.push(`Your exits were well timed: the median run-up after selling was only +${Math.max(0, s.medianLeftOnTablePct).toFixed(0)}%.`)
  }
  const p = r.pumpChasing
  if (p.measured >= 3) {
    const share = (p.chasedCount / p.measured) * 100
    if (p.chasedCount > 0) {
      const tail =
        p.chasedWinRatePct !== null && p.otherWinRatePct !== null
          ? ` Those won ${p.chasedWinRatePct.toFixed(0)}% of the time vs ${p.otherWinRatePct.toFixed(0)}% for the rest.`
          : ''
      out.push(`${share.toFixed(0)}% of your entries came after a 30%+ pump in the prior 6h.${tail}`)
    } else out.push('None of your entries chased a 30%+ pump. You buy before the crowd or on dips.')
  }
  return out
}

function fmtH(h: number): string {
  return h < 1 ? `${Math.round(h * 60)}m` : h < 48 ? `${h.toFixed(1)}h` : `${(h / 24).toFixed(1)}d`
}

export async function buildReport(address: string, windowDays = 30): Promise<Report> {
  const nowDate = new Date()
  const now = Math.floor(nowDate.getTime() / 1000)
  const from = now - windowDays * 86400
  const [{ trades, truncated }, lifetime] = await Promise.all([
    walletTrades(address, from, now, 3),
    walletPnlTotals(address).catch(() => null),
  ])
  const legs = legsFromTrades(trades)
  const accs = aggregatePositions(legs)
  const top = [...accs].sort((a, b) => b.buyUsd + b.sellUsd - (a.buyUsd + a.sellUsd)).slice(0, 12)
  const meta = await tokensMeta(accs.map((a) => a.mint).slice(0, 90))
  const candles = new Map<string, Candle[]>()
  await Promise.all(
    top.map(async (a) => {
      const start = (a.firstBuy ?? a.lastSell ?? from) - 24 * 3600
      const end = Math.min(now, (a.lastSell ?? a.firstBuy ?? now) + 24 * 3600)
      const res = pickResolution(end - start)
      try {
        candles.set(a.mint, await tokenCandles(a.mint, res, start, end))
      } catch {
        /* token without OHLCV: metrics for it stay null */
      }
    }),
  )
  return computeReport({ address, legs, tradeCount: trades.length, truncated, candles, meta, lifetime, now: nowDate, windowDays })
}
