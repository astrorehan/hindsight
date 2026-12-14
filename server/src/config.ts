import { readFileSync } from 'node:fs'
import { parseCluster, PUBLIC_RPC } from '../../shared/cluster'
import type { SealCluster } from '../../shared/types'

function required(name: string): string {
  const v = process.env[name]
  if (!v) throw new Error(`Missing required env var ${name}`)
  return v
}

function sealClusterFromEnv(): SealCluster {
  const v = parseCluster(process.env.SEAL_CLUSTER ?? 'devnet')
  if (!v) throw new Error('SEAL_CLUSTER must be "devnet" or "mainnet"')
  return v
}
const sealCluster = sealClusterFromEnv()

export const config = {
  port: Number(process.env.PORT ?? 8787),
  cgKey: required('COINGECKO_API_KEY'),
  cgBase: process.env.COINGECKO_BASE ?? 'https://pro-api.coingecko.com/api/v3',
  devnetRpc: process.env.DEVNET_RPC_URL ?? PUBLIC_RPC.devnet,
  mainnetRpc: process.env.MAINNET_RPC_URL ?? PUBLIC_RPC.mainnet,
  /** Where new seals are written. Reads (verify) follow each seal's own cluster. */
  sealCluster,
  /** Seals per wallet per UTC day; 0 = no cap. The server pays every seal fee, so mainnet gets a cap by default. */
  sealDailyLimitPerWallet: Number(process.env.SEAL_DAILY_LIMIT_PER_WALLET ?? (sealCluster === 'mainnet' ? 25 : 0)),
  feePayerPath: process.env.FEE_PAYER_KEYPAIR_PATH ?? '../.secrets/fee-payer-devnet.json',
  // A public, active Solana wallet picked from CoinGecko's top-traders list. Not affiliated with us.
  demoWallet: process.env.DEMO_WALLET ?? '7cmjac2qNRQDjursDgkNbpsNAmW13warVghYpp2CCGk7',
  publicUrl: process.env.PUBLIC_URL ?? 'https://hindsight.astro.ai.id',
  siwsDomain: process.env.SIWS_DOMAIN ?? 'hindsight.astro.ai.id',
  apkUrl: process.env.APK_URL ?? '',
  repoUrl: process.env.REPO_URL ?? '',
  videoUrl: process.env.VIDEO_URL ?? '',
  corsOrigins: (process.env.CORS_ORIGINS ?? 'http://localhost:8081,http://localhost:19006,http://127.0.0.1:8081')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
}

export function rpcUrl(cluster: SealCluster): string {
  return cluster === 'mainnet' ? config.mainnetRpc : config.devnetRpc
}

export function loadFeePayerBytes(): Uint8Array {
  const raw = process.env.FEE_PAYER_KEYPAIR_JSON ?? readFileSync(config.feePayerPath, 'utf8')
  const arr = JSON.parse(raw) as number[]
  if (!Array.isArray(arr) || arr.length !== 64) throw new Error('Fee payer keypair must be a 64-byte JSON array')
  return Uint8Array.from(arr)
}
