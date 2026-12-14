// Which Solana cluster seals live on. Market data and wallet trades always come from mainnet (CoinGecko);
// only the seal (a memo with the thesis hash) is written to this cluster. Switching is one setting on each
// side: SEAL_CLUSTER on the server, EXPO_PUBLIC_SEAL_CLUSTER for the app build. See "Path to mainnet" in README.md.
import type { SealCluster } from './types'

export const DEFAULT_SEAL_CLUSTER: SealCluster = 'devnet'

export function parseCluster(v: unknown): SealCluster | null {
  return v === 'devnet' || v === 'mainnet' ? v : null
}

/** Seals saved before the `cluster` field existed were all written to devnet. */
export function sealClusterOf(seal: { cluster?: SealCluster } | null | undefined): SealCluster {
  return seal?.cluster ?? 'devnet'
}

export const CLUSTER_NAME: Record<SealCluster, string> = {
  devnet: 'Solana devnet',
  mainnet: 'Solana mainnet',
}

/** Public endpoints. They are rate limited; production should set its own RPC URL. */
export const PUBLIC_RPC: Record<SealCluster, string> = {
  devnet: 'https://api.devnet.solana.com',
  mainnet: 'https://api.mainnet.solana.com',
}

export function explorerTxUrl(signature: string, cluster: SealCluster): string {
  return `https://explorer.solana.com/tx/${signature}${cluster === 'devnet' ? '?cluster=devnet' : ''}`
}
