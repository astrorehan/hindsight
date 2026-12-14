import { describe, expect, it } from 'vitest'
import { CLUSTER_NAME, explorerTxUrl, parseCluster, PUBLIC_RPC, sealClusterOf } from '../../shared/cluster'
import { verifyPage } from '../src/pages'

const SIG = '5xcYcEHvf9bDfy8ukVwv4ZGQ2RBARSJpc2Vrtu7BS4mVjBJiB66EYVESWSLP91EJvEyv7hTJknZpJf5DdA96pnNE'

describe('seal cluster', () => {
  it('accepts only devnet and mainnet', () => {
    expect(parseCluster('devnet')).toBe('devnet')
    expect(parseCluster('mainnet')).toBe('mainnet')
    expect(parseCluster('mainnet-beta')).toBeNull()
    expect(parseCluster(undefined)).toBeNull()
  })

  it('treats seals saved before the cluster field as devnet', () => {
    expect(sealClusterOf({})).toBe('devnet')
    expect(sealClusterOf(null)).toBe('devnet')
    expect(sealClusterOf({ cluster: 'mainnet' })).toBe('mainnet')
  })

  it('builds explorer links per cluster', () => {
    expect(explorerTxUrl(SIG, 'devnet')).toBe(`https://explorer.solana.com/tx/${SIG}?cluster=devnet`)
    expect(explorerTxUrl(SIG, 'mainnet')).toBe(`https://explorer.solana.com/tx/${SIG}`)
  })

  it('points the proof page at the seal cluster', () => {
    const dev = verifyPage(SIG, {}, {})
    expect(dev).toContain(JSON.stringify(PUBLIC_RPC.devnet))
    expect(dev).toContain(CLUSTER_NAME.devnet)
    expect(dev).not.toContain(PUBLIC_RPC.mainnet)
    const main = verifyPage(SIG, {}, {}, 'mainnet')
    expect(main).toContain(JSON.stringify(PUBLIC_RPC.mainnet))
    expect(main).toContain(JSON.stringify(explorerTxUrl(SIG, 'mainnet')))
    expect(main).not.toContain('api.devnet.solana.com')
  })
})
