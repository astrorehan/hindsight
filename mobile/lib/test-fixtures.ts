// Shared fixtures for unit tests.
import type { Thesis } from '@/shared/types'

export function fixture(over: Partial<Thesis> = {}): Thesis {
  return {
    id: 'abc123',
    v: 1,
    owner: '71VHaVmr8fdUEBEuz9XSiqtgtEiCD74dTcdFpizouE9g',
    tradingAddress: null,
    mode: 'paper',
    mint: 'NV2RYH954cTJ3ckFUpvfqaQXU4ARqqDH3562nFSpump',
    symbol: 'PUNCH',
    name: 'Punch',
    image: null,
    createdAt: '2026-12-12T10:00:30.000Z',
    entry: { time: '2026-12-12T10:00:00.000Z', priceUsd: 0.0123, source: 'snapshot', txHash: null },
    reasons: ['momentum', 'holders_growing'],
    conviction: 4,
    targetPct: 50,
    stopPct: 25,
    horizon: '4h',
    note: 'volume is ramping — “quotes” ünïcode',
    snapshot: null,
    hash: '',
    seal: null,
    grade: null,
    ...over,
  }
}
