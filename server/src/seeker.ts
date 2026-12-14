// Seeker-specific identity: Seeker Genesis Token ownership and the primary .skr domain (mainnet reads).
import { address, createSolanaRpc } from '@solana/kit'
import { hasSeekerGenesisToken } from '@solana-mobile/skr-genesis-token'
import { getPrimarySkrDomain } from '@solana-mobile/skr-domain'
import type { SeekerStatus } from '../../shared/types'
import { TtlCache } from './cache'
import { config } from './config'
import { isAddress } from './market'

const rpc = createSolanaRpc(config.mainnetRpc)
const cache = new TtlCache<SeekerStatus>(2000)

export async function seekerStatus(owner: string): Promise<SeekerStatus> {
  if (!isAddress(owner)) throw new Error('invalid address')
  const hit = cache.get(owner)
  if (hit) return hit
  const [sgt, skr] = await Promise.allSettled([
    hasSeekerGenesisToken(rpc, address(owner), { abortSignal: AbortSignal.timeout(8000) }),
    getPrimarySkrDomain(rpc, address(owner), { abortSignal: AbortSignal.timeout(8000) }),
  ])
  const status: SeekerStatus = {
    address: owner,
    sgt: sgt.status === 'fulfilled' ? sgt.value : null,
    skrDomain: skr.status === 'fulfilled' ? skr.value : null,
  }
  // Cache failures briefly so a flaky public RPC does not stick.
  cache.set(owner, status, status.sgt === null ? 60_000 : 60 * 60_000)
  return status
}
