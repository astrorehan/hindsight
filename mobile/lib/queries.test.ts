import { afterEach, describe, expect, it, vi } from 'vitest'
import { AppConfig } from '@/constants/app-config'
import { api } from '@/lib/api'
import { configQuery, queryClient, reportQuery } from '@/lib/queries'
import { sealMemo } from '@/lib/seal'
import type { WalletContextValue } from '@/components/wallet-types'
import type { ApiConfig, Report } from '@/shared/types'

const config: ApiConfig = {
  cluster: AppConfig.sealCluster,
  demoWallet: 'demo',
  feePayer: 'payer',
  explorerBase: '',
  attribution: { coingecko: '', geckoterminal: '' },
}

afterEach(() => {
  queryClient.clear()
  vi.restoreAllMocks()
})

describe('request reuse', () => {
  it('joins a report prefetch for the same wallet but keeps different wallets separate', async () => {
    const report = vi.spyOn(api, 'report').mockResolvedValue({ tradeCount: 1 } as Report)
    await Promise.all([queryClient.prefetchQuery(reportQuery('a')), queryClient.fetchQuery(reportQuery('a'))])
    await queryClient.fetchQuery(reportQuery('a'))
    expect(report).toHaveBeenCalledTimes(1)
    await queryClient.fetchQuery(reportQuery('b'))
    expect(report).toHaveBeenCalledTimes(2)
  })

  it('reuses onboarding config for seals, then fetches again when stale', async () => {
    const fetchConfig = vi.spyOn(api, 'config').mockResolvedValue(config)
    const prepare = vi.spyOn(api, 'sealPrepare').mockRejectedValue(new Error('stop before signing'))
    await queryClient.fetchQuery(configQuery)
    const seal = () => sealMemo({} as WalletContextValue, 'owner', 'memo', () => {})
    await expect(seal()).rejects.toThrow('stop before signing')
    await expect(seal()).rejects.toThrow('stop before signing')
    expect(prepare).toHaveBeenCalledTimes(2)
    expect(fetchConfig).toHaveBeenCalledTimes(1)
    queryClient.setQueryData(configQuery.queryKey, config, { updatedAt: Date.now() - 301_000 })
    await expect(seal()).rejects.toThrow('stop before signing')
    expect(fetchConfig).toHaveBeenCalledTimes(2)
  })

  it('refuses a cached cluster mismatch before requesting a transaction', async () => {
    queryClient.setQueryData(configQuery.queryKey, {
      ...config,
      cluster: config.cluster === 'devnet' ? 'mainnet' : 'devnet',
    })
    const prepare = vi.spyOn(api, 'sealPrepare').mockRejectedValue(new Error('unexpected request'))
    await expect(sealMemo({} as WalletContextValue, 'owner', 'memo', () => {})).rejects.toThrow('server is set to')
    expect(prepare).not.toHaveBeenCalled()
  })
})
