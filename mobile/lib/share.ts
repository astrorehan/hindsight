// Public proof links: https://hindsight.astro.ai.id/v/<signature>[?cluster=mainnet]#t=<base64url thesis>.
// The thesis rides in the URL fragment, which browsers never send to a server; the proof page
// recomputes its hash and compares it with the on-chain memo.
import { encode } from 'js-base64'
import { AppConfig } from '@/constants/app-config'
import { sealClusterOf } from '@/shared/cluster'
import type { Thesis } from '@/shared/types'

export function proofUrl(t: Thesis): string | null {
  if (!t.seal) return null
  const { v, id, owner, tradingAddress, mode, mint, createdAt, entry, reasons, conviction, targetPct, stopPct, horizon, note, snapshot, symbol } = t
  const json = JSON.stringify({ v, id, owner, tradingAddress, mode, mint, createdAt, entry, reasons, conviction, targetPct, stopPct, horizon, note, snapshot, symbol })
  const cluster = sealClusterOf(t.seal)
  return `${AppConfig.links.site}/v/${t.seal.signature}${cluster === 'devnet' ? '' : `?cluster=${cluster}`}#t=${encode(json, true)}`
}
