import type { DappIdentity } from '@solana-mobile/seeker-connect-react-native'
import { CLUSTER_NAME, DEFAULT_SEAL_CLUSTER, parseCluster, PUBLIC_RPC } from '@/shared/cluster'
import type { SealCluster } from '@/shared/types'

/** Build-time setting (eas.json env). The server's SEAL_CLUSTER must match; sealing refuses otherwise. */
const sealCluster: SealCluster = parseCluster(process.env.EXPO_PUBLIC_SEAL_CLUSTER) ?? DEFAULT_SEAL_CLUSTER

export const AppConfig = {
  name: 'Hindsight',
  tagline: "You can't lie to Hindsight.",
  /** Where new seals are written. Trades and prices are always read from mainnet through CoinGecko. */
  sealCluster,
  sealNetworkName: CLUSTER_NAME[sealCluster],
  chain: `solana:${sealCluster}` as const,
  /** Public RPCs used to verify seals on the phone, per seal cluster. A mainnet build can point to its own RPC. */
  rpcUrl: {
    devnet: PUBLIC_RPC.devnet,
    mainnet: process.env.EXPO_PUBLIC_MAINNET_RPC_URL || PUBLIC_RPC.mainnet,
  } satisfies Record<SealCluster, string>,
  identity: { name: 'Hindsight', uri: 'https://hindsight.astro.ai.id', icon: 'icon.png' } satisfies DappIdentity,
  siwsStatement: 'Sign in to Hindsight. This only proves you own this wallet. It costs nothing and moves no funds.',
  links: {
    site: 'https://hindsight.astro.ai.id',
    privacy: 'https://hindsight.astro.ai.id/privacy',
    terms: 'https://hindsight.astro.ai.id/terms',
    coingeckoApi: 'https://www.coingecko.com/en/api',
    geckoterminal: 'https://www.geckoterminal.com',
    // Solana Mobile's test wallet, for emulators and phones without a Solana wallet app
    fakeWallet:
      'https://github.com/solana-mobile/mobile-wallet-adapter/releases/download/%40solana-mobile%2Fwallet-adapter-mobile%402.3.0/fakewallet-v1-release.apk',
  },
}
